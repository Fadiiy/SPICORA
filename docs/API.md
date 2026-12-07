# SPICORA REST API Documentation

Base URL: `http://localhost:5000/api`

All responses follow a consistent envelope:
```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 12, "total": 35, "totalPages": 3 }
}
```

## Authentication (`/api/auth`)
- `POST /auth/register` — Register customer account
- `POST /auth/login` — Sign in (sets HttpOnly cookie + returns JWT `accessToken`)
- `POST /auth/logout` — Clear session cookies
- `GET /auth/me` — Current authenticated user + permissions
- `POST /auth/forgot-password` — Generate password reset token
- `POST /auth/reset-password` — Complete password reset

## Catalog (`/api/products`, `/api/categories`)
- `GET /products` — Query params: `page`, `limit`, `search`, `category`, `weight`, `minPrice`, `maxPrice`, `inStock`, `featured`, `bestSeller`, `discounted`, `sort` (`newest`, `price_asc`, `price_desc`, `popular`, `best_sellers`)
- `GET /products/suggestions?q=...` — Live search autocomplete
- `GET /products/:slug` — Product details, variants, approved reviews, related products
- `GET /categories` & `GET /categories/:slug`

## Cart & Wishlist (`/api/cart`, `/api/wishlist`)
Supports authenticated users and guests (`x-guest-token` header).
- `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:variantId`, `DELETE /cart/items/:variantId`
- `POST /cart/apply-coupon`, `POST /cart/sync`
- `GET /wishlist`, `POST /wishlist/items`, `DELETE /wishlist/items/:productId`

## Orders & Payments (`/api/orders`, `/api/payments`)
- `POST /orders` — Server-side stock & price validation, atomic inventory deduction, COD or Paymob init
- `GET /orders` — Customer order history (authenticated)
- `GET /orders/:orderNumber` — Customer order detail
- `GET /orders/track/:orderNumber` — Public order tracking
- `POST /payments/paymob/init` — Initialize Paymob iframe session
- `POST /payments/paymob/webhook` — HMAC-SHA512 verified payment webhook

## Admin (`/api/admin/*`)
Requires `requireAuth` + staff role (`SUPER_ADMIN`, `ADMIN`, `PRODUCT_MANAGER`, `ORDER_MANAGER`).
- `GET /admin/overview` — KPIs, sales series, low-stock alerts, recent orders
- `GET/POST/PATCH/DELETE /admin/products`
- `POST /admin/upload` — Multer image upload (5MB max)
- `GET/POST/DELETE /admin/categories`
- `GET/PATCH /admin/inventory`
- `GET/PATCH /admin/orders`, `GET /admin/orders/export/csv`
- `GET /admin/customers`, `GET/PATCH/DELETE /admin/reviews`, `GET/POST/DELETE /admin/coupons`
- `GET/PUT /admin/cms/banners/:id`, `GET/PUT /admin/cms/pages/:id`
- `GET/PATCH /admin/shipping/:id`, `GET/PUT /admin/settings`, `GET/POST/PATCH /admin/users`
