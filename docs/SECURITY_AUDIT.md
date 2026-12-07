# SPICORA — Cybersecurity Audit & Penetration Test Report

## A. Executive Summary
An authorized application security assessment and remediation cycle was performed on the SPICORA e-commerce platform (`apps/web` React SPA, `apps/api` Node.js/Express REST API, Prisma/PostgreSQL data layer, and deployment configurations). Seven confirmed security findings (4 High, 3 Medium) were identified, remediated directly in source code, and verified through automated security regression tests.

## B. Scope
- **Frontend**: `apps/web` (React, token/cookie handling, XSS boundaries, API client)
- **Backend**: `apps/api` (`/api/auth`, `/api/users`, `/api/products`, `/api/cart`, `/api/orders`, `/api/payments`, `/api/admin`, file uploads, security headers)
- **Data Layer**: `apps/api/prisma/schema.prisma`, transactions, and constraints
- **Dependencies**: `package.json` / `package-lock.json` via `npm audit`

## C. Methodology
Manual source-code review mapped to OWASP Top 10, dependency auditing (`npm audit`), API authorization & business-logic testing (Supertest + Vitest), file-upload content spoofing tests, and HMAC payment webhook verification tests.

## D. Vulnerability Register

| ID | Vulnerability | Component | Severity | Root Cause | Remediation | Verification |
|---|---|---|---|---|---|---|
| **VULN-01** | Missing Amount & Currency Validation in Payment Webhook | `apps/api/src/routes/payments.ts` | **High** | Webhook verified HMAC & txRef but did not compare `amount_cents`/`currency` against `order.totalEgp` (`EGP`). | Added strict `EGP` currency check and exact `totalEgp` amount matching (`<= 0.01`) before setting `PAID`. | **Fixed & Verified** |
| **VULN-02** | Timing-Safe HMAC Comparison Length Exception | `apps/api/src/services/paymobService.ts` | **High** | `crypto.timingSafeEqual` threw `RangeError` (HTTP 500) on mismatched HMAC lengths. | Added buffer byte-length check before `timingSafeEqual`, cleanly returning `false` (`401`). | **Fixed & Verified** |
| **VULN-03** | Overly Permissive RBAC on Admin Sub-Routes | `apps/api/src/routes/admin.ts` | **High** | Reviews, Coupons, CMS, Shipping, and CSV Export inherited staff-wide middleware without role scoping. | Added explicit `requireRole(...)` guards on all mutation & export routes. | **Fixed & Verified** |
| **VULN-04** | Stored XSS Risk via SVG Uploads & Missing Magic-Byte Check | `apps/api/src/services/storageService.ts`, `admin.ts` | **High** | `image/svg+xml` was allowed and only client `Content-Type` header was checked. | Removed SVG from allowed uploads; implemented disk magic-byte verification (JPEG/PNG/WebP) + `X-Content-Type-Options: nosniff`. | **Fixed & Verified** |
| **VULN-05** | Order Tracking PII Exposure Without Contact Verification | `apps/api/src/routes/orders.ts` | **Medium** | Omitting `?contact=` bypassed email/phone check on `/api/orders/track/:orderNumber`. | Unverified requests now return minimal status only; items/totals/city require matching email/phone. | **Fixed & Verified** |
| **VULN-06** | JWT in `localStorage` & Unprotected Production Default Secrets | `apps/web/src/lib/api.ts`, `apps/api/src/config/env.ts` | **Medium** | Access token persisted in `localStorage` and default dev secrets were not rejected in `production`. | Moved access token to memory-only (relying on `HttpOnly` `SameSite=Lax` cookie); added production startup fail-fast on default secrets. | **Fixed & Verified** |
| **VULN-07** | Vulnerable `multer` 1.x & Transitive Dependencies | `apps/api/package.json` | **Medium** | `multer@1.4.5-lts.2` had known advisories; transitive Prisma dev dependencies had advisories. | Upgraded `multer` to `^2.0.2`, ran non-breaking `npm audit fix`, and hardened Helmet headers (`frameguard`, `referrerPolicy`, `hsts`). | **Fixed & Verified** |

## E. Fixed Vulnerabilities
All 7 confirmed vulnerabilities (**VULN-01** through **VULN-07**) were fixed in source code, plus security audit logging was added for `LOGIN_FAILED` and `ADMIN_LOGIN` events in `apps/api/src/routes/auth.ts`.

## F. Remaining Risks & External Dependencies
1. **Zod v3 → v4 Major Upgrade**: `npm audit` reports a memory-exhaustion advisory on `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`); upgrading to Zod v4 is a breaking major change and should be scheduled as a dedicated dependency migration with full schema regression testing. Meanwhile, Express JSON body limit (`2mb`) and Zod `.max()` bounds mitigate oversized payload abuse.
2. **External Production Controls**: Managed PostgreSQL TLS/least-privilege DB user, HTTPS termination, Paymob live HMAC secret rotation, and WAF/CDN DDoS protection must be enabled at hosting deployment time.
3. **CSRF Token for Cross-Site Deployments**: If frontend and API are hosted on different top-level domains in production, configure `SameSite=None; Secure` with an explicit double-submit CSRF token header.

## G. Security Test Results
Executed via `npm run test` (Vitest + Supertest):
- Authentication & protected route enforcement (`401`)
- Customer order isolation (`404`) & duplicate order idempotency (`409`)
- Granular RBAC (`CUSTOMER` `403`, `ORDER_MANAGER` `403` on settings & coupons)
- Paymob HMAC verification (valid, invalid length, duplicate webhook, amount/currency matching)
- File upload hardening (SVG rejected `400`, spoofed JPEG magic bytes rejected `400`)
- Public order tracking PII redaction without contact verification
- HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`)

## H. Final Security Status
**Medium/Low Issues Remaining** (solely due to the deferred breaking major upgrade to `zod@4` and external production infrastructure controls pending deployment). *No Known Critical or High-Risk Issues in Tested Scope.*
