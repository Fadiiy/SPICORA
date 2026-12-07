# SPICORA — Brand Identity & Packaging Guidelines

> **Notice**: `SPICORA` is a configurable temporary brand name. No trademark or legal registration is claimed. All manufacturing license numbers, batch codes, and expiration dates on packaging concepts are marked as placeholders to be supplied by the manufacturer.

---

## 1. Brand Positioning
- **Brand Name**: SPICORA (configurable)
- **English Tagline**: *The Art of Pure Flavors.*
- **Arabic Tagline**: *فن النكهة الأصيلة.*
- **Personality**: Premium, Natural, Authentic, Elegant, Trustworthy, Sophisticated, Modern, Professional.
- **Design Direction**: **Premium Luxury + Organic Natural** — inspired by botanical apothecaries and heritage spice houses.

---

## 2. Color System

| Token | Name | Hex | Usage |
|---|---|---|---|
| `--color-forest` | Deep Forest Green | `#183B2B` | Primary brand color, primary CTAs, headers, packaging base |
| `--color-forest-dark` | Dark Forest Green | `#10291F` | Dark backgrounds, footer, hover states, dark mode surfaces |
| `--color-cream` | Warm Cream | `#F8F5EE` | Primary page background, light cards, negative space |
| `--color-beige` | Warm Beige | `#E9DDC8` | Secondary surfaces, borders, category cards, subtle dividers |
| `--color-saffron` | Saffron Gold | `#C99A36` | Luxury accents, badges, ratings, botanical highlights |
| `--color-earth` | Earth Brown | `#79563C` | Secondary warm accents, earthy labels, metadata |

---

## 3. Typography System

- **English Headings (Display / Editorial)**: `Playfair Display`, `Cormorant Garamond`, serif
- **English Body & UI**: `Inter`, sans-serif
- **Arabic Headings & Body**: `IBM Plex Sans Arabic`, `Cairo`, sans-serif
- **Numeric Formatting**: Tabular numerals for prices (EGP), weights, SKUs, and order totals.

---

## 4. Logo System (`brand/logos/`)

1. `spicora-primary-horizontal.svg` — Primary horizontal lockup (Botanical emblem + `SPICORA` wordmark + tagline) on light backgrounds.
2. `spicora-secondary-stacked.svg` — Vertical stacked lockup for packaging fronts, hero badges, and square placements.
3. `spicora-icon-only.svg` — Standalone botanical spice-leaf & seed emblem.
4. `spicora-light.svg` — Cream & Saffron Gold version for Deep/Dark Forest Green surfaces.
5. `spicora-dark.svg` — Deep Forest Green version for light/kraft surfaces.
6. `spicora-monochrome.svg` — Single-color black/ink version for thermal labels, embossing, and stamps.
7. `spicora-favicon.svg` — High-contrast 32×32 icon optimized for browser tabs and small viewports.

### Logo Usage Rules
- Maintain clear space equal to the height of the botanical emblem on all sides.
- Minimum digital width: `120px` for horizontal lockup; `24px` for icon-only.
- Never stretch, skew, or add drop shadows to the wordmark.

---

## 5. Packaging System (`brand/packaging/`)

Five standardized retail & culinary weight formats with category-coded accent bands:
- **50g** (`packaging-50g-jar.svg`) — Apothecary glass jar label for delicate/high-value spices (Saffron, Cardamom, Cloves).
- **100g** (`packaging-100g-pouch.svg`) — Stand-up resealable pouch for everyday Ground Spices (Turmeric, Paprika, Cumin).
- **250g** (`packaging-250g-pouch.svg`) — Family-size resealable pouch for Whole Spices & Dried Herbs.
- **500g** (`packaging-500g-tin.svg`) — Culinary tin/pouch for Signature Spice Blends (Seven Spices, Shawarma, Curry).
- **1kg** (`packaging-1kg-bulk.svg`) — Professional Chef / HoReCa bulk kraft-and-forest pack.

### Mandatory Label Elements (Non-Fabricated)
Every packaging concept includes:
- SPICORA logo & category badge
- Bilingual Product Name (AR + EN) & Net Weight
- Ingredients list
- Storage instructions (*Store in a cool, dry place away from direct sunlight*)
- Barcode placeholder (`[BARCODE_EAN13_PLACEHOLDER]`)
- QR code placeholder linking to `/products/:slug`
- Manufacturer / Batch / Production & Expiration Date placeholders (`[MFD_PLACEHOLDER]`, `[EXP_PLACEHOLDER]`, `[BATCH_PLACEHOLDER]`, `[MANUFACTURER_LICENSE_PLACEHOLDER]`)
