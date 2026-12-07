import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  CouponType,
  InventoryMovementType,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  RoleName,
} from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditService.js';
import fs from 'node:fs';
import { uploadMiddleware, validateImageMagicBytes } from '../services/storageService.js';
import { getPaymobStatus } from '../services/paymobService.js';
import { dispatchOrderNotification, NotificationEvent } from '../services/notificationService.js';

const router = Router();

const STAFF_ROLES = [
  RoleName.SUPER_ADMIN,
  RoleName.ADMIN,
  RoleName.PRODUCT_MANAGER,
  RoleName.ORDER_MANAGER,
];

router.use(requireAuth, requireRole(STAFF_ROLES));

// 1. Dashboard Overview & Analytics
router.get('/overview', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const [
      orders,
      customersCount,
      productsCount,
      pendingOrdersCount,
      inventories,
      recentOrders,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { status: { not: OrderStatus.CANCELLED } },
        select: { totalEgp: true, createdAt: true, status: true },
      }),
      prisma.user.count({ where: { role: { name: RoleName.CUSTOMER } } }),
      prisma.product.count(),
      prisma.order.count({ where: { status: OrderStatus.PENDING_CONFIRMATION } }),
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { include: { translations: true } },
            },
          },
        },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
    ]);

    const totalRevenueEgp = orders.reduce((sum, o) => sum + Number(o.totalEgp), 0);
    const lowStockItems = inventories
      .filter((i) => i.quantity <= i.lowStockThreshold)
      .map((i) => ({
        inventoryId: i.id,
        variantId: i.variantId,
        sku: i.variant.sku,
        productNameEn: i.variant.product.translations.find((t) => t.locale === 'en')?.name ?? i.variant.sku,
        productNameAr: i.variant.product.translations.find((t) => t.locale === 'ar')?.name ?? i.variant.sku,
        weightLabelEn: i.variant.weightLabelEn,
        quantity: i.quantity,
        lowStockThreshold: i.lowStockThreshold,
      }));

      // Group revenue by day (last 14 days)
    const dailyMap = new Map<string, { date: string; revenueEgp: number; orders: number }>();
    for (const o of orders) {
      const date = o.createdAt.toISOString().slice(0, 10);
      const curr = dailyMap.get(date) ?? { date, revenueEgp: 0, orders: 0 };
      curr.revenueEgp += Number(o.totalEgp);
      curr.orders += 1;
      dailyMap.set(date, curr);
    }
    const salesSeries = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    // Best-selling products from non-cancelled orders
    const orderItems = await prisma.orderItem.findMany({
      where: { order: { status: { not: OrderStatus.CANCELLED } } },
      select: { sku: true, productNameEn: true, productNameAr: true, quantity: true, totalPriceEgp: true },
    });
    const bestMap = new Map<string, { sku: string; nameEn: string; nameAr: string; unitsSold: number; revenueEgp: number }>();
    for (const item of orderItems) {
      const key = item.sku;
      const curr = bestMap.get(key) ?? {
        sku: item.sku,
        nameEn: item.productNameEn,
        nameAr: item.productNameAr,
        unitsSold: 0,
        revenueEgp: 0,
      };
      curr.unitsSold += item.quantity;
      curr.revenueEgp += Number(item.totalPriceEgp);
      bestMap.set(key, curr);
    }
    const bestSellingProducts = Array.from(bestMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    const averageOrderValueEgp =
      orders.length > 0 ? Math.round((totalRevenueEgp / orders.length) * 100) / 100 : 0;

    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const monthlyRevenueEgp = Math.round(
      orders
        .filter((o) => o.createdAt.toISOString().startsWith(currentMonthPrefix))
        .reduce((sum, o) => sum + Number(o.totalEgp), 0) * 100
    ) / 100;

    const coupons = await prisma.coupon.findMany({
      select: { code: true, usedCount: true, isActive: true },
      orderBy: { usedCount: 'desc' },
      take: 5,
    });

    return sendSuccess(res, {
      totalRevenueEgp: Math.round(totalRevenueEgp * 100) / 100,
      monthlyRevenueEgp,
      averageOrderValueEgp,
      totalOrders: orders.length,
      totalCustomers: customersCount,
      totalProducts: productsCount,
      pendingOrders: pendingOrdersCount,
      lowStockCount: lowStockItems.length,
      lowStockItems,
      recentOrders,
      salesSeries,
      bestSellingProducts,
      couponPerformance: coupons,
    });
  } catch (err) {
    next(err);
  }
});

// 2. File Upload (Product / Category / Banner Images)
router.post(
  '/upload',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  uploadMiddleware.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) throw new AppError(400, 'FILE_REQUIRED', 'Image file is required');
      if (!validateImageMagicBytes(req.file.path)) {
        fs.unlinkSync(req.file.path);
        throw new AppError(400, 'INVALID_IMAGE_CONTENT', 'Uploaded file content is not a valid JPEG, PNG, or WebP image');
      }
      const url = `/uploads/${req.file.filename}`;
      await logAudit({
        userId: req.user!.id,
        action: 'MEDIA_UPLOAD',
        entityType: 'Media',
        details: { filename: req.file.filename, size: req.file.size },
        ipAddress: req.ip,
      });
      return sendSuccess(res, { url, filename: req.file.filename }, 201);
    } catch (err) {
      next(err);
    }
  }
);

// 3. Products Management
router.get('/products', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const products = await prisma.product.findMany({
      include: {
        category: { include: { translations: true } },
        translations: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: { weightGrams: 'asc' }, include: { inventory: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, products);
  } catch (err) {
    next(err);
  }
});

const productUpsertSchema = z.object({
  slug: z.string().min(2).max(120),
  skuPrefix: z.string().min(2).max(40),
  categoryId: z.string().min(1),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.ACTIVE),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  discountPercent: z.number().min(0).max(90).default(0),
  originCountry: z.string().max(80).nullable().optional(),
  nameEn: z.string().min(2).max(150),
  nameAr: z.string().min(2).max(150),
  shortDescriptionEn: z.string().max(400).optional(),
  shortDescriptionAr: z.string().max(400).optional(),
  descriptionEn: z.string().min(2),
  descriptionAr: z.string().min(2),
  ingredientsEn: z.string().optional(),
  ingredientsAr: z.string().optional(),
  storageInstructionsEn: z.string().optional(),
  storageInstructionsAr: z.string().optional(),
  imageUrl: z.string().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        sku: z.string().min(2),
        weightGrams: z.number().int().min(10),
        weightLabelEn: z.string().min(1),
        weightLabelAr: z.string().min(1),
        priceEgp: z.number().positive(),
        compareAtPriceEgp: z.number().positive().nullable().optional(),
        referencePriceEgp: z.number().positive().nullable().optional(),
        stockQuantity: z.number().int().min(0).default(50),
      })
    )
    .min(1),
});

router.post(
  '/products',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const body = productUpsertSchema.parse(req.body);
      const prisma = await getPrisma();

      const product = await prisma.product.create({
        data: {
          slug: body.slug.trim().toLowerCase(),
          skuPrefix: body.skuPrefix.trim().toUpperCase(),
          categoryId: body.categoryId,
          status: body.status,
          isFeatured: body.isFeatured,
          isBestSeller: body.isBestSeller,
          isDemo: body.isDemo,
          discountPercent: body.discountPercent,
          originCountry: body.originCountry ?? null,
          translations: {
            create: [
              {
                locale: 'en',
                name: body.nameEn,
                shortDescription: body.shortDescriptionEn,
                description: body.descriptionEn,
                ingredients: body.ingredientsEn,
                storageInstructions: body.storageInstructionsEn,
              },
              {
                locale: 'ar',
                name: body.nameAr,
                shortDescription: body.shortDescriptionAr,
                description: body.descriptionAr,
                ingredients: body.ingredientsAr,
                storageInstructions: body.storageInstructionsAr,
              },
            ],
          },
          ...(body.imageUrl
            ? {
                images: {
                  create: [{ url: body.imageUrl, altEn: body.nameEn, altAr: body.nameAr, isPrimary: true }],
                },
              }
            : {}),
          variants: {
            create: body.variants.map((v) => ({
              sku: v.sku.trim().toUpperCase(),
              weightGrams: v.weightGrams,
              weightLabelEn: v.weightLabelEn,
              weightLabelAr: v.weightLabelAr,
              priceEgp: v.priceEgp,
              compareAtPriceEgp: v.compareAtPriceEgp ?? null,
              referencePriceEgp: v.referencePriceEgp ?? null,
              inventory: {
                create: {
                  quantity: v.stockQuantity,
                  movements: {
                    create: {
                      type: InventoryMovementType.INITIAL,
                      delta: v.stockQuantity,
                      balanceAfter: v.stockQuantity,
                      reason: 'Initial product creation',
                    },
                  },
                },
              },
            })),
          },
        },
        include: { translations: true, variants: { include: { inventory: true } }, images: true },
      });

      await logAudit({
        userId: req.user!.id,
        action: 'PRODUCT_CREATE',
        entityType: 'Product',
        entityId: product.id,
        details: { skuPrefix: product.skuPrefix },
        ipAddress: req.ip,
      });

      return sendSuccess(res, product, 201);
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/products/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const body = productUpsertSchema.partial().parse(req.body);
      const prisma = await getPrisma();
      const existing = await prisma.product.findUnique({ where: { id: String(req.params.id) } });
      if (!existing) throw new AppError(404, 'NOT_FOUND', 'Product not found');

      const updated = await prisma.product.update({
        where: { id: existing.id },
        data: {
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
          ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
          ...(body.isBestSeller !== undefined ? { isBestSeller: body.isBestSeller } : {}),
          ...(body.isDemo !== undefined ? { isDemo: body.isDemo } : {}),
          ...(body.discountPercent !== undefined ? { discountPercent: body.discountPercent } : {}),
          ...(body.originCountry !== undefined ? { originCountry: body.originCountry } : {}),
        },
      });

      if (body.nameEn || body.descriptionEn) {
        await prisma.productTranslation.upsert({
          where: { productId_locale: { productId: existing.id, locale: 'en' } },
          update: {
            ...(body.nameEn ? { name: body.nameEn } : {}),
            ...(body.shortDescriptionEn !== undefined ? { shortDescription: body.shortDescriptionEn } : {}),
            ...(body.descriptionEn ? { description: body.descriptionEn } : {}),
            ...(body.ingredientsEn !== undefined ? { ingredients: body.ingredientsEn } : {}),
            ...(body.storageInstructionsEn !== undefined ? { storageInstructions: body.storageInstructionsEn } : {}),
          },
          create: {
            productId: existing.id,
            locale: 'en',
            name: body.nameEn ?? existing.slug,
            description: body.descriptionEn ?? '',
          },
        });
      }

      if (body.nameAr || body.descriptionAr) {
        await prisma.productTranslation.upsert({
          where: { productId_locale: { productId: existing.id, locale: 'ar' } },
          update: {
            ...(body.nameAr ? { name: body.nameAr } : {}),
            ...(body.shortDescriptionAr !== undefined ? { shortDescription: body.shortDescriptionAr } : {}),
            ...(body.descriptionAr ? { description: body.descriptionAr } : {}),
            ...(body.ingredientsAr !== undefined ? { ingredients: body.ingredientsAr } : {}),
            ...(body.storageInstructionsAr !== undefined ? { storageInstructions: body.storageInstructionsAr } : {}),
          },
          create: {
            productId: existing.id,
            locale: 'ar',
            name: body.nameAr ?? existing.slug,
            description: body.descriptionAr ?? '',
          },
        });
      }

      await logAudit({
        userId: req.user!.id,
        action: 'PRODUCT_UPDATE',
        entityType: 'Product',
        entityId: existing.id,
        ipAddress: req.ip,
      });

      return sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/products/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const prisma = await getPrisma();
      await prisma.product.delete({ where: { id: String(req.params.id) } });
      await logAudit({
        userId: req.user!.id,
        action: 'PRODUCT_DELETE',
        entityType: 'Product',
        entityId: String(req.params.id),
        ipAddress: req.ip,
      });
      return sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// 4. Categories Management
router.get('/categories', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const categories = await prisma.category.findMany({
      include: { translations: true, _count: { select: { products: true } } },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/categories',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const body = z
        .object({
          slug: z.string().min(2),
          imageUrl: z.string().optional(),
          sortOrder: z.number().int().default(0),
          nameEn: z.string().min(2),
          nameAr: z.string().min(2),
          descriptionEn: z.string().optional(),
          descriptionAr: z.string().optional(),
        })
        .parse(req.body);
      const prisma = await getPrisma();
      const created = await prisma.category.create({
        data: {
          slug: body.slug.toLowerCase().trim(),
          imageUrl: body.imageUrl ?? null,
          sortOrder: body.sortOrder,
          translations: {
            create: [
              { locale: 'en', name: body.nameEn, description: body.descriptionEn },
              { locale: 'ar', name: body.nameAr, description: body.descriptionAr },
            ],
          },
        },
        include: { translations: true },
      });
      return sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/categories/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const prisma = await getPrisma();
      await prisma.category.delete({ where: { id: String(req.params.id) } });
      return sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// 5. Inventory Management
router.get('/inventory', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const items = await prisma.inventory.findMany({
      include: {
        variant: {
          include: {
            product: { include: { translations: true } },
          },
        },
        movements: { take: 5, orderBy: { createdAt: 'desc' } },
      },
      orderBy: { quantity: 'asc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/inventory/:variantId',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
    try {
      const body = z
        .object({
          quantity: z.number().int().min(0),
          lowStockThreshold: z.number().int().min(0).optional(),
          reason: z.string().max(200).default('Admin inventory adjustment'),
        })
        .parse(req.body);

      const prisma = await getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { variantId: String(req.params.variantId) } });
      if (!inv) throw new AppError(404, 'NOT_FOUND', 'Inventory record not found');

      const delta = body.quantity - inv.quantity;
      const updated = await prisma.inventory.update({
        where: { id: inv.id },
        data: {
          quantity: body.quantity,
          ...(body.lowStockThreshold !== undefined ? { lowStockThreshold: body.lowStockThreshold } : {}),
          movements: {
            create: {
              type: delta >= 0 ? InventoryMovementType.RESTOCK : InventoryMovementType.ADJUSTMENT,
              delta,
              balanceAfter: body.quantity,
              reason: body.reason,
              referenceId: req.user!.id,
            },
          },
        },
      });

      await logAudit({
        userId: req.user!.id,
        action: 'INVENTORY_ADJUST',
        entityType: 'Inventory',
        entityId: inv.id,
        details: { delta, newQuantity: body.quantity },
        ipAddress: req.ip,
      });

      return sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  }
);

// 6. Orders Management & CSV Export
router.get('/orders', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' && req.query.status ? (req.query.status as OrderStatus) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const prisma = await getPrisma();

    const orders = await prisma.order.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { orderNumber: { contains: search, mode: 'insensitive' } },
                { customerName: { contains: search, mode: 'insensitive' } },
                { customerPhone: { contains: search, mode: 'insensitive' } },
                { customerEmail: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { items: true, payment: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/orders/:id/status',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ORDER_MANAGER]),
  async (req, res, next) => {
    try {
      const body = z
        .object({
          status: z.nativeEnum(OrderStatus).optional(),
          paymentStatus: z.nativeEnum(PaymentStatus).optional(),
          trackingNote: z.string().max(300).optional(),
        })
        .parse(req.body);

      const prisma = await getPrisma();
      const orderId = String(req.params.id);

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });
        if (!existing) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

        // Restore stock when transitioning into CANCELLED from a non-cancelled status
        if (body.status === OrderStatus.CANCELLED && existing.status !== OrderStatus.CANCELLED) {
          for (const item of existing.items) {
            if (!item.variantId) continue;
            const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
            if (inv) {
              const nextQty = inv.quantity + item.quantity;
              await tx.inventory.update({
                where: { id: inv.id },
                data: { quantity: nextQty },
              });
              await tx.inventoryMovement.create({
                data: {
                  inventoryId: inv.id,
                  type: InventoryMovementType.RETURN,
                  delta: item.quantity,
                  balanceAfter: nextQty,
                  reason: `Order ${existing.orderNumber} cancelled`,
                  referenceId: existing.orderNumber,
                },
              });
            }
          }
        }

        return tx.order.update({
          where: { id: orderId },
          data: {
            ...(body.status ? { status: body.status } : {}),
            ...(body.paymentStatus ? { paymentStatus: body.paymentStatus } : {}),
            ...(body.trackingNote !== undefined ? { trackingNote: body.trackingNote } : {}),
          },
        });
      });

      await logAudit({
        userId: req.user!.id,
        action: 'ORDER_STATUS_UPDATE',
        entityType: 'Order',
        entityId: updated.id,
        details: body,
        ipAddress: req.ip,
      });

      const statusEventMap: Partial<Record<OrderStatus, NotificationEvent>> = {
        CONFIRMED: 'ORDER_CONFIRMED',
        PROCESSING: 'ORDER_PROCESSING',
        SHIPPED: 'ORDER_SHIPPED',
        DELIVERED: 'ORDER_DELIVERED',
        CANCELLED: 'ORDER_CANCELLED',
      };
      const notifEvent = body.status ? statusEventMap[body.status] : undefined;
      if (notifEvent) {
        await dispatchOrderNotification(notifEvent, {
          orderNumber: updated.orderNumber,
          customerName: updated.customerName,
          customerEmail: updated.customerEmail,
          customerPhone: updated.customerPhone,
          totalEgp: Number(updated.totalEgp),
          locale: updated.locale === 'ar' ? 'ar' : 'en',
        });
      }

      return sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/orders/export/csv',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ORDER_MANAGER]),
  async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    const header = 'OrderNumber,CustomerName,Phone,Governorate,TotalEGP,PaymentMethod,PaymentStatus,OrderStatus,CreatedAt\n';
    const rows = orders
      .map(
        (o) =>
          `"${o.orderNumber}","${o.customerName.replace(/"/g, '""')}","${o.customerPhone}","${o.shippingGovernorate}",${o.totalEgp},${o.paymentMethod},${o.paymentStatus},${o.status},"${o.createdAt.toISOString()}"`
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="spicora-orders.csv"');
    res.send(header + rows);
  } catch (err) {
    next(err);
  }
});

// 7. Customers Management
router.get('/customers', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const customers = await prisma.user.findMany({
      where: { role: { name: RoleName.CUSTOMER } },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        customerProfile: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, customers);
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:id', async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    const customer = await prisma.user.findUnique({
      where: { id: String(req.params.id) },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        customerProfile: true,
        orders: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!customer) throw new AppError(404, 'NOT_FOUND', 'Customer not found');
    return sendSuccess(res, customer);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/customers/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.ORDER_MANAGER]),
  async (req, res, next) => {
    try {
      const body = z
        .object({
          fullName: z.string().min(2).max(100).optional(),
          phone: z.string().max(25).nullable().optional(),
          isActive: z.boolean().optional(),
        })
        .parse(req.body);
      const prisma = await getPrisma();
      const updated = await prisma.user.update({
        where: { id: String(req.params.id) },
        data: body,
        select: { id: true, email: true, fullName: true, phone: true, isActive: true },
      });
      await logAudit({
        userId: req.user!.id,
        action: 'CUSTOMER_UPDATE',
        entityType: 'User',
        entityId: updated.id,
        details: body,
        ipAddress: req.ip,
      });
      return sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  }
);

// 8. Reviews Moderation
router.get('/reviews', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const reviews = await prisma.review.findMany({
      include: { product: { include: { translations: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/reviews/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
  try {
    const { isApproved } = z.object({ isApproved: z.boolean() }).parse(req.body);
    const prisma = await getPrisma();
    const updated = await prisma.review.update({
      where: { id: String(req.params.id) },
      data: { isApproved },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete(
  '/reviews/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    await prisma.review.delete({ where: { id: String(req.params.id) } });
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

// 9. Coupons Management
router.get('/coupons', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, coupons);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/coupons',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN]),
  async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(2).max(40),
        type: z.nativeEnum(CouponType),
        value: z.number().positive(),
        minOrderEgp: z.number().positive().nullable().optional(),
        maxDiscountEgp: z.number().positive().nullable().optional(),
        usageLimit: z.number().int().positive().nullable().optional(),
        expiresAt: z.string().nullable().optional(),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const coupon = await prisma.coupon.create({
      data: {
        code: body.code.trim().toUpperCase(),
        type: body.type,
        value: body.value,
        minOrderEgp: body.minOrderEgp ?? null,
        maxDiscountEgp: body.maxDiscountEgp ?? null,
        usageLimit: body.usageLimit ?? null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        isActive: body.isActive,
      },
    });
    return sendSuccess(res, coupon, 201);
  } catch (err) {
    next(err);
  }
});

router.delete(
  '/coupons/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN]),
  async (req, res, next) => {
  try {
    const prisma = await getPrisma();
    await prisma.coupon.delete({ where: { id: String(req.params.id) } });
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

// 10. CMS (Banners, Pages, FAQs)
router.get('/cms/banners', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    return sendSuccess(res, await prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } }));
  } catch (err) {
    next(err);
  }
});

router.put(
  '/cms/banners/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
  try {
    const body = z
      .object({
        titleEn: z.string().min(1),
        titleAr: z.string().min(1),
        subtitleEn: z.string().nullable().optional(),
        subtitleAr: z.string().nullable().optional(),
        ctaTextEn: z.string().nullable().optional(),
        ctaTextAr: z.string().nullable().optional(),
        ctaUrl: z.string().nullable().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const updated = await prisma.banner.update({ where: { id: String(req.params.id) }, data: body });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.get('/cms/pages', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    return sendSuccess(res, await prisma.page.findMany({ orderBy: { slug: 'asc' } }));
  } catch (err) {
    next(err);
  }
});

router.put(
  '/cms/pages/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.PRODUCT_MANAGER]),
  async (req, res, next) => {
  try {
    const body = z
      .object({
        titleEn: z.string().min(1),
        titleAr: z.string().min(1),
        contentEn: z.string().min(1),
        contentAr: z.string().min(1),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const updated = await prisma.page.update({ where: { id: String(req.params.id) }, data: body });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

// 11. Shipping & Website Settings
router.get('/shipping', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const rates = await prisma.shippingRate.findMany({
      include: { zone: true },
      orderBy: { governorate: 'asc' },
    });
    return sendSuccess(res, rates);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/shipping/:id',
  requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN]),
  async (req, res, next) => {
  try {
    const body = z
      .object({
        feeEgp: z.number().min(0),
        freeShippingThreshold: z.number().min(0).nullable().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    const prisma = await getPrisma();
    const updated = await prisma.shippingRate.update({ where: { id: String(req.params.id) }, data: body });
    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const settings = await prisma.websiteSetting.findMany({ orderBy: { key: 'asc' } });
    return sendSuccess(res, {
      settings,
      paymentGateway: getPaymobStatus(),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN]), async (req, res, next) => {
  try {
    const body = z
      .object({
        updates: z.array(z.object({ key: z.string().min(1), value: z.string() })),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    for (const item of body.updates) {
      await prisma.websiteSetting.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value },
      });
    }

    await logAudit({
      userId: req.user!.id,
      action: 'SETTINGS_UPDATE',
      entityType: 'WebsiteSetting',
      details: { keys: body.updates.map((u) => u.key) },
      ipAddress: req.ip,
    });

    return sendSuccess(res, { updated: true });
  } catch (err) {
    next(err);
  }
});

// 12. Users & Roles Management
router.get('/users', requireRole([RoleName.SUPER_ADMIN, RoleName.ADMIN]), async (_req, res, next) => {
  try {
    const prisma = await getPrisma();
    const [users, roles] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          createdAt: true,
          role: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.role.findMany(),
    ]);
    return sendSuccess(res, { users, roles });
  } catch (err) {
    next(err);
  }
});

router.post('/users', requireRole([RoleName.SUPER_ADMIN]), async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(8),
        roleName: z.nativeEnum(RoleName),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    const role = await prisma.role.findUnique({ where: { name: body.roleName } });
    if (!role) throw new AppError(400, 'INVALID_ROLE', 'Role not found');

    const passwordHash = await bcrypt.hash(body.password, 12);
    const created = await prisma.user.create({
      data: {
        email: body.email.toLowerCase().trim(),
        fullName: body.fullName.trim(),
        passwordHash,
        roleId: role.id,
      },
      select: { id: true, email: true, fullName: true, role: { select: { name: true } } },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'STAFF_USER_CREATE',
      entityType: 'User',
      entityId: created.id,
      details: { role: body.roleName },
      ipAddress: req.ip,
    });

    return sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', requireRole([RoleName.SUPER_ADMIN]), async (req, res, next) => {
  try {
    const body = z
      .object({
        roleName: z.nativeEnum(RoleName).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const prisma = await getPrisma();
    let roleId: string | undefined;
    if (body.roleName) {
      const role = await prisma.role.findUnique({ where: { name: body.roleName } });
      if (!role) throw new AppError(400, 'INVALID_ROLE', 'Role not found');
      roleId = role.id;
    }

    const updated = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: {
        ...(roleId ? { roleId } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
      select: { id: true, email: true, fullName: true, isActive: true, role: { select: { name: true } } },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'USER_ROLE_UPDATE',
      entityType: 'User',
      entityId: updated.id,
      details: body,
      ipAddress: req.ip,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

export default router;
