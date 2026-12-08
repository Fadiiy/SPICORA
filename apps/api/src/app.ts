import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { getUploadDir } from './services/storageService.js';
import { getPrisma, isUsingPglite } from './db/prisma.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';
import cartRoutes from './routes/cart.js';
import wishlistRoutes from './routes/wishlist.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import reviewRoutes from './routes/reviews.js';
import shippingRoutes from './routes/shipping.js';
import publicContentRoutes from './routes/publicContent.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      frameguard: { action: 'deny' },
      hsts: env.NODE_ENV === 'production',
    })
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(getUploadDir())
  );
  app.use('/api', apiRateLimiter);

  app.get('/sitemap.xml', async (_req, res, next) => {
    try {
      const prisma = await getPrisma();
      const [products, categories] = await Promise.all([
        prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { slug: true, updatedAt: true } }),
        prisma.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      ]);
      const base = env.APP_URL.replace(/\/$/, '');
      const staticPaths = ['', '/shop', '/categories', '/about', '/story', '/manufacturing', '/quality', '/ingredients', '/contact', '/faq', '/recipes', '/spice-finder'];
      const urls = [
        ...staticPaths.map((p) => `<url><loc>${base}${p || '/'}</loc><changefreq>weekly</changefreq></url>`),
        ...categories.map((c) => `<url><loc>${base}/categories/${c.slug}</loc><lastmod>${c.updatedAt.toISOString()}</lastmod></url>`),
        ...products.map((p) => `<url><loc>${base}/products/${p.slug}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`),
      ];
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/health', async (_req, res) => {
    try {
      const prisma = await getPrisma();
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        success: true,
        data: {
          status: 'ok',
          database: isUsingPglite() ? 'pglite-postgres' : 'postgresql',
          brand: env.BRAND_NAME,
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      res.status(503).json({
        success: false,
        error: { code: 'DB_UNAVAILABLE', message: 'Database health check failed' },
      });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/shipping', shippingRoutes);
  app.use('/api', publicContentRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'API route not found' },
    });
  });

  // Serve built React frontend together with the Express API in single-service deployments
  const webDistDir = path.resolve(process.cwd(), '../web/dist');
  if (fs.existsSync(webDistDir)) {
    app.use(express.static(webDistDir));
    app.get(/^\/(?!api|uploads|sitemap\.xml).*/, (_req, res) => {
      res.sendFile(path.join(webDistDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
