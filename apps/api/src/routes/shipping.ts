import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/zones', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const rates = await prisma.shippingRate.findMany({
      where: { isActive: true },
      include: { zone: true },
      orderBy: { governorate: 'asc' },
    });
    return sendSuccess(
      res,
      rates.map((r) => ({
        id: r.id,
        governorate: r.governorate,
        governorateAr: r.governorateAr,
        feeEgp: Number(r.feeEgp),
        freeShippingThreshold: r.freeShippingThreshold ? Number(r.freeShippingThreshold) : null,
        estimatedDaysMin: r.estimatedDaysMin,
        estimatedDaysMax: r.estimatedDaysMax,
        zoneNameEn: r.zone.nameEn,
        zoneNameAr: r.zone.nameAr,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/calculate', async (req, res, next) => {
  try {
    const body = z
      .object({
        governorate: z.string().min(1),
        subtotalEgp: z.number().min(0),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const rate = await prisma.shippingRate.findFirst({
      where: {
        governorate: { equals: body.governorate.trim(), mode: 'insensitive' },
        isActive: true,
      },
    });

    if (!rate) {
      return sendSuccess(res, {
        governorate: body.governorate,
        feeEgp: body.subtotalEgp >= 1000 ? 0 : 65,
        freeShippingThreshold: 1000,
        estimatedDaysMin: 2,
        estimatedDaysMax: 5,
      });
    }

    const threshold = rate.freeShippingThreshold ? Number(rate.freeShippingThreshold) : null;
    const feeEgp = threshold !== null && body.subtotalEgp >= threshold ? 0 : Number(rate.feeEgp);

    return sendSuccess(res, {
      governorate: rate.governorate,
      governorateAr: rate.governorateAr,
      feeEgp,
      freeShippingThreshold: threshold,
      estimatedDaysMin: rate.estimatedDaysMin,
      estimatedDaysMax: rate.estimatedDaysMax,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
