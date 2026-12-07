import { Router, Request } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { optionalAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();
router.use(optionalAuth);

function getGuestToken(req: Request): string | null {
  const token = req.headers['x-guest-token'];
  return typeof token === 'string' && token.length >= 8 ? token : null;
}

async function getOrCreateWishlist(req: Request) {
  const prisma = await getPrisma();
  if (req.user) {
    let wl = await prisma.wishlist.findUnique({ where: { userId: req.user.id } });
    if (!wl) wl = await prisma.wishlist.create({ data: { userId: req.user.id } });
    return wl;
  }
  const guestToken = getGuestToken(req);
  if (!guestToken) throw new AppError(400, 'GUEST_TOKEN_REQUIRED', 'Guest token header is required');
  let wl = await prisma.wishlist.findUnique({ where: { guestToken } });
  if (!wl) wl = await prisma.wishlist.create({ data: { guestToken } });
  return wl;
}

router.get('/', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const guestToken = getGuestToken(req);
    const wl = req.user
      ? await prisma.wishlist.findUnique({
          where: { userId: req.user.id },
          include: {
            items: {
              include: {
                product: {
                  include: {
                    translations: true,
                    images: { where: { isPrimary: true }, take: 1 },
                    variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
                  },
                },
              },
            },
          },
        })
      : guestToken
      ? await prisma.wishlist.findUnique({
          where: { guestToken },
          include: {
            items: {
              include: {
                product: {
                  include: {
                    translations: true,
                    images: { where: { isPrimary: true }, take: 1 },
                    variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
                  },
                },
              },
            },
          },
        })
      : null;

    const items = (wl?.items ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      slug: item.product.slug,
      nameEn: item.product.translations.find((t) => t.locale === 'en')?.name ?? item.product.slug,
      nameAr: item.product.translations.find((t) => t.locale === 'ar')?.name ?? item.product.slug,
      imageUrl: item.product.images[0]?.url ?? null,
      discountPercent: Number(item.product.discountPercent),
      variants: item.product.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        weightLabelEn: v.weightLabelEn,
        weightLabelAr: v.weightLabelAr,
        priceEgp: Number(v.priceEgp),
        isAvailable: v.isAvailable && (v.inventory?.quantity ?? 0) > 0,
      })),
    }));

    return sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const { productId } = z.object({ productId: z.string().min(1) }).parse(req.body);
    const prisma = await getPrisma();
    const wl = await getOrCreateWishlist(req);

    await prisma.wishlistItem.upsert({
      where: { wishlistId_productId: { wishlistId: wl.id, productId } },
      update: {},
      create: { wishlistId: wl.id, productId },
    });

    return sendSuccess(res, { added: true, productId }, 201);
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const wl = await getOrCreateWishlist(req);
    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wl.id, productId: req.params.productId },
    });
    return sendSuccess(res, { removed: true });
  } catch (err) {
    next(err);
  }
});

export default router;
