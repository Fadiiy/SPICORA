import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { InventoryMovementType, OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { calculateServerTotals } from '../services/pricingService.js';
import { initPaymobCheckout } from '../services/paymobService.js';
import { dispatchOrderNotification } from '../services/notificationService.js';

const router = Router();

const recentIdempotencyKeys = new Map<string, { orderId: string; orderNumber: string; expiresAt: number }>();

const createOrderSchema = z.object({
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email().max(150),
  customerPhone: z.string().min(7).max(25),
  shippingGovernorate: z.string().min(2).max(60),
  shippingCity: z.string().min(2).max(80),
  shippingAddress: z.string().min(5).max(300),
  notes: z.string().max(400).optional(),
  locale: z.enum(['en', 'ar']).default('en'),
  paymentMethod: z.nativeEnum(PaymentMethod),
  couponCode: z.string().max(40).nullable().optional(),
  idempotencyKey: z.string().min(8).max(120).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1),
});

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SPC-${datePart}-${randPart}`;
}

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const body = createOrderSchema.parse(req.body);
    const prisma = await getPrisma();

    const idemKey = body.idempotencyKey || (typeof req.headers['x-idempotency-key'] === 'string' ? req.headers['x-idempotency-key'] : undefined);
    if (idemKey) {
      const cached = recentIdempotencyKeys.get(idemKey);
      if (cached && cached.expiresAt > Date.now()) {
        throw new AppError(409, 'DUPLICATE_ORDER', `Order ${cached.orderNumber} was already submitted`);
      }
    }

    // Server-side recalculation and strict stock validation
    const totals = await calculateServerTotals({
      requestedItems: body.items,
      couponCode: body.couponCode,
      governorate: body.shippingGovernorate,
      strictStock: true,
    });

    const orderNumber = generateOrderNumber();
    const isOnline = body.paymentMethod === PaymentMethod.ONLINE_PAYMOB;

    const createdOrder = await prisma.$transaction(async (tx) => {
      // Re-verify & decrement inventory atomically
      for (const item of totals.items) {
        const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
        const available = Math.max(0, (inv?.quantity ?? 0) - (inv?.reservedQuantity ?? 0));
        if (!inv || item.quantity > available) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', `Insufficient stock for ${item.nameEn}`);
        }
        const nextQty = inv.quantity - item.quantity;
        await tx.inventory.update({
          where: { id: inv.id },
          data: { quantity: nextQty },
        });
        await tx.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            type: InventoryMovementType.SALE,
            delta: -item.quantity,
            balanceAfter: nextQty,
            reason: `Order ${orderNumber}`,
            referenceId: orderNumber,
          },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user?.id ?? null,
          customerName: body.customerName.trim(),
          customerEmail: body.customerEmail.toLowerCase().trim(),
          customerPhone: body.customerPhone.trim(),
          shippingGovernorate: body.shippingGovernorate.trim(),
          shippingCity: body.shippingCity.trim(),
          shippingAddress: body.shippingAddress.trim(),
          notes: body.notes?.trim() ?? null,
          locale: body.locale,
          subtotalEgp: totals.subtotalEgp,
          discountEgp: totals.discountEgp,
          shippingFeeEgp: totals.shippingFeeEgp,
          totalEgp: totals.totalEgp,
          couponId: totals.couponId,
          couponCode: totals.couponCode,
          status: OrderStatus.PENDING_CONFIRMATION,
          paymentMethod: body.paymentMethod,
          paymentStatus: isOnline ? PaymentStatus.PENDING : PaymentStatus.UNPAID,
          items: {
            create: totals.items.map((item) => ({
              variantId: item.variantId,
              productNameEn: item.nameEn,
              productNameAr: item.nameAr,
              sku: item.sku,
              weightLabelEn: item.weightLabelEn,
              weightLabelAr: item.weightLabelAr,
              quantity: item.quantity,
              unitPriceEgp: item.effectiveUnitPriceEgp,
              totalPriceEgp: item.lineTotalEgp,
            })),
          },
          payment: {
            create: {
              method: body.paymentMethod,
              status: isOnline ? PaymentStatus.PENDING : PaymentStatus.UNPAID,
              amountEgp: totals.totalEgp,
              provider: isOnline ? 'PAYMOB' : 'COD',
            },
          },
        },
        include: { items: true, payment: true },
      });

      if (totals.couponId) {
        await tx.coupon.update({
          where: { id: totals.couponId },
          data: { usedCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: totals.couponId,
            userId: req.user?.id ?? null,
            orderId: order.id,
          },
        });
      }

      // Clear user cart if authenticated
      if (req.user) {
        const userCart = await tx.cart.findFirst({ where: { userId: req.user.id } });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
          await tx.cart.update({ where: { id: userCart.id }, data: { couponCode: null } });
        }
        await tx.customerProfile.upsert({
          where: { userId: req.user.id },
          update: {
            totalOrdersCount: { increment: 1 },
            totalSpentEgp: { increment: totals.totalEgp },
          },
          create: {
            userId: req.user.id,
            totalOrdersCount: 1,
            totalSpentEgp: totals.totalEgp,
          },
        });
      }

      return order;
    });

    let paymentSession = null;
    if (isOnline) {
      paymentSession = await initPaymobCheckout({
        orderNumber: createdOrder.orderNumber,
        amountEgp: totals.totalEgp,
        customerName: body.customerName,
        customerEmail: body.customerEmail,
        customerPhone: body.customerPhone,
        city: body.shippingCity,
        governorate: body.shippingGovernorate,
        street: body.shippingAddress,
      });

      if (paymentSession.providerRef && createdOrder.payment) {
        await prisma.payment.update({
          where: { id: createdOrder.payment.id },
          data: { providerRef: paymentSession.providerRef },
        });
      }
    }

    await dispatchOrderNotification('ORDER_RECEIVED', {
      orderNumber: createdOrder.orderNumber,
      customerName: createdOrder.customerName,
      customerEmail: createdOrder.customerEmail,
      customerPhone: createdOrder.customerPhone,
      totalEgp: totals.totalEgp,
      locale: body.locale,
    });

    if (idemKey) {
      recentIdempotencyKeys.set(idemKey, {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
    }

    return sendSuccess(
      res,
      {
        order: createdOrder,
        paymentSession,
      },
      201
    );
  } catch (err) {
    next(err);
  }
});

// Customer's own orders
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: { items: true, payment: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
});

// Public order tracking by orderNumber + email/phone verification
router.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const contact = String(req.query.contact ?? '').trim().toLowerCase();
    const prisma = await getPrisma();
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber.trim() },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    if (!contact) {
      return sendSuccess(res, {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        verifiedContact: false,
      });
    }

    if (
      order.customerEmail.toLowerCase() !== contact &&
      order.customerPhone.toLowerCase() !== contact
    ) {
      throw new AppError(403, 'VERIFICATION_FAILED', 'Order number does not match provided email or phone');
    }

    return sendSuccess(res, {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      trackingNote: order.trackingNote,
      shippingGovernorate: order.shippingGovernorate,
      shippingCity: order.shippingCity,
      subtotalEgp: Number(order.subtotalEgp),
      discountEgp: Number(order.discountEgp),
      shippingFeeEgp: Number(order.shippingFeeEgp),
      totalEgp: Number(order.totalEgp),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items,
      verifiedContact: true,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:orderNumber', requireAuth, async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const order = await prisma.order.findFirst({
      where: { orderNumber: String(req.params.orderNumber), userId: req.user!.id },
      include: { items: true, payment: { include: { transactions: true } } },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    return sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
});

export default router;
