# ShopLedger

## Stack
- Node.js app using CommonJS; `package.json` declares `express` `^4.17.1` and `body-parser` `^1.19.0`.
- `server.js` parses JSON request bodies, serves `public/`, mounts routers at `/api`, and serves printable invoices.
- The browser UI is static HTML, JavaScript, and CSS under `public/`.
- `lib/store.js` synchronously reads and writes the JSON database at `data/db.json`.

## Module map
- `routes/customers.js` — reads customers and settlements; records customer settlements.
- `routes/orders.js` — lists, fetches, places, and cancels orders.
- `routes/products.js` — returns product catalog data and active coupons.
- `routes/reports.js` — serves dashboard, GST reconciliation, pricing preview, and admin export routes.
- `lib/coupons.js` — normalizes, validates, calculates, and lists coupons from `config.js`.
- `lib/dates.js` — formats today, normalizes date keys, and calculates fiscal years.
- `lib/inventory.js` — finds products, calculates sellable stock, checks and deducts stock, releases reservations, and summarizes inventory.
- `lib/invoice.js` — computes invoice figures and renders printable invoice HTML.
- `lib/ledger.js` — lists customers, charges or reverses Khata order debits, and records settlements.
- `lib/orders.js` — adds, gets, cancels, and lists orders; cancellation calls `inventory.release()` and reverses Khata debit when applicable.
- `lib/pricing.js` — calculates subtotal, coupon discount, tax, and order totals.
- `lib/reports.js` — calculates dashboard summaries and GST reconciliation.
- `lib/store.js` — reads and writes `data/db.json` and appends audit entries.
- `lib/tax.js` — resolves GST rates from item rates or HSN slabs and splits CGST/SGST.

## Commands
- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test`; no test files are currently present. The `npm test` script is a placeholder that exits with an error.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Cannot sell the last sellable unit in stock, and cancelling an order never restores stock.
- Allowed files: `lib/inventory.js`, and `lib/orders.js` (`cancel()` only).
