# Tanglo web (React demo)

Client demo of the Tanglo e-commerce storefront and central admin panel, built from the KadaVerse project report. This is the starting point for the production build.

## Run it

```bash
cd web
npm install
npm run dev        # http://localhost:5173  (storefront)  ·  /admin (admin panel)
```

Admin sign-in: pick any role, then use the demo 2FA code `123456`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run build:demo` | Single self-contained HTML file for hosted previews (in-memory routing) |
| `npm run typecheck` | TypeScript only |

## Stack

React 18 · TypeScript (strict) · Vite 5 · Tailwind CSS 3 · React Router 6 · Zustand 5 · lucide-react icons. All versions pinned in `package.json`.

## Structure

```
src/
  data/catalog.ts        Countries, categories, products, coupons, reviews, policies
  lib/                   Types, formatting, EN/AR dictionary (i18n.ts), event bus
  store/shop.ts          Storefront state: language, country, cart, wishlist, checkout, orders, stock
  storefront/            Layout (header, footer, tab bar) and pages
  admin/data.ts          Roles, permissions, sample orders/customers/tickets/etc.
  admin/store.ts         Admin state and actions (orders, catalogue, stock, coupons, permissions…)
  admin/components/kit   Tables, modals, KPI cards, charts
  admin/pages/           Dashboard, Orders, Returns, Catalog (products + inventory), Suppliers, People,
                         Reviews, Finance, Reports, Growth (marketing + content), Settings
public/images/           Product photos (Pexels, free to use)
```

## Demo behaviour worth knowing

- Storefront and admin share one session: an order placed in the store appears in Admin → Orders; price, stock and country rules changed in the admin apply to the store.
- Also live between the two: return requests (My orders → Admin → Returns), contact-form messages (→ Support tickets), new reviews (→ Reviews moderation queue), coupons (create/pause in Marketing → accepted or rejected at checkout, redemptions counted), homepage banners (Content → storefront hero), country price lists (Products → Pricing) and switching a country on/off (Countries & tax).
- Admin modules mapped to the report: dashboard, orders (courier booking + label, failed delivery, manual orders, invoices), returns & exchanges, products (variants, barcode, dimensions, tax category, country prices, scheduling, SEO, archive, CSV import), inventory (receipts, transfers, adjustments, damaged/quarantine, stock counts, low-stock thresholds), suppliers & purchase orders, customers & segments, support tickets, reviews, finance, reports, marketing, content, countries/tax/delivery zones, roles, staff, sign-in security, sessions, audit trail and integrations.
- Marketplace and direct orders (Orders → Marketplace / manual order): Amazon, Noon, Trendyol, Carrefour, Temu, Talabat, Snoonu, Rafeeq, plus WhatsApp and phone. Pick the warehouse; stock is deducted on create and returned on cancel, and every movement shows in Inventory. Seller-portal CSV import (`order_id, sku, qty, unit_price_aed, buyer_name`) groups rows by order ID and rejects unknown SKUs, short stock and order IDs already entered. Commission rates in `admin/data.ts` (`CHANNELS`) are sample values.
- SKUs are short: two-letter category code + number (`KT-101`). `nextSku()` in `data/catalog.ts` suggests the next free one.
- Reports and exports: `admin/reports.ts` defines every report once (orders, SKU lines, daily sales, channels, marketplace payouts, products, stock on hand, stock movements, VAT/GST, customers, vouchers). `lib/export.ts` writes CSV (UTF-8 with BOM for Arabic in Excel) and real multi-sheet `.xlsx` files with no dependency. Reports → Export centre has the full pack, scheduled emails and export history. In the hosted preview, downloads go through the viewer's save prompt (the `downloads` capability); locally and in production they are normal browser downloads.
- Arabic switches the whole storefront to right-to-left. The admin is English only.
- Data is in memory and resets on reload (Admin → user menu → Reset demo data).

## Moving to production (next phase)

- Replace `data/` and the Zustand stores with API calls to the Laravel backend (report section 12).
- Storefront to Next.js for SEO and server rendering; admin can stay a Vite SPA.
- Real auth with 2FA, Stripe Payment Element and webhooks, courier APIs, email provider.
- Persist cart and language, add tests (Vitest + Playwright), error monitoring and CI.
