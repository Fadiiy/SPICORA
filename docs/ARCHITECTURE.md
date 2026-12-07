# SPICORA — System Architecture & Master Plan

> **Brand Status**: Configurable temporary brand name (`SPICORA`). No trademark or legal registration is claimed. All brand name, tagline, contact details, and demo catalog data are configurable via environment/database settings.

---

## 1. Project Architecture

SPICORA is built as a modular full-stack TypeScript monorepo separating the **Storefront & Admin SPA** (`apps/web`) from the **REST API & Business Logic Server** (`apps/api`), backed by **PostgreSQL** via **Prisma ORM**.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        Client Layer (apps/web)                          │
│  React 19 + TypeScript + Vite + Tailwind CSS + React Router + TanStack  │
│  Query + React Hook Form + Zod + Lucide Icons                           │
│  • Bilingual AR (RTL) / EN (LTR) with URL/state persistence             │
│  • Public Storefront, Customer Portal, Separate Admin Dashboard         │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS / REST JSON + HttpOnly Cookies
┌───────────────────────────────▼─────────────────────────────────────────┐
│                        API Layer (apps/api)                             │
│  Node.js + Express + TypeScript + Zod + Helmet + Rate Limiting          │
│  • Auth & RBAC Middleware (Super Admin, Admin, Product Mgr, Order Mgr)  │
│  • Server-side Cart, Pricing, Coupon & Stock Validation                 │
│  • Payment Gateway Adapter (COD + Paymob Egypt Integration)             │
│  • Storage Adapter (Cloudinary / Local Dev Uploads)                     │
│  • Audit Logging for Admin Mutations                                    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ Prisma ORM
┌───────────────────────────────▼─────────────────────────────────────────┐
│                     Data Layer (PostgreSQL)                             │
│  Normalized Relational Schema (27+ models) with transactions, indexes,  │
│  unique constraints, and referential integrity.                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Key Architectural Principles
1. **Zero Trust Frontend**: All prices, discounts, shipping fees, coupon rules, and inventory checks are recalculated and enforced on the backend inside database transactions.
2. **Configurable Brand & Content**: Brand name, taglines, colors, contact details, shipping zones, and homepage sections are stored in `WebsiteSetting`, `Banner`, `Page`, and `FAQ` tables.
3. **Bilingual First**: Separate translation tables (`ProductTranslation`, `CategoryTranslation`) and bilingual fields on CMS/settings models ensure clean AR (RTL) and EN (LTR) experiences.
4. **Payment Safety**: Online payment (Paymob Egypt) uses backend-initiated sessions, HMAC webhook verification, and idempotent transaction records. Missing credentials cleanly place the gateway in `PENDING_CONFIGURATION` / sandbox mode without faking live transactions.

---

## 2. Folder Structure

```text
/
├── brand/
│   ├── logos/                  # 7 SVG logo variations + favicon
│   └── packaging/              # SVG packaging concepts (50g, 100g, 250g, 500g, 1kg)
├── docs/
│   ├── ARCHITECTURE.md         # Master architecture & plans
│   ├── BRAND_GUIDELINES.md     # Colors, typography, logo & packaging rules
│   ├── API.md                  # REST API reference
│   └── DEPLOYMENT.md           # Production deployment & backup guide
├── apps/
│   ├── api/                    # Express + TypeScript + Prisma backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── db/
│   │   │   ├── middleware/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── utils/
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   └── tests/
│   └── web/                    # React + TypeScript + Vite + Tailwind frontend
│       ├── public/
│       └── src/
│           ├── config/
│           ├── i18n/
│           ├── lib/
│           ├── contexts/
│           ├── components/
│           └── pages/
├── .env.example
├── package.json
└── README.md
```

---

## 3. Database Design (PostgreSQL + Prisma)

### Entity Groups
- **Identity & RBAC**: `User`, `Role`, `Permission`, `RolePermission`, `CustomerProfile`, `Address`, `PasswordResetToken`
- **Catalog & Inventory**: `Category`, `CategoryTranslation`, `Product`, `ProductTranslation`, `ProductImage`, `ProductVariant`, `Inventory`, `InventoryMovement`
- **Shopping**: `Cart`, `CartItem`, `Wishlist`, `WishlistItem`
- **Orders & Payments**: `Order`, `OrderItem`, `Payment`, `PaymentTransaction`, `Coupon`, `CouponUsage`
- **Shipping**: `ShippingZone`, `ShippingRate`
- **Engagement & CMS**: `Review`, `Banner`, `Page`, `FAQ`, `NewsletterSubscriber`, `ContactMessage`, `Recipe`, `WebsiteSetting`, `AuditLog`

### Key Integrity Rules
- `ProductVariant` holds unique `sku`, `weightGrams` (50, 100, 250, 500, 1000), `priceEgp`, `compareAtPriceEgp`, and `referencePriceEgp` (for market research transparency).
- `Inventory` has a 1:1 relation with `ProductVariant` (`quantity`, `reservedQuantity`, `lowStockThreshold`).
- `Order` creation runs inside `prisma.$transaction`: validates variant stock, decrements available inventory, records `InventoryMovement`, computes subtotal/discount/shipping server-side, increments `CouponUsage` if applicable, and creates `Payment`.

---

## 4. Application Route Map

### Public Routes
- `/` — Home
- `/shop` — Shop (filters, sorting, pagination)
- `/products` — All Products
- `/categories` & `/categories/:slug` — Product Categories & Category View
- `/products/:slug` — Dynamic Product Details
- `/about` — About Us
- `/story` — Our Story
- `/manufacturing` — Manufacturing Process
- `/quality` — Quality Assurance
- `/ingredients` — Our Ingredients
- `/contact` — Contact Us
- `/faq` — FAQ
- `/cart` — Shopping Cart
- `/checkout` — Checkout
- `/search` — Search Results
- `/wishlist` — Wishlist
- `/track-order` — Order Tracking
- `/recipes` — Recipe Corner (modular extra)
- `/spice-finder` — Spice Finder (modular extra)
- `/build-blend` — Build Your Own Blend (modular extra)
- `/privacy-policy`, `/terms`, `/shipping-returns` — Legal & Policy Pages
- `*` — Custom 404 Page

### Customer Routes
- `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password`
- `/account` — My Account Overview
- `/account/profile` — My Profile
- `/account/addresses` — My Addresses
- `/account/orders` — My Orders
- `/account/orders/:orderNumber` — Order Details
- `/account/wishlist` — My Wishlist

### Administration Routes (Separate Layout & Auth Guard)
- `/admin/login` — Admin Login
- `/admin` — Dashboard Overview
- `/admin/products` — Products Management
- `/admin/categories` — Categories Management
- `/admin/inventory` — Inventory Management
- `/admin/orders` — Orders Management
- `/admin/customers` — Customers Management
- `/admin/reviews` — Reviews Management
- `/admin/coupons` — Coupons Management
- `/admin/homepage` — Homepage Management
- `/admin/content` — Content Management (Pages, FAQs, Recipes)
- `/admin/analytics` — Reports & Analytics
- `/admin/shipping` — Shipping Settings
- `/admin/payments` — Payment Settings
- `/admin/settings` — Website Settings
- `/admin/users` — User & Role Management

---

## 5. API Endpoint Plan

All endpoints return `{ success: boolean, data?: ..., error?: { code, message, details? }, meta?: { page, limit, total, totalPages } }`.

- `GET /api/health` — Health & DB status
- `POST /api/auth/register`, `login`, `logout`, `refresh`, `forgot-password`, `reset-password`, `GET /api/auth/me`
- `GET/PATCH /api/users/profile`, `GET/POST/PATCH/DELETE /api/users/addresses`
- `GET /api/products`, `GET /api/products/suggestions`, `GET /api/products/:slug`
- `GET /api/categories`, `GET /api/categories/:slug`
- `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `POST /api/cart/sync`, `POST /api/cart/apply-coupon`
- `GET /api/wishlist`, `POST /api/wishlist/items`, `DELETE /api/wishlist/items/:productId`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:orderNumber`, `GET /api/orders/track/:orderNumber`
- `POST /api/payments/paymob/init`, `POST /api/payments/paymob/webhook`, `GET /api/payments/status/:orderNumber`
- `POST /api/coupons/validate`
- `GET /api/reviews/product/:productId`, `POST /api/reviews`
- `GET /api/shipping/zones`, `POST /api/shipping/calculate`
- `GET /api/settings/public`, `GET /api/pages/:slug`, `GET /api/faqs`, `GET /api/banners`, `GET /api/recipes`, `POST /api/newsletter`, `POST /api/contact`
- `GET/POST/PATCH/DELETE /api/admin/*` (protected by `requireAuth` + `requireRole` + `auditLog`)

---

## 6. Development Phases

1. **Phase 1**: Discovery, Architecture, Monorepo Setup & Prisma Schema
2. **Phase 2**: Brand Identity, SVG Logo System, Packaging Concepts & Brand Guidelines
3. **Phase 3**: Reusable Design System, Tokens, Typography & UI Primitives
4. **Phase 4**: Backend API, Auth/RBAC, Cart/Order Transactions & Paymob Integration
5. **Phase 5**: Egyptian Spice Market Research & Verified Demo Catalog Seed (35+ products)
6. **Phase 6**: Bilingual Storefront (AR RTL / EN LTR), Checkout & Customer Portal
7. **Phase 7**: Admin Dashboard (Analytics, Catalog, Inventory, Orders, CMS, Settings, RBAC)
8. **Phase 8**: Automated Testing, SEO (Sitemap, Robots, JSON-LD), & Deployment Docs

---

## 7. Required External Services

| Service | Purpose | Local / Fallback Behavior |
|---|---|---|
| **PostgreSQL 15+** | Primary relational database | Uses `@electric-sql/pglite` in-process Postgres if `DATABASE_URL` is not set to an external Postgres server |
| **Paymob Egypt** | Online card / mobile wallet payments | Integration-ready adapter; operates in clearly labeled Sandbox/Pending Configuration mode until API keys & HMAC secret are provided |
| **Cloudinary** (or S3) | Product & category image CDN | Local `/uploads` storage with file-type & size validation when Cloudinary credentials are absent |
| **SMTP Provider** (Resend / SendGrid / Nodemailer) | Password reset & order emails | Logs reset links/notifications safely in development server logs when SMTP is unconfigured |
