# SPICORA — Commercial Launch & Operations Guide

> **Notice**: No domains, emails, merchant accounts, or legal certifications are claimed as registered. Items requiring business input, external credentials, or professional review are explicitly flagged below.

---

## 1. Technical Infrastructure & Deployment
- **Frontend (`apps/web`)**: Deploy to **Vercel** (config: `apps/web/vercel.json` with SPA rewrite) or **Netlify**. Set `VITE_API_URL` / proxy `/api` to the backend URL.
- **Backend (`apps/api`) & Managed PostgreSQL**: Deploy using `render.yaml` (Render Blueprint) or Railway with `USE_PGLITE=false`, `NODE_ENV=production`, `npx prisma migrate deploy`, and health check `/api/health`.
- **Environments**: Use `.env.example` (local), `.env.staging.example` (staging), and `.env.production.example` (production). Never commit `.env` files.

## 2. Domain & Brand Email Configuration (Unregistered Suggestions)
- **Suggested Domains** *(check availability before purchase)*: `spicora.com`, `spicora.eg`, `spicora.store`.
- **DNS & SSL**: Point `@` / `www` CNAME or A records to Vercel/Netlify; enable automatic Let's Encrypt SSL; enforce HTTPS and canonical redirect (`www` → apex or vice versa).
- **Suggested Role Emails**: `info@`, `support@`, `orders@`, `sales@` via Google Workspace or Zoho Mail with SPF, DKIM, and DMARC TXT records.

## 3. Payment Gateway Setup (Paymob Egypt)
1. Register an Egyptian merchant account with **Paymob** (requires commercial register / tax card).
2. Test in **Sandbox** (`PAYMOB_SANDBOX=true`) with test cards before switching to live (`PAYMOB_SANDBOX=false`).
3. Configure Paymob Processed Callback / Webhook URL to: `https://<api-domain>/api/payments/paymob/webhook`.
4. Set `PAYMOB_API_KEY`, `PAYMOB_INTEGRATION_ID`, `PAYMOB_IFRAME_ID`, and `PAYMOB_HMAC_SECRET` in backend environment variables only.

## 4. Shipping & Fulfillment Workflow
- **7-Stage Workflow**: `New Order (PENDING_CONFIRMATION)` → `Confirmed` → `Processing / Packaging` → `Shipped` → `Delivered` (with `Cancelled` stock restoration).
- **Optional Courier Integration**: Ready to extend `orders.ts` / `admin.ts` with Bosta or Aramex Egypt API adapters once merchant API keys are supplied.

## 5. Legal & Regulatory Readiness (Requires Professional Review)
- **Egyptian Consumer Protection Law No. 181/2018**: Display clear return/refund terms (14-day window for unopened sealed goods), transparent pricing in EGP, and official seller contact details.
- **National Food Safety Authority (NFSA / هيئة سلامة الغذاء)**: Packaging labels (`brand/packaging/*.svg`) include placeholders for manufacturing license, batch/lot, MFD, and EXP dates. Do not print commercial labels until verified by the manufacturer and relevant authority.

## 6. Backup, Monitoring & Incident Recovery
- **Backups**: Daily automated PostgreSQL snapshots + 7 daily / 4 weekly retention.
- **Recovery Runbooks**:
  - *Backend Offline*: Check `/api/health`, restart Render/Railway service, inspect server logs.
  - *Database Unavailable*: Verify `DATABASE_URL` & connection pool; restore latest snapshot via `pg_restore`.
  - *Failed Deployment*: Roll back to previous Git commit/deploy in Vercel/Render.
  - *Webhook Failure*: Verify `PAYMOB_HMAC_SECRET` and inspect `PaymentTransaction` logs.

## 7. Social Media Launch Templates
- **Instagram / Facebook / TikTok**:
  - *Bio (AR)*: `سبيكورا | فن النكهة الأصيلة 🌿 توابل وأعشاب طبيعية مختارة ومغلفة بعناية في مصر.`
  - *Bio (EN)*: `SPICORA | The Art of Pure Flavors 🌿 Selected spices & herbs, crafted & packed in Egypt.`
  - *Launch Post*: Feature `packaging-100g-pouch.svg` & `hero-spices.svg` with `#SPICORA #فن_النكهة_الأصيلة`.

---

## 8. Launch Status Matrix

| Area | Status | Notes |
|---|---|---|
| React Storefront & Admin Dashboard | **Completed** | Bilingual AR (RTL default) / EN (LTR), responsive |
| Express API, Auth, RBAC & PostgreSQL Schema | **Completed** | Prisma migrations, rate limiting, audit logs |
| Cart, Wishlist, Coupons, COD & Order Tracking | **Completed** | Server-side pricing, stock deduction & restoration |
| SEO (Sitemap, Robots, OG, JSON-LD, hreflang) | **Completed** | Dynamic `/sitemap.xml` & BreadcrumbList |
| Privacy Analytics & Consent Banner | **Completed** | GA4 / Meta Pixel gated by consent |
| Official Business Contact & Legal Policies | **Requires Owner Input** | Replace placeholders in Admin → Settings & CMS |
| Product Catalog Approval & Real Photography | **Requires Owner Input** | Items marked `DEMO` until business approval |
| Paymob Live Merchant Credentials | **Requires External Credentials** | Pending `PAYMOB_*` production keys |
| Domain, Brand Email, Hosting & Cloudinary/SMTP | **Requires External Credentials** | Config templates ready in `render.yaml` & `vercel.json` |
| NFSA Food Labeling & Legal Policy Sign-Off | **Requires Professional Review** | Consult legal counsel & food safety authority |
