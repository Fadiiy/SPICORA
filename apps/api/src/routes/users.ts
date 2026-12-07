import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();
router.use(requireAuth);

router.get('/profile', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        preferredLocale: true,
        customerProfile: true,
      },
    });
    return sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2).max(100).optional(),
        phone: z.string().min(7).max(25).nullable().optional(),
        preferredLocale: z.enum(['en', 'ar']).optional(),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(body.fullName !== undefined ? { fullName: body.fullName.trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.preferredLocale !== undefined ? { preferredLocale: body.preferredLocale } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        preferredLocale: true,
      },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.get('/addresses', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, addresses);
  } catch (err) {
    next(err);
  }
});

const addressSchema = z.object({
  label: z.string().min(1).max(40).default('Home'),
  fullName: z.string().min(2).max(100),
  phone: z.string().min(7).max(25),
  governorate: z.string().min(2).max(60),
  city: z.string().min(2).max(80),
  street: z.string().min(3).max(200),
  building: z.string().max(40).optional(),
  floor: z.string().max(20).optional(),
  apartment: z.string().max(20).optional(),
  notes: z.string().max(300).optional(),
  isDefault: z.boolean().optional().default(false),
});

router.post('/addresses', async (req, res, next) => {
  try {
    const body = addressSchema.parse(req.body);
    const prisma = await getPrisma();

    if (body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user!.id,
        ...body,
      },
    });
    return sendSuccess(res, address, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/addresses/:id', async (req, res, next) => {
  try {
    const body = addressSchema.partial().parse(req.body);
    const prisma = await getPrisma();

    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found');

    if (body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.address.update({
      where: { id: existing.id },
      data: body,
    });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found');
    await prisma.address.delete({ where: { id: existing.id } });
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
