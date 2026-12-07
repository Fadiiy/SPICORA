import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/settings/public', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const rows = await prisma.websiteSetting.findMany({ where: { isPublic: true } });
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    return sendSuccess(res, settings);
  } catch (err) {
    next(err);
  }
});

router.get('/banners', async (req, res, next) => {
  try {
    const placement = typeof req.query.placement === 'string' ? req.query.placement : undefined;
    const prisma = await getPrisma();
    const banners = await prisma.banner.findMany({
      where: { isActive: true, ...(placement ? { placement } : {}) },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, banners);
  } catch (err) {
    next(err);
  }
});

router.get('/pages/:slug', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const page = await prisma.page.findUnique({ where: { slug: req.params.slug } });
    if (!page || !page.isPublished) throw new AppError(404, 'PAGE_NOT_FOUND', 'Page not found');
    return sendSuccess(res, page);
  } catch (err) {
    next(err);
  }
});

router.get('/faqs', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const faqs = await prisma.fAQ.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, faqs);
  } catch (err) {
    next(err);
  }
});

router.get('/recipes', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const recipes = await prisma.recipe.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, recipes);
  } catch (err) {
    next(err);
  }
});

router.post('/newsletter', async (req, res, next) => {
  try {
    const body = z
      .object({
        email: z.string().email().max(150),
        locale: z.enum(['en', 'ar']).default('en'),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    await prisma.newsletterSubscriber.upsert({
      where: { email: body.email.toLowerCase().trim() },
      update: { isActive: true, locale: body.locale },
      create: { email: body.email.toLowerCase().trim(), locale: body.locale },
    });
    return sendSuccess(res, { subscribed: true }, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/contact', async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(100),
        email: z.string().email().max(150),
        phone: z.string().max(30).optional(),
        subject: z.string().min(2).max(150),
        message: z.string().min(10).max(2000),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const created = await prisma.contactMessage.create({ data: body });
    return sendSuccess(res, { id: created.id, received: true }, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/coupons/validate', async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(1),
        subtotalEgp: z.number().min(0),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const coupon = await prisma.coupon.findUnique({ where: { code: body.code.trim().toUpperCase() } });
    const now = new Date();
    if (
      !coupon ||
      !coupon.isActive ||
      (coupon.startsAt && coupon.startsAt > now) ||
      (coupon.expiresAt && coupon.expiresAt < now) ||
      (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) ||
      (coupon.minOrderEgp && body.subtotalEgp < Number(coupon.minOrderEgp))
    ) {
      throw new AppError(400, 'INVALID_COUPON', 'Coupon is invalid, expired, or does not meet minimum order');
    }
    return sendSuccess(res, {
      code: coupon.code,
      type: coupon.type,
      value: Number(coupon.value),
      maxDiscountEgp: coupon.maxDiscountEgp ? Number(coupon.maxDiscountEgp) : null,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
