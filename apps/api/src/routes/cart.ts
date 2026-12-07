import { Router, Request } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { calculateServerTotals } from '../services/pricingService.js';

const router = Router();
router.use(optionalAuth);

function getGuestToken(req: Request): string | null {
  const token = req.headers['x-guest-token'];
  return typeof token === 'string' && token.length >= 8 ? token : null;
}

async function getOrCreateCart(req: Request) {
  const prisma = await getPrisma();
  if (req.user) {
    let cart = await prisma.cart.findFirst({ where: { userId: req.user.id }, include: { items: true } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId: req.user.id }, include: { items: true } });
    }
    return cart;
  }
  const guestToken = getGuestToken(req);
  if (!guestToken) {
    throw new AppError(400, 'GUEST_TOKEN_REQUIRED', 'Guest token header is required for anonymous cart');
  }
  let cart = await prisma.cart.findUnique({ where: { guestToken }, include: { items: true } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { guestToken }, include: { items: true } });
  }
  return cart;
}

router.get('/', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const governorate = typeof req.query.governorate === 'string' ? req.query.governorate : undefined;
    let cart = null;
    if (req.user) {
      cart = await prisma.cart.findFirst({ where: { userId: req.user.id }, include: { items: true } });
    } else {
      const guestToken = getGuestToken(req);
      if (guestToken) {
        cart = await prisma.cart.findUnique({ where: { guestToken }, include: { items: true } });
      }
    }

    if (!cart || cart.items.length === 0) {
      return sendSuccess(res, {
        id: cart?.id ?? null,
        items: [],
        subtotalEgp: 0,
        discountEgp: 0,
        shippingFeeEgp: 0,
        totalEgp: 0,
        couponCode: null,
      });
    }

    const totals = await calculateServerTotals({
      requestedItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: cart.couponCode,
      governorate,
      strictStock: false,
    });

    const productIds = [...new Set(totals.items.map((i) => i.productId))];
    const productVariants = await prisma.productVariant.findMany({
      where: { productId: { in: productIds }, isAvailable: true },
      orderBy: { weightGrams: 'asc' },
      select: { id: true, productId: true, weightLabelEn: true, weightLabelAr: true, priceEgp: true },
    });

    return sendSuccess(res, {
      id: cart.id,
      ...totals,
      items: totals.items.map((ti) => ({
        ...ti,
        cartItemId: cart!.items.find((ci) => ci.variantId === ti.variantId)?.id,
        availableVariants: productVariants
          .filter((pv) => pv.productId === ti.productId)
          .map((pv) => ({
            id: pv.id,
            weightLabelEn: pv.weightLabelEn,
            weightLabelAr: pv.weightLabelAr,
            priceEgp: Number(pv.priceEgp),
          })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const body = z
      .object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(100).default(1),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const variant = await prisma.productVariant.findUnique({
      where: { id: body.variantId },
      include: { inventory: true, product: true },
    });
    if (!variant || variant.product.status !== 'ACTIVE' || !variant.isAvailable) {
      throw new AppError(404, 'VARIANT_NOT_FOUND', 'Product variant is unavailable');
    }

    const available = Math.max(0, (variant.inventory?.quantity ?? 0) - (variant.inventory?.reservedQuantity ?? 0));
    const cart = await getOrCreateCart(req);
    const existing = cart.items.find((i) => i.variantId === body.variantId);
    const nextQty = (existing?.quantity ?? 0) + body.quantity;

    if (nextQty > available) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', `Only ${available} unit(s) available in stock`);
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: nextQty },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, variantId: body.variantId, quantity: body.quantity },
      });
    }

    const updatedCart = await prisma.cart.findUnique({ where: { id: cart.id }, include: { items: true } });
    const totals = await calculateServerTotals({
      requestedItems: updatedCart!.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: updatedCart!.couponCode,
    });

    return sendSuccess(res, { id: cart.id, ...totals }, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:variantId', async (req, res, next) => {
  try {
    const body = z
      .object({
        quantity: z.number().int().min(1).max(100).optional(),
        newVariantId: z.string().min(1).optional(),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const cart = await getOrCreateCart(req);
    const currentVariantId = String(req.params.variantId);
    const targetVariantId = body.newVariantId ?? currentVariantId;

    const currentItem = cart.items.find((i) => i.variantId === currentVariantId);
    if (!currentItem) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found');
    }

    const quantity = body.quantity ?? currentItem.quantity;

    const variant = await prisma.productVariant.findUnique({
      where: { id: targetVariantId },
      include: { inventory: true, product: true },
    });
    if (!variant || variant.product.status !== 'ACTIVE' || !variant.isAvailable) {
      throw new AppError(404, 'VARIANT_NOT_FOUND', 'Selected product variant is unavailable');
    }

    const available = Math.max(0, (variant.inventory?.quantity ?? 0) - (variant.inventory?.reservedQuantity ?? 0));
    if (quantity > available) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', `Only ${available} unit(s) available in stock`);
    }

    if (body.newVariantId && body.newVariantId !== currentVariantId) {
      const existingTarget = cart.items.find((i) => i.variantId === targetVariantId);
      if (existingTarget) {
        await prisma.$transaction([
          prisma.cartItem.update({
            where: { id: existingTarget.id },
            data: { quantity: Math.min(available, existingTarget.quantity + quantity) },
          }),
          prisma.cartItem.delete({ where: { id: currentItem.id } }),
        ]);
      } else {
        await prisma.cartItem.update({
          where: { id: currentItem.id },
          data: { variantId: targetVariantId, quantity },
        });
      }
    } else {
      await prisma.cartItem.update({
        where: { cartId_variantId: { cartId: cart.id, variantId: currentVariantId } },
        data: { quantity },
      });
    }

    const updatedCart = await prisma.cart.findUnique({ where: { id: cart.id }, include: { items: true } });
    const totals = await calculateServerTotals({
      requestedItems: updatedCart!.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: updatedCart!.couponCode,
    });
    return sendSuccess(res, { id: cart.id, ...totals });
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:variantId', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const cart = await getOrCreateCart(req);
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, variantId: req.params.variantId },
    });
    const updatedCart = await prisma.cart.findUnique({ where: { id: cart.id }, include: { items: true } });
    const totals = await calculateServerTotals({
      requestedItems: updatedCart!.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: updatedCart!.couponCode,
    });
    return sendSuccess(res, { id: cart.id, ...totals });
  } catch (err) {
    next(err);
  }
});

router.post('/apply-coupon', async (req, res, next) => {
  try {
    const { couponCode } = z.object({ couponCode: z.string().max(40).nullable() }).parse(req.body);
    const prisma = await getPrisma();
    const cart = await getOrCreateCart(req);

    if (!couponCode || !couponCode.trim()) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      const totals = await calculateServerTotals({
        requestedItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      });
      return sendSuccess(res, { id: cart.id, ...totals });
    }

    const totals = await calculateServerTotals({
      requestedItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: couponCode.trim(),
      strictStock: true,
    });

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: totals.couponCode },
    });

    return sendSuccess(res, { id: cart.id, ...totals });
  } catch (err) {
    next(err);
  }
});

router.post('/sync', requireAuth, async (req, res, next) => {
  try {
    const { guestToken } = z.object({ guestToken: z.string().min(8) }).parse(req.body);
    const prisma = await getPrisma();

    const guestCart = await prisma.cart.findUnique({
      where: { guestToken },
      include: { items: true },
    });

    let userCart = await prisma.cart.findFirst({
      where: { userId: req.user!.id },
      include: { items: true },
    });
    if (!userCart) {
      userCart = await prisma.cart.create({
        data: { userId: req.user!.id },
        include: { items: true },
      });
    }

    if (guestCart && guestCart.items.length > 0) {
      for (const gItem of guestCart.items) {
        const existing = userCart.items.find((u) => u.variantId === gItem.variantId);
        if (existing) {
          await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: existing.quantity + gItem.quantity },
          });
        } else {
          await prisma.cartItem.create({
            data: { cartId: userCart.id, variantId: gItem.variantId, quantity: gItem.quantity },
          });
        }
      }
      await prisma.cart.delete({ where: { id: guestCart.id } });
    }

    const merged = await prisma.cart.findUnique({ where: { id: userCart.id }, include: { items: true } });
    const totals = await calculateServerTotals({
      requestedItems: merged!.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: merged!.couponCode,
    });
    return sendSuccess(res, { id: userCart.id, ...totals });
  } catch (err) {
    next(err);
  }
});

export default router;
