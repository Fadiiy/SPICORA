import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { RoleName } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { requireAuth, signAccessToken, signRefreshToken } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email().max(150),
  password: z.string().min(8).max(100),
  phone: z.string().min(7).max(25).optional(),
  preferredLocale: z.enum(['en', 'ar']).optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function setAuthCookies(res: Parameters<typeof sendSuccess>[0], accessToken: string, refreshToken: string) {
  const isProd = env.NODE_ENV === 'production';
  res.cookie('spicora_access', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 2 * 60 * 60 * 1000,
  });
  res.cookie('spicora_refresh', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const prisma = await getPrisma();
    const email = body.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const customerRole = await prisma.role.findUnique({ where: { name: RoleName.CUSTOMER } });
    if (!customerRole) {
      throw new AppError(500, 'ROLE_MISSING', 'Customer role is not initialized');
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: body.fullName.trim(),
        phone: body.phone?.trim() ?? null,
        preferredLocale: body.preferredLocale,
        roleId: customerRole.id,
        customerProfile: {
          create: { defaultPhone: body.phone?.trim() ?? null },
        },
      },
      include: { role: true },
    });

    const payload = { sub: user.id, email: user.email, role: user.role.name };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    setAuthCookies(res, accessToken, refreshToken);

    return sendSuccess(
      res,
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role.name,
          preferredLocale: user.preferredLocale,
        },
        accessToken,
      },
      201
    );
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const prisma = await getPrisma();
    const email = body.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      await logAudit({
        action: 'LOGIN_FAILED',
        entityType: 'Auth',
        details: { email },
        ipAddress: req.ip,
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account is currently disabled');
    }

    if (user.role.name !== RoleName.CUSTOMER) {
      await logAudit({
        userId: user.id,
        action: 'ADMIN_LOGIN',
        entityType: 'Auth',
        details: { role: user.role.name },
        ipAddress: req.ip,
      });
    }

    const payload = { sub: user.id, email: user.email, role: user.role.name };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    setAuthCookies(res, accessToken, refreshToken);

    return sendSuccess(res, {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role.name,
        preferredLocale: user.preferredLocale,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('spicora_access');
  res.clearCookie('spicora_refresh');
  return sendSuccess(res, { loggedOut: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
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
        emailVerified: true,
        createdAt: true,
        role: { select: { name: true } },
      },
    });
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
    return sendSuccess(res, {
      ...user,
      role: user.role.name,
      permissions: req.user!.permissions,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const prisma = await getPrisma();
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      if (env.NODE_ENV !== 'production') {
        console.info(`[SPICORA Dev Email] Password reset link: ${env.APP_URL}/account/reset-password?token=${rawToken}`);
      }
    }

    return sendSuccess(res, {
      message: 'If an account exists for that email, password reset instructions have been generated.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const body = z
      .object({
        token: z.string().min(10),
        newPassword: z.string().min(8).max(100),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const tokenHash = crypto.createHash('sha256').update(body.token).digest('hex');
    const resetRecord = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      throw new AppError(400, 'INVALID_TOKEN', 'Reset token is invalid or has expired');
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return sendSuccess(res, { message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
