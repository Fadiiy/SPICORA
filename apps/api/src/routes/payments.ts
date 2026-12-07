import { Router } from 'express';
import { PaymentStatus } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { getPaymobStatus, initPaymobCheckout, verifyPaymobHmac } from '../services/paymobService.js';

const router = Router();

router.get('/config-status', (_req, res) => {
  return sendSuccess(res, getPaymobStatus());
});

router.post('/paymob/init', async (req, res, next) => {
  try {
    const orderNumber = String(req.body?.orderNumber ?? '').trim();
    if (!orderNumber) throw new AppError(400, 'ORDER_NUMBER_REQUIRED', 'orderNumber is required');

    const prisma = await getPrisma();
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { payment: true },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new AppError(409, 'ALREADY_PAID', 'Order is already paid');
    }

    const session = await initPaymobCheckout({
      orderNumber: order.orderNumber,
      amountEgp: Number(order.totalEgp),
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      city: order.shippingCity,
      governorate: order.shippingGovernorate,
      street: order.shippingAddress,
    });

    if (session.providerRef && order.payment) {
      await prisma.payment.update({
        where: { id: order.payment.id },
        data: { providerRef: session.providerRef },
      });
    }

    return sendSuccess(res, session);
  } catch (err) {
    next(err);
  }
});

// Paymob Processed Callback / Webhook with HMAC verification & duplicate protection
router.post('/paymob/webhook', async (req, res, next) => {
  try {
    const hmac = String(req.query.hmac ?? req.headers['x-paymob-hmac'] ?? '');
    const obj = (req.body?.obj ?? req.body) as Record<string, unknown>;

    if (!verifyPaymobHmac(obj, hmac)) {
      throw new AppError(401, 'INVALID_HMAC', 'Invalid payment webhook signature');
    }

    const txRef = String(obj.id ?? '');
    const orderObj = (obj.order as Record<string, unknown>) || {};
    const merchantOrderId = String(orderObj.merchant_order_id ?? '');
    const success = obj.success === true || obj.success === 'true';

    const prisma = await getPrisma();
    const existingTx = await prisma.paymentTransaction.findUnique({ where: { transactionRef: txRef } });
    if (existingTx) {
      return sendSuccess(res, { duplicate: true, processed: false });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: merchantOrderId },
      include: { payment: true },
    });
    if (!order || !order.payment) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order for payment webhook not found');
    }

    const paidAmountEgp = Number(obj.amount_cents ?? 0) / 100;
    const currency = String(obj.currency ?? '').toUpperCase();
    if (currency !== 'EGP') {
      throw new AppError(400, 'CURRENCY_MISMATCH', 'Payment currency must be EGP');
    }
    if (success && Math.abs(paidAmountEgp - Number(order.totalEgp)) > 0.01) {
      throw new AppError(400, 'AMOUNT_MISMATCH', 'Paid amount does not match order total');
    }

    const newStatus = success ? PaymentStatus.PAID : PaymentStatus.FAILED;
    await prisma.$transaction([
      prisma.paymentTransaction.create({
        data: {
          paymentId: order.payment.id,
          transactionRef: txRef,
          eventType: 'WEBHOOK',
          status: newStatus,
          amountEgp: Number(obj.amount_cents ?? 0) / 100,
          rawPayloadJson: JSON.stringify(obj),
        },
      }),
      prisma.payment.update({
        where: { id: order.payment.id },
        data: { status: newStatus },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: newStatus },
      }),
    ]);

    return sendSuccess(res, { processed: true, status: newStatus });
  } catch (err) {
    next(err);
  }
});

router.get('/status/:orderNumber', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      select: { orderNumber: true, paymentMethod: true, paymentStatus: true, totalEgp: true },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    return sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
});

export default router;
