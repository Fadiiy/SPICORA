import { Router } from 'express';
import { getPrisma } from '../db/prisma.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        translations: true,
        _count: { select: { products: { where: { status: 'ACTIVE' } } } },
      },
    });

    const formatted = categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      imageUrl: c.imageUrl,
      sortOrder: c.sortOrder,
      nameEn: c.translations.find((t) => t.locale === 'en')?.name ?? c.slug,
      nameAr: c.translations.find((t) => t.locale === 'ar')?.name ?? c.slug,
      descriptionEn: c.translations.find((t) => t.locale === 'en')?.description ?? '',
      descriptionAr: c.translations.find((t) => t.locale === 'ar')?.description ?? '',
      productCount: c._count.products,
    }));

    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const c = await prisma.category.findUnique({
      where: { slug: req.params.slug },
      include: { translations: true },
    });
    if (!c || !c.isActive) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

    return sendSuccess(res, {
      id: c.id,
      slug: c.slug,
      imageUrl: c.imageUrl,
      nameEn: c.translations.find((t) => t.locale === 'en')?.name ?? c.slug,
      nameAr: c.translations.find((t) => t.locale === 'ar')?.name ?? c.slug,
      descriptionEn: c.translations.find((t) => t.locale === 'en')?.description ?? '',
      descriptionAr: c.translations.find((t) => t.locale === 'ar')?.description ?? '',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
