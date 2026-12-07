import { CouponType } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { AppError } from '../utils/apiResponse.js';

export interface PricedCartItem {
  variantId: string;
  productId: string;
  slug: string;
  sku: string;
  nameEn: string;
  nameAr: string;
  weightLabelEn: string;
  weightLabelAr: string;
  imageUrl: string | null;
  quantity: number;
  unitPriceEgp: number;
  discountPercent: number;
  effectiveUnitPriceEgp: number;
  lineTotalEgp: number;
  availableStock: number;
}

export interface CartTotals {
  items: PricedCartItem[];
  subtotalEgp: number;
  discountEgp: number;
  shippingFeeEgp: number;
  totalEgp: number;
  couponCode: string | null;
  couponId: string | null;
  freeShippingThresholdEgp: number | null;
}

export function roundEgp(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function calculateServerTotals(params: {
  requestedItems: Array<{ variantId: string; quantity: number }>;
  couponCode?: string | null;
  governorate?: string | null;
  strictStock?: boolean;
}): Promise<CartTotals> {
  const prisma = await getPrisma();

  if (params.requestedItems.length === 0) {
    return {
      items: [],
      subtotalEgp: 0,
      discountEgp: 0,
      shippingFeeEgp: 0,
      totalEgp: 0,
      couponCode: null,
      couponId: null,
      freeShippingThresholdEgp: null,
    };
  }

  const variantIds = params.requestedItems.map((i) => i.variantId);
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      inventory: true,
      product: {
        include: {
          translations: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        },
      },
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const items: PricedCartItem[] = [];
  let subtotalEgp = 0;

  for (const reqItem of params.requestedItems) {
    if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1) {
      throw new AppError(400, 'INVALID_QUANTITY', 'Quantity must be a positive integer');
    }
    const variant = variantMap.get(reqItem.variantId);
    if (!variant || variant.product.status !== 'ACTIVE' || !variant.isAvailable) {
      throw new AppError(400, 'VARIANT_UNAVAILABLE', 'Selected product variant is currently unavailable');
    }

    const availableStock = Math.max(
      0,
      (variant.inventory?.quantity ?? 0) - (variant.inventory?.reservedQuantity ?? 0)
    );

    if (params.strictStock && reqItem.quantity > availableStock) {
      const nameEn = variant.product.translations.find((t) => t.locale === 'en')?.name ?? variant.sku;
      throw new AppError(
        409,
        'INSUFFICIENT_STOCK',
        `Only ${availableStock} unit(s) available for ${nameEn} (${variant.weightLabelEn})`
      );
    }

    const basePrice = Number(variant.priceEgp);
    const discountPercent = Number(variant.product.discountPercent || 0);
    const effectiveUnitPriceEgp = roundEgp(basePrice * (1 - discountPercent / 100));
    const lineTotalEgp = roundEgp(effectiveUnitPriceEgp * reqItem.quantity);

    const enTrans = variant.product.translations.find((t) => t.locale === 'en');
    const arTrans = variant.product.translations.find((t) => t.locale === 'ar');

    items.push({
      variantId: variant.id,
      productId: variant.productId,
      slug: variant.product.slug,
      sku: variant.sku,
      nameEn: enTrans?.name ?? variant.sku,
      nameAr: arTrans?.name ?? enTrans?.name ?? variant.sku,
      weightLabelEn: variant.weightLabelEn,
      weightLabelAr: variant.weightLabelAr,
      imageUrl: variant.product.images[0]?.url ?? null,
      quantity: reqItem.quantity,
      unitPriceEgp: basePrice,
      discountPercent,
      effectiveUnitPriceEgp,
      lineTotalEgp,
      availableStock,
    });

    subtotalEgp = roundEgp(subtotalEgp + lineTotalEgp);
  }

  // Validate coupon if provided
  let discountEgp = 0;
  let appliedCouponCode: string | null = null;
  let appliedCouponId: string | null = null;

  if (params.couponCode && params.couponCode.trim()) {
    const code = params.couponCode.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const now = new Date();

    if (
      coupon &&
      coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.expiresAt || coupon.expiresAt >= now) &&
      (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit) &&
      (!coupon.minOrderEgp || subtotalEgp >= Number(coupon.minOrderEgp))
    ) {
      if (coupon.type === CouponType.PERCENTAGE) {
        discountEgp = roundEgp(subtotalEgp * (Number(coupon.value) / 100));
        if (coupon.maxDiscountEgp) {
          discountEgp = Math.min(discountEgp, Number(coupon.maxDiscountEgp));
        }
      } else {
        discountEgp = Math.min(subtotalEgp, roundEgp(Number(coupon.value)));
      }
      appliedCouponCode = coupon.code;
      appliedCouponId = coupon.id;
    } else if (params.strictStock) {
      throw new AppError(400, 'INVALID_COUPON', 'Coupon code is invalid, expired, or does not meet minimum order');
    }
  }

  // Calculate shipping
  let shippingFeeEgp = 0;
  let freeShippingThresholdEgp: number | null = null;

  if (params.governorate && params.governorate.trim()) {
    const rate = await prisma.shippingRate.findFirst({
      where: {
        governorate: { equals: params.governorate.trim(), mode: 'insensitive' },
        isActive: true,
      },
    });
    if (rate) {
      freeShippingThresholdEgp = rate.freeShippingThreshold ? Number(rate.freeShippingThreshold) : null;
      const afterDiscount = Math.max(0, subtotalEgp - discountEgp);
      if (freeShippingThresholdEgp !== null && afterDiscount >= freeShippingThresholdEgp) {
        shippingFeeEgp = 0;
      } else {
        shippingFeeEgp = roundEgp(Number(rate.feeEgp));
      }
    } else {
      // Default fallback shipping rate when governorate isn't explicitly mapped
      shippingFeeEgp = subtotalEgp - discountEgp >= 1000 ? 0 : 65;
    }
  }

  const totalEgp = roundEgp(Math.max(0, subtotalEgp - discountEgp) + shippingFeeEgp);

  return {
    items,
    subtotalEgp,
    discountEgp,
    shippingFeeEgp,
    totalEgp,
    couponCode: appliedCouponCode,
    couponId: appliedCouponId,
    freeShippingThresholdEgp,
  };
}
