import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();

function formatProduct(p: any) {
  const en = p.translations?.find((t: any) => t.locale === 'en') ?? {};
  const ar = p.translations?.find((t: any) => t.locale === 'ar') ?? {};
  const approvedReviews = p.reviews ?? [];
  const avgRating =
    approvedReviews.length > 0
      ? Math.round((approvedReviews.reduce((s: number, r: any) => s + r.rating, 0) / approvedReviews.length) * 10) / 10
      : 0;

  return {
    id: p.id,
    slug: p.slug,
    skuPrefix: p.skuPrefix,
    categoryId: p.categoryId,
    category: p.category
      ? {
          id: p.category.id,
          slug: p.category.slug,
          nameEn: p.category.translations?.find((t: any) => t.locale === 'en')?.name ?? p.category.slug,
          nameAr: p.category.translations?.find((t: any) => t.locale === 'ar')?.name ?? p.category.slug,
        }
      : null,
    status: p.status,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isDemo: p.isDemo,
    discountPercent: Number(p.discountPercent),
    originCountry: p.originCountry,
    researchSource: p.researchSource,
    researchSourceUrl: p.researchSourceUrl,
    researchDate: p.researchDate,
    nameEn: en.name ?? p.slug,
    nameAr: ar.name ?? en.name ?? p.slug,
    shortDescriptionEn: en.shortDescription ?? '',
    shortDescriptionAr: ar.shortDescription ?? '',
    descriptionEn: en.description ?? '',
    descriptionAr: ar.description ?? '',
    ingredientsEn: en.ingredients ?? '',
    ingredientsAr: ar.ingredients ?? '',
    storageInstructionsEn: en.storageInstructions ?? '',
    storageInstructionsAr: ar.storageInstructions ?? '',
    metaTitleEn: en.metaTitle ?? en.name ?? p.slug,
    metaTitleAr: ar.metaTitle ?? ar.name ?? p.slug,
    metaDescriptionEn: en.metaDescription ?? en.shortDescription ?? '',
    metaDescriptionAr: ar.metaDescription ?? ar.shortDescription ?? '',
    images: (p.images ?? []).map((img: any) => ({
      id: img.id,
      url: img.url,
      altEn: img.altEn,
      altAr: img.altAr,
      isPrimary: img.isPrimary,
    })),
    variants: (p.variants ?? []).map((v: any) => {
      const availableQty = Math.max(0, (v.inventory?.quantity ?? 0) - (v.inventory?.reservedQuantity ?? 0));
      return {
        id: v.id,
        sku: v.sku,
        weightGrams: v.weightGrams,
        weightLabelEn: v.weightLabelEn,
        weightLabelAr: v.weightLabelAr,
        priceEgp: Number(v.priceEgp),
        compareAtPriceEgp: v.compareAtPriceEgp ? Number(v.compareAtPriceEgp) : null,
        referencePriceEgp: v.referencePriceEgp ? Number(v.referencePriceEgp) : null,
        isAvailable: v.isAvailable && availableQty > 0,
        stockQuantity: availableQty,
      };
    }),
    rating: avgRating,
    reviewCount: approvedReviews.length,
    createdAt: p.createdAt,
  };
}

router.get('/suggestions', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q || q.length < 2) return sendSuccess(res, []);

    const prisma = await getPrisma();
    const products = await prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { skuPrefix: { contains: q, mode: 'insensitive' } },
          { translations: { some: { name: { contains: q, mode: 'insensitive' } } } },
          { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
          { category: { translations: { some: { name: { contains: q, mode: 'insensitive' } } } } },
        ],
      },
      include: {
        translations: true,
        images: { where: { isPrimary: true }, take: 1 },
        variants: { orderBy: { weightGrams: 'asc' }, take: 1 },
      },
      take: 6,
    });

    const suggestions = products.map((p) => ({
      id: p.id,
      slug: p.slug,
      nameEn: p.translations.find((t) => t.locale === 'en')?.name ?? p.slug,
      nameAr: p.translations.find((t) => t.locale === 'ar')?.name ?? p.slug,
      imageUrl: p.images[0]?.url ?? null,
      startingPriceEgp: p.variants[0] ? Number(p.variants[0].priceEgp) : 0,
    }));

    return sendSuccess(res, suggestions);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
    const search = String(req.query.search ?? '').trim();
    const category = String(req.query.category ?? '').trim();
    const weight = req.query.weight ? Number(req.query.weight) : undefined;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';
    const discounted = req.query.discounted === 'true';
    const inStock = req.query.inStock === 'true';
    const sort = String(req.query.sort ?? 'newest');

    const where: Prisma.ProductWhereInput = {
      status: 'ACTIVE',
      ...(featured ? { isFeatured: true } : {}),
      ...(bestSeller ? { isBestSeller: true } : {}),
      ...(discounted ? { discountPercent: { gt: 0 } } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(search
        ? {
            OR: [
              { skuPrefix: { contains: search, mode: 'insensitive' } },
              { translations: { some: { name: { contains: search, mode: 'insensitive' } } } },
              { variants: { some: { sku: { contains: search, mode: 'insensitive' } } } },
              { category: { translations: { some: { name: { contains: search, mode: 'insensitive' } } } } },
            ],
          }
        : {}),
      ...(weight || minPrice !== undefined || maxPrice !== undefined || inStock
        ? {
            variants: {
              some: {
                ...(weight ? { weightGrams: weight } : {}),
                ...(minPrice !== undefined ? { priceEgp: { gte: minPrice } } : {}),
                ...(maxPrice !== undefined ? { priceEgp: { lte: maxPrice } } : {}),
                ...(inStock ? { isAvailable: true, inventory: { quantity: { gt: 0 } } } : {}),
              },
            },
          }
        : {}),
    };

    const allMatching = await prisma.product.findMany({
      where,
      include: {
        category: { include: { translations: true } },
        translations: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
        reviews: { where: { isApproved: true }, select: { rating: true } },
      },
      orderBy:
        sort === 'best_sellers'
          ? [{ isBestSeller: 'desc' }, { createdAt: 'desc' }]
          : [{ createdAt: 'desc' }],
    });

    const formatted = allMatching.map(formatProduct);

    if (sort === 'price_asc') {
      formatted.sort((a, b) => (a.variants[0]?.priceEgp ?? 0) - (b.variants[0]?.priceEgp ?? 0));
    } else if (sort === 'price_desc') {
      formatted.sort((a, b) => (b.variants[0]?.priceEgp ?? 0) - (a.variants[0]?.priceEgp ?? 0));
    } else if (sort === 'popular') {
      formatted.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
    }

    const total = formatted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = formatted.slice((page - 1) * limit, page * limit);

    return sendSuccess(res, paged, 200, { page, limit, total, totalPages });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: { include: { translations: true } },
        translations: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product || product.status !== 'ACTIVE') {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
    }

    const relatedRaw = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        status: 'ACTIVE',
      },
      include: {
        category: { include: { translations: true } },
        translations: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
        reviews: { where: { isApproved: true }, select: { rating: true } },
      },
      take: 4,
    });

    return sendSuccess(res, {
      ...formatProduct(product),
      reviews: product.reviews,
      relatedProducts: relatedRaw.map(formatProduct),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
