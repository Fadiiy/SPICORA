# SPICORA Deployment & Operations Guide

## 1. Production Architecture
- **Frontend (`apps/web`)**: Static Vite build (`dist/`) served via Vercel, Netlify, Cloudflare Pages, or Nginx.
- **Backend (`apps/api`)**: Node.js 20+ Express server (`dist/server.js`) on Render, Railway, Fly.io, or VPS behind HTTPS reverse proxy.
- **Database**: Managed PostgreSQL 15+ (Neon, Supabase, RDS, or self-hosted).
- **Object Storage**: Cloudinary (configure `CLOUDINARY_*` env vars).

## 2. Database Migrations
1. Set `USE_PGLITE=false` and `DATABASE_URL="postgresql://user:pass@host:5432/spicora?schema=public"`.
2. Generate Prisma Client: `npm run db:generate`
3. Deploy migrations: `npm run db:migrate`
4. Seed initial roles, shipping zones, and demo catalog (optional for production): `npm run db:seed`

## 3. Required Production Environment Variables
See `.env.example`. Ensure strong random secrets (>= 32 chars) for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `COOKIE_SECRET`.
Set `CORS_ORIGIN` to your exact production frontend domain.

## 4. Backup Strategy
- Enable automated daily PostgreSQL snapshots (`pg_dump` or managed provider point-in-time recovery).
- Retain at least 7 daily and 4 weekly encrypted backups.
- Test restoration quarterly on a staging database.
