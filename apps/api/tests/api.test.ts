import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ensurePgliteSchema } from '../src/db/bootstrap.js';
import { seedDatabaseIfEmpty } from '../src/db/autoSeed.js';
import { closePrisma } from '../src/db/prisma.js';
import { env } from '../src/config/env.js';

const app = createApp();

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await ensurePgliteSchema();
  await seedDatabaseIfEmpty();
}, 30_000);

afterAll(async () => {
  await closePrisma();
});

describe('SPICORA API Integration & Security Suite', () => {
  let customerToken = '';
  let adminToken = '';
  let sampleVariantId = '';
  let createdOrderNumber = '';

  it('GET /api/health returns ok with database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/products returns seeded Egyptian spice catalog with pagination', async () => {
    const res = await request(app).get('/api/products?limit=10&page=1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(10);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(30);
    sampleVariantId = res.body.data[0].variants[0].id;
  });

  it('GET /api/products supports Arabic & English search', async () => {
    const enRes = await request(app).get('/api/products?search=Cumin');
    expect(enRes.status).toBe(200);
    expect(enRes.body.data.length).toBeGreaterThanOrEqual(1);

    const arRes = await request(app).get(`/api/products?search=${encodeURIComponent('كمون')}`);
    expect(arRes.status).toBe(200);
    expect(arRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/auth/register & login work and protect private routes', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Test Chef',
      email: 'chef.test@spicora.example',
      password: 'Password@123',
      phone: '+201022223333',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    customerToken = reg.body.data.accessToken;

    const dup = await request(app).post('/api/auth/register').send({
      fullName: 'Test Chef',
      email: 'chef.test@spicora.example',
      password: 'Password@123',
    });
    expect(dup.status).toBe(409);
  });

  it('Cart & Coupon calculation runs server-side', async () => {
    const guestHeader = { 'x-guest-token': 'gst_test_session_12345' };
    const addRes = await request(app)
      .post('/api/cart/items')
      .set(guestHeader)
      .send({ variantId: sampleVariantId, quantity: 3 });

    expect(addRes.status).toBe(201);
    expect(addRes.body.data.items.length).toBe(1);
    expect(addRes.body.data.subtotalEgp).toBeGreaterThan(0);

    const couponRes = await request(app)
      .post('/api/cart/apply-coupon')
      .set(guestHeader)
      .send({ couponCode: 'SPICORA10' });

    if (addRes.body.data.subtotalEgp >= 200) {
      expect(couponRes.status).toBe(200);
      expect(couponRes.body.data.discountEgp).toBeGreaterThan(0);
    }
  });

  it('POST /api/orders creates COD order with server-calculated totals & tracks it', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Test Chef',
        customerEmail: 'chef.test@spicora.example',
        customerPhone: '+201022223333',
        shippingGovernorate: 'Cairo',
        shippingCity: 'Maadi',
        shippingAddress: '10 Nile Corniche',
        paymentMethod: 'COD',
        locale: 'en',
        items: [{ variantId: sampleVariantId, quantity: 2 }],
      });

    expect(orderRes.status).toBe(201);
    createdOrderNumber = orderRes.body.data.order.orderNumber;
    expect(createdOrderNumber).toMatch(/^SPC-/);
    expect(orderRes.body.data.order.paymentStatus).toBe('UNPAID');
    expect(orderRes.body.data.order.status).toBe('PENDING_CONFIRMATION');

    const trackRes = await request(app).get(`/api/orders/track/${createdOrderNumber}`);
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.orderNumber).toBe(createdOrderNumber);
  });

  it('POST /api/payments/paymob/webhook rejects invalid HMAC signatures', async () => {
    const res = await request(app)
      .post('/api/payments/paymob/webhook?hmac=invalidhmac')
      .send({ obj: { id: 'tx_1', success: true } });
    expect(res.status).toBe(401);
  });

  it('Admin routes enforce RBAC: forbid customer (403) and allow Super Admin (200)', async () => {
    const custAttempt = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custAttempt.status).toBe(403);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@spicora.example',
      password: 'Admin@123456',
    });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.data.accessToken;

    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.totalProducts).toBeGreaterThanOrEqual(30);
    expect(adminRes.body.data.totalOrders).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(adminRes.body.data.bestSellingProducts)).toBe(true);
  });

  it('GET /sitemap.xml returns valid XML sitemap and cancelling order restores inventory', async () => {
    const sitemapRes = await request(app).get('/sitemap.xml');
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.headers['content-type']).toContain('application/xml');
    expect(sitemapRes.text).toContain('<urlset');

    const invBeforeRes = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${adminToken}`);
    const invBefore = invBeforeRes.body.data.find((i: any) => i.variantId === sampleVariantId);

    const ordersRes = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`);
    const targetOrder = ordersRes.body.data.find((o: any) => o.orderNumber === createdOrderNumber);

    const cancelRes = await request(app)
      .patch(`/api/admin/orders/${targetOrder.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');

    const invAfterRes = await request(app)
      .get('/api/admin/inventory')
      .set('Authorization', `Bearer ${adminToken}`);
    const invAfter = invAfterRes.body.data.find((i: any) => i.variantId === sampleVariantId);
    expect(invAfter.quantity).toBe(invBefore.quantity + 2);
  });

  it('Prevents invalid cart quantities, supports variant switching, and blocks duplicate orders', async () => {
    const guestHeader = { 'x-guest-token': 'gst_variant_switch_999' };
    const prodList = await request(app).get('/api/products?limit=5');
    const multiVarProd = prodList.body.data.find((p: any) => p.variants.length >= 2);
    const v1 = multiVarProd.variants[0].id;
    const v2 = multiVarProd.variants[1].id;

    // Invalid quantity rejected
    const badQty = await request(app)
      .post('/api/cart/items')
      .set(guestHeader)
      .send({ variantId: v1, quantity: 0 });
    expect(badQty.status).toBe(400);

    // Add v1 then switch to v2
    await request(app).post('/api/cart/items').set(guestHeader).send({ variantId: v1, quantity: 1 });
    const switchRes = await request(app)
      .patch(`/api/cart/items/${v1}`)
      .set(guestHeader)
      .send({ newVariantId: v2 });
    expect(switchRes.status).toBe(200);
    expect(switchRes.body.data.items[0].variantId).toBe(v2);

    // Duplicate order idempotency protection
    const idemKey = 'idem_test_order_12345';
    const orderPayload = {
      customerName: 'Idem Customer',
      customerEmail: 'idem@spicora.example',
      customerPhone: '+201055556666',
      shippingGovernorate: 'Giza',
      shippingCity: 'Dokki',
      shippingAddress: '22 Tahrir St',
      paymentMethod: 'COD',
      idempotencyKey: idemKey,
      items: [{ variantId: v2, quantity: 1 }],
    };
    const firstOrder = await request(app).post('/api/orders').send(orderPayload);
    expect(firstOrder.status).toBe(201);

    const dupOrder = await request(app).post('/api/orders').send(orderPayload);
    expect(dupOrder.status).toBe(409);
    expect(dupOrder.body.error.code).toBe('DUPLICATE_ORDER');
  });

  it('Enforces customer order isolation and RBAC for ORDER_MANAGER', async () => {
    // Another customer cannot view first customer order
    const otherReg = await request(app).post('/api/auth/register').send({
      fullName: 'Other User',
      email: 'other.user@spicora.example',
      password: 'Password@123',
    });
    const otherToken = otherReg.body.data.accessToken;
    const stealAttempt = await request(app)
      .get(`/api/orders/${createdOrderNumber}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(stealAttempt.status).toBe(404);

    // Super Admin creates ORDER_MANAGER staff user
    const staffCreate = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Order Mgr',
        email: 'ordermgr@spicora.example',
        password: 'Password@123',
        roleName: 'ORDER_MANAGER',
      });
    expect(staffCreate.status).toBe(201);

    const mgrLogin = await request(app).post('/api/auth/login').send({
      email: 'ordermgr@spicora.example',
      password: 'Password@123',
    });
    const mgrToken = mgrLogin.body.data.accessToken;

    // ORDER_MANAGER can list orders, but gets 403 on deleting products or updating settings
    const ordersOk = await request(app).get('/api/admin/orders').set('Authorization', `Bearer ${mgrToken}`);
    expect(ordersOk.status).toBe(200);

    const settingsDenied = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${mgrToken}`)
      .send({ updates: [{ key: 'brand_name', value: 'HACKED' }] });
    expect(settingsDenied.status).toBe(403);
  });

  it('Processes valid Paymob HMAC webhook once, rejects duplicates, and handles failed payments', async () => {
    (env as any).PAYMOB_HMAC_SECRET = 'test_paymob_hmac_secret_123';

    // Create an ONLINE_PAYMOB order
    const onlineOrderRes = await request(app).post('/api/orders').send({
      customerName: 'Online Buyer',
      customerEmail: 'online@spicora.example',
      customerPhone: '+201099998888',
      shippingGovernorate: 'Cairo',
      shippingCity: 'Nasr City',
      shippingAddress: '5 Abbas El Akkad',
      paymentMethod: 'ONLINE_PAYMOB',
      items: [{ variantId: sampleVariantId, quantity: 1 }],
    });
    expect(onlineOrderRes.status).toBe(201);
    const onlineOrderNum = onlineOrderRes.body.data.order.orderNumber;
    const expectedAmountCents = Math.round(Number(onlineOrderRes.body.data.order.totalEgp) * 100);

    const obj = {
      amount_cents: expectedAmountCents,
      created_at: '2026-12-07T20:00:00',
      currency: 'EGP',
      error_occured: false,
      has_parent_transaction: false,
      id: 998877,
      integration_id: 123,
      is_3d_secure: true,
      is_auth: false,
      is_capture: false,
      is_refunded: false,
      is_standalone_payment: true,
      is_voided: false,
      order: { id: 5544, merchant_order_id: onlineOrderNum },
      owner: 1,
      pending: false,
      source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
      success: true,
    };

    const concat = [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured,
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      obj.order.id,
      obj.owner,
      obj.pending,
      obj.source_data.pan,
      obj.source_data.sub_type,
      obj.source_data.type,
      obj.success,
    ]
      .map((v) => String(v))
      .join('');

    const hmac = crypto.createHmac('sha512', env.PAYMOB_HMAC_SECRET).update(concat).digest('hex');

    const hookRes = await request(app).post(`/api/payments/paymob/webhook?hmac=${hmac}`).send({ obj });
    expect(hookRes.status).toBe(200);
    expect(hookRes.body.data.processed).toBe(true);
    expect(hookRes.body.data.status).toBe('PAID');

    // Duplicate webhook should not double-process
    const dupHook = await request(app).post(`/api/payments/paymob/webhook?hmac=${hmac}`).send({ obj });
    expect(dupHook.status).toBe(200);
    expect(dupHook.body.data.duplicate).toBe(true);
  });

  it('Executes full 18-step staging launch simulation from discovery to delivery & BI report', async () => {
    // 1-4: Categories, search, and product detail with weight variants
    const cats = await request(app).get('/api/categories');
    expect(cats.status).toBe(200);
    const search = await request(app).get('/api/products?search=Turmeric');
    expect(search.status).toBe(200);
    const slug = search.body.data[0].slug;
    const detail = await request(app).get(`/api/products/${slug}`);
    expect(detail.status).toBe(200);
    const chosenVariant = detail.body.data.variants[0];
    const initialStock = chosenVariant.stockQuantity;

    // 5-7: Add to cart & apply coupon
    const simGuest = { 'x-guest-token': 'gst_staging_sim_001' };
    const addRes = await request(app)
      .post('/api/cart/items')
      .set(simGuest)
      .send({ variantId: chosenVariant.id, quantity: 4 });
    expect(addRes.status).toBe(201);

    // 8-10: Submit COD order
    const orderRes = await request(app).post('/api/orders').send({
      customerName: 'Staging Sim Customer',
      customerEmail: 'sim@spicora.example',
      customerPhone: '+201077778888',
      shippingGovernorate: 'Cairo',
      shippingCity: 'Zamalek',
      shippingAddress: '12 Brazil St',
      locale: 'ar',
      paymentMethod: 'COD',
      couponCode: 'SPICORA10',
      items: [{ variantId: chosenVariant.id, quantity: 4 }],
    });
    expect(orderRes.status).toBe(201);
    const simOrder = orderRes.body.data.order;

    // 11-16: Admin confirms -> processes -> ships -> customer tracks -> delivered
    for (const nextStatus of ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']) {
      const upd = await request(app)
        .patch(`/api/admin/orders/${simOrder.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: nextStatus });
      expect(upd.status).toBe(200);
      expect(upd.body.data.status).toBe(nextStatus);
    }

    const track = await request(app).get(`/api/orders/track/${simOrder.orderNumber}`);
    expect(track.status).toBe(200);
    expect(track.body.data.status).toBe('DELIVERED');

    // 17-18: Verify inventory reduced by 4 and BI overview reflects order & AOV
    const afterDetail = await request(app).get(`/api/products/${slug}`);
    const afterVariant = afterDetail.body.data.variants.find((v: any) => v.id === chosenVariant.id);
    expect(afterVariant.stockQuantity).toBe(initialStock - 4);

    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.averageOrderValueEgp).toBeGreaterThan(0);
    expect(overview.body.data.monthlyRevenueEgp).toBeGreaterThan(0);
  });

  it('Security Hardening: rejects SVG/spoofed uploads, enforces granular RBAC, validates payment amount, and sets security headers', async () => {
    // 1. Security headers check
    const health = await request(app).get('/api/health');
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('DENY');

    // 2. Public order tracking without contact hides PII/items
    const unverifiedTrack = await request(app).get(`/api/orders/track/${createdOrderNumber}`);
    expect(unverifiedTrack.status).toBe(200);
    expect(unverifiedTrack.body.data.verifiedContact).toBe(false);
    expect(unverifiedTrack.body.data.items).toBeUndefined();

    // 3. Rejects SVG upload (Stored XSS prevention) & spoofed JPEG magic bytes
    const svgUpload = await request(app)
      .post('/api/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('<svg><script>alert(1)</script></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      });
    expect(svgUpload.status).toBe(400);

    const spoofedJpg = await request(app)
      .post('/api/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('NOT_A_REAL_JPEG_CONTENT_12345'), {
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
      });
    expect(spoofedJpg.status).toBe(400);
    expect(spoofedJpg.body.error.code).toBe('INVALID_IMAGE_CONTENT');

    // 4. ORDER_MANAGER cannot create coupons (403)
    const mgrLogin = await request(app).post('/api/auth/login').send({
      email: 'ordermgr@spicora.example',
      password: 'Password@123',
    });
    const couponDenied = await request(app)
      .post('/api/admin/coupons')
      .set('Authorization', `Bearer ${mgrLogin.body.data.accessToken}`)
      .send({ code: 'ROGUE50', type: 'PERCENTAGE', value: 50 });
    expect(couponDenied.status).toBe(403);

    // 5. Price tampering check: client-supplied fake prices/totals are ignored by backend
    const tamperedOrder = await request(app).post('/api/orders').send({
      customerName: 'Tamper Check',
      customerEmail: 'tamper@spicora.example',
      customerPhone: '+201088887777',
      shippingGovernorate: 'Cairo',
      shippingCity: 'Maadi',
      shippingAddress: '1 Road 10',
      paymentMethod: 'COD',
      totalEgp: 1,
      subtotalEgp: 1,
      items: [{ variantId: sampleVariantId, quantity: 1, unitPriceEgp: 1 }],
    });
    expect(tamperedOrder.status).toBe(201);
    expect(Number(tamperedOrder.body.data.order.totalEgp)).toBeGreaterThan(20);

    // 6. passwordHash is NEVER exposed in auth or admin customer responses
    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${adminToken}`);
    expect(JSON.stringify(meRes.body)).not.toContain('passwordHash');
    const custList = await request(app).get('/api/admin/customers').set('Authorization', `Bearer ${adminToken}`);
    expect(JSON.stringify(custList.body)).not.toContain('passwordHash');
  });
});
