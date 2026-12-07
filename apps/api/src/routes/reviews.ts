import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { optionalAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/product/:productId', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const reviews = await prisma.review.findMany({
      where: { productId: req.params.productId, isApproved: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        productId: z.string().min(1),
        authorName: z.string().min(2).max(80),
        rating: z.number().int().min(1).max(5),
        title: z.string().max(120).optional(),
        comment: z.string().min(5).max(1000),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const review = await prisma.review.create({
      data: {
        productId: body.productId,
        userId: req.user?.id ?? null,
        authorName: body.authorName.trim(),
        rating: body.rating,
        title: body.title?.trim() ?? null,
        comment: body.comment.trim(),
        isApproved: false, // Moderated by admin before public display
        isDemo: false,
      },
    });
    return sendSuccess(res, review, 201);
  } catch (err) {
    next(err);
  }
});

export default router;
