# SPICORA — The Art of Pure Flavors (فن النكهة الأصيلة)

A full-stack, bilingual (**Arabic RTL / English LTR**) e-commerce platform and administration dashboard for a spices and herbs manufacturing and packaging brand targeting the Egyptian market (**EGP**).

> **Important Notice**: `SPICORA` is a configurable temporary brand name. No trademark registration, food safety certification, or official selling prices are claimed. Initial catalog items are marked `DEMO` and based on Egyptian retail market research.

---

## Prerequisites
- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`
- **PostgreSQL 15+** (optional for local dev — the project includes zero-dependency in-process PostgreSQL via `@electric-sql/pglite` when `USE_PGLITE=true`).

## Installation
```bash
npm install
```

## Configuration
Copy `.env.example` to `.env` and adjust values as needed:
```bash
cp .env.example .env
```

## Database Setup & Seed Data
```bash
npm run db:generate
npm run db:seed
```
For external PostgreSQL, set `USE_PGLITE=false` and `DATABASE_URL` in `.env`, then run `npm run db:migrate`.

### Demo Accounts (Seeded)
- **Super Admin**: `admin@spicora.example` / `Admin@123456`
- **Customer**: `customer@spicora.example` / `Customer@123456`

## Running Locally
Start both API (`http://localhost:5000`) and Web (`http://localhost:5173`):
```bash
npm run dev
```
Or individually:
```bash
npm run dev:api
npm run dev:web
```

## Testing
```bash
npm test
```

## Building for Production
```bash
npm run build
```

## Documentation
- [Architecture & Database Design](docs/ARCHITECTURE.md)
- [Brand Identity & Packaging Guidelines](docs/BRAND_GUIDELINES.md)
- [REST API Reference](docs/API.md)
- [Deployment & Backup Guide](docs/DEPLOYMENT.md)
- [Commercial Launch Guide](docs/LAUNCH_GUIDE.md)
- [Security Audit Report](docs/SECURITY_AUDIT.md)

---

## Ownership & Developer Credits
- **Copyright**: © 2026 SPICORA. All Rights Reserved.
- **Designed & Developed by**: **ENG: Fadi Samir** (م. فادي سمير)
- **Contact / WhatsApp**: [+20 01285233725](https://wa.me/201285233725) (`01285233725`)
