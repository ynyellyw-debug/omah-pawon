# Omah Pawon (100% Vercel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Omah Pawon**, a fast, animation-rich Nusantara food ordering web app (table-first, no customer login) with a PIN-protected `/admin` panel for manual payment ACC and kitchen tracking, deployed 100% on Vercel.

**Architecture:** Single Vite + Svelte 5 + Tailwind CSS v4 frontend serving `/` (table entry, menu dashboard, detail modal, cart, checkout, order tracker) and `/admin` (PIN login, live order queue via 3-second polling), backed by Vercel Serverless Functions (`api/*.ts`) and `@libsql/client` (local SQLite file `file:./data/omah_pawon.db` in dev, Turso Cloud `libsql://...` on Vercel). A lightweight Vite dev-server middleware mounts the exact `api/` handlers locally so local development requires zero Vercel CLI or external database setup.

**Tech Stack:** Svelte 5, Vite, Tailwind CSS v4, TypeScript, Vercel Serverless Functions (`@vercel/node`), `@libsql/client`, Node built-in `crypto` + `node:test` (`tsx`).

**Spec:** [docs/superpowers/specs/2026-12-30-omah-pawon-design.md](../specs/2026-12-30-omah-pawon-design.md)

## Global Constraints
- Brand name: **Omah Pawon** (navbar monogram `OP`), tagline `"Cita Rasa Nusantara di Ujung Jari Anda"`, 100% Bahasa Indonesia UI copy.
- Design tokens verbatim from Figma: Primary `#5C3D2E` / dark `#3E271D`, CTA `#C0392B` / hover `#A93226` / soft `#FDEDEC`, Secondary `#D4A017` / light `#F9E79F` / soft `#FEF5D4`, Background `#FDF6E3`, Card `#FFFDF7`, Ink `#2C1810`, Success `#27AE60` / soft `#D4EFDF`.
- Typography: `Playfair Display` (H1 40px Bold, H2 28px Bold) + `Poppins` (18px SemiBold, 14px Regular, 12px Medium).
- Layout rules: 4px/8px spacing scale, Navbar height `76px`, Menu Grid 4 cols desktop (gap `24px`), Menu Card padding `16px` / gap `8px` / radius `18px`, Button padding `12px 24px`.
- Money: integer Rupiah everywhere; server recomputes all prices, taxes (`10%` of subtotal), service fees (`0` dine_in/pickup, `10000` delivery), and promo (`MERDEKA17` = `17%` of subtotal rounded with `Math.round`).
- Zero customer login; `/admin` protected by `ADMIN_PIN` env (default dev `123456` with startup warning), constant-time comparison via SHA-256 + `crypto.timingSafeEqual`, session token hashed (SHA-256) in `admin_sessions` with `HttpOnly; SameSite=Lax` cookie (`Secure` in production).
- Respect `prefers-reduced-motion` across animations; polling pauses when `document.hidden` is true or order reaches `completed`/`rejected`.
- `git` is not installed in PATH in this workspace; verify via tests, typecheck, and build instead of `git commit`.

## Review Focus
1. **Empty cart / unknown slug / qty <= 0 or qty > 99** in `POST /api/quote` and `POST /api/orders` → must reject with `400` instead of crashing or creating a Rp 0 / negative-total order.
2. **Duplicate or unknown add-on slugs, or whitespace/lowercase promo codes** (e.g. `" merdeka17 "`) → normalize promo case/trim, deduplicate add-ons, reject unknown add-on slugs with `400`.
3. **Invalid `service_type` / `table_number` / missing `customer_wa` on `delivery`** → enforce `table_number` integer `1..99` for `dine_in`, require non-empty `customer_wa` and `location_note` for `delivery`.
4. **Illegal admin status transition** (e.g. `advance` on `awaiting_acc`, `accept` on `cooking`, `reject` on `received`, or `advance` on `completed`) → must return `409 Conflict` and leave DB row untouched.
5. **Admin session security**: unauthenticated calls to `/api/admin/orders` or `/api/admin/orders/:code/action` must return `401`; expired session tokens must be rejected and cleaned up; wrong PIN must return `401` without leaking expected PIN.

---

### Task 1: Project Scaffold & Shared Domain Logic (`api/_lib/domain.ts`)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vercel.json`, `.env.example`, `.gitignore`, `index.html`, `src/app.css`
- Create: `api/_lib/domain.ts`
- Test: `tests/domain.test.ts`

**Interfaces:**
- Produces:
  - Types: `Category`, `ServiceType`, `PaymentMethod`, `OrderStatus`, `AdminAction`, `MenuItem`, `Addon`, `QuoteLineInput`, `QuoteResult`, `OrderValidationInput`, `NormalizedOrderInput`
  - Constants: `SEED_MENU_ITEMS: MenuItem[]` (20 items: 3 sarapan, 6 makan_siang, 5 makan_malam, 6 minuman), `SEED_ADDONS: Addon[]` (3 items), `TAX_RATE = 0.1`, `DELIVERY_FEE = 10000`, `PROMO_CODES` (`MERDEKA17` → `0.17`), `SPICE_OPTIONS`, `TEMP_OPTIONS`, `STATUS_LABELS`
  - Functions:
    - `computeQuote(items: QuoteLineInput[], serviceType: ServiceType, promoCode: string | null | undefined, menuBySlug: Map<string, MenuItem>, addonBySlug: Map<string, Addon>): QuoteResult` (throws `DomainError(status, message)` on invalid items/qty/unknown slug/empty cart)
    - `validateOrderInput(input: OrderValidationInput): NormalizedOrderInput` (throws `DomainError(400, message)` on missing name, bad table number, missing WA/address for delivery, invalid payment method)
    - `nextOrderStatus(current: OrderStatus, action: AdminAction): OrderStatus` (throws `DomainError(409, message)` on illegal transition)
    - `formatOrderCode(seq: number, year: number): string` (`OP-2026-0001`)
    - `generatePaymentRef(orderCode: string): string`

- [ ] **Step 1: Scaffold config & install dependencies**
  Create `package.json` (deps: `@libsql/client`; devDeps: `svelte`, `@sveltejs/vite-plugin-svelte`, `vite`, `tailwindcss`, `@tailwindcss/vite`, `typescript`, `@vercel/node`, `tsx`, `@types/node`), `tsconfig.json`, `vercel.json` (rewrite non-`/api/*` to `/index.html`), `.env.example`, `.gitignore` (`node_modules`, `dist`, `data/*.db*`, `.env`), `index.html` (Google Fonts `Playfair Display` + `Poppins`, title `Omah Pawon`), and `src/app.css` (Figma CSS variables, Tailwind v4 `@import "tailwindcss"`, `@media print` receipt rules, `prefers-reduced-motion`). Run `npm install`.

- [ ] **Step 2: Write failing domain tests in `tests/domain.test.ts`**
  Cover:
  - Figma exact example: `Rendang (32000) + Nasi Putih (5000)` + `Es Pisang Ijo (16000)`, `dine_in`, `MERDEKA17` → `subtotal: 53000, tax_amount: 5300, service_fee: 0, discount_amount: 9010, total_amount: 49290, promo_valid: true`.
  - Promo normalization (`"  merdeka17  "` works) & invalid promo (`promo_valid: false`, `discount_amount: 0`, error message mentioning `MERDEKA17`).
  - `delivery` adds `service_fee: 10000` (not taxed, not discounted).
  - Duplicate add-on slugs deduplicated; unknown menu slug or add-on slug throws `400`; empty cart / qty `0` / qty `100` throws `400`.
  - `validateOrderInput`: `dine_in` rejects table `0`, `100`, non-integer; `delivery` rejects empty `customer_wa` or empty `location_note`; `pickup` allows empty WA.
  - `nextOrderStatus`: `awaiting_acc` + `accept` → `received`; `awaiting_acc` + `reject` → `rejected`; `received` → `cooking` → `serving` → `completed` via `advance`; rejects `advance` from `awaiting_acc`, `accept` from `cooking`, `reject` from `received`, `advance` from `completed` with status `409`.
  - `SEED_MENU_ITEMS` has length `20` with counts `sarapan: 3, makan_siang: 6, makan_malam: 5, minuman: 6`, and `SEED_ADDONS` has length `3`.

- [ ] **Step 3: Run test to verify it fails**
  Run: `npm test` (`node --import tsx --test tests/*.test.ts`)
  Expected: FAIL (`api/_lib/domain.ts` not found).

- [ ] **Step 4: Implement `api/_lib/domain.ts`**
  Implement all types, exact 20 menu items (13 from Figma + 7 Nusantara additions), 3 add-ons, `DomainError`, `computeQuote`, `validateOrderInput`, `nextOrderStatus`, `formatOrderCode`, and `generatePaymentRef`.

- [ ] **Step 5: Run tests to verify pass**
  Run: `npm test`
  Expected: PASS (all domain tests green).

---

### Task 2: Database Layer (`@libsql/client`) & Auth Helpers

**Files:**
- Create: `api/_lib/db.ts`, `api/_lib/auth.ts`, `api/_lib/http.ts`
- Test: `tests/db-auth.test.ts`

**Interfaces:**
- Consumes: `SEED_MENU_ITEMS`, `SEED_ADDONS`, `MenuItem`, `Addon`, `OrderStatus`, `computeQuote`, `validateOrderInput`, `nextOrderStatus`, `formatOrderCode`, `generatePaymentRef` from `api/_lib/domain.ts`
- Produces:
  - `api/_lib/db.ts`: `getDb()`, `ensureSchema(db)`, `listMenu(category?, query?)`, `listAddons()`, `createOrder(input)`, `getOrderByCode(orderCode)`, `listAdminOrders(statusFilter?)`, `applyAdminOrderAction(orderCode, action, reason?)`, `getTodaySummary()`, `getMerchantConfig()`
  - `api/_lib/auth.ts`: `ADMIN_COOKIE_NAME = "op_admin_session"`, `verifyAdminPin(pin: string): boolean`, `createAdminSession()`, `getValidAdminSession(req)`, `deleteAdminSession(req)`, `buildSessionCookie(token, isProd)`, `buildClearSessionCookie(isProd)`
  - `api/_lib/http.ts`: `readJsonBody(req)`, `sendJson(res, status, data)`, `parseCookies(cookieHeader)`, `getMethod(req)`, `getQueryParam(req, key)`, `handleApiError(res, err)`

- [ ] **Step 1: Write failing tests in `tests/db-auth.test.ts`**
  Use isolated temp SQLite file `file:${tmpDir}/test.db` via `process.env.DATABASE_URL`. Cover:
  - `ensureSchema` is idempotent and seeds exactly 20 `menu_items` and 3 `addons`.
  - `listMenu` filters by category (`sarapan` → 3) and case-insensitive search (`rendang` → contains `Rendang Daging Sapi Minang`).
  - `createOrder` inserts order with status `awaiting_acc`, computes prices server-side, increments `order_code` (`OP-YYYY-0001`, `OP-YYYY-0002`), and `getOrderByCode` returns order + items.
  - `applyAdminOrderAction`: `accept` sets `status='received'` and `paid_confirmed_at`; `advance` advances through `completed`; illegal `advance` throws `DomainError(409)`; `reject` stores `reject_reason`.
  - `getTodaySummary` counts `total_orders`, `awaiting_acc_count`, and sums `confirmed_revenue` ONLY from `received|cooking|serving|completed` (excludes `awaiting_acc` and `rejected`).
  - `verifyAdminPin` uses constant-time comparison and rejects wrong PIN; expired session tokens are rejected.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test`
  Expected: FAIL (`api/_lib/db.ts` not found).

- [ ] **Step 3: Implement `api/_lib/db.ts`, `api/_lib/auth.ts`, `api/_lib/http.ts`**
  - `db.ts`: auto-creates `data/` folder when `DATABASE_URL` is a local `file:` URL (default `file:./data/omah_pawon.db`); uses singleton init promise so Vercel warm invocations skip repeated migrations; wraps `createOrder` and `applyAdminOrderAction` safely with SQLite `RETURNING` / transactional batch queries.
  - `auth.ts`: reads `ADMIN_PIN` (warns once to console if falling back to `"123456"`); compares SHA-256 hashes with `crypto.timingSafeEqual`; stores SHA-256 hash of 32-byte random hex token in `admin_sessions` with 12-hour TTL; cleans up expired tokens on lookup.
  - `http.ts`: works with both `@vercel/node` (`req.body`) and raw Node `IncomingMessage` (stream JSON parsing) so the exact same handlers run under Vite dev middleware and Vercel.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npm test`
  Expected: PASS.

---

### Task 3: Serverless API Endpoints & Vite Local Dev Middleware

**Files:**
- Create: `api/menu.ts`, `api/quote.ts`, `api/orders/index.ts`, `api/orders/[code].ts`
- Create: `api/admin/login.ts`, `api/admin/logout.ts`, `api/admin/me.ts`, `api/admin/orders/index.ts`, `api/admin/orders/[code]/action.ts`
- Create: `vite.config.ts` (includes local `/api/*` middleware routing to the exact `api/*.ts` handlers)
- Test: `tests/api.test.ts`

**Interfaces:**
- Consumes: `api/_lib/db.ts`, `api/_lib/auth.ts`, `api/_lib/http.ts`, `api/_lib/domain.ts`
- Produces HTTP contract:
  - `GET /api/menu?category=&q=` → `{ items, addons, counts, merchant }`
  - `POST /api/quote` → `{ subtotal, tax_amount, service_fee, discount_amount, total_amount, promo_code, promo_valid, promo_message, items }`
  - `POST /api/orders` → `201 { order, items }`
  - `GET /api/orders/:code` → `200 { order, items, merchant }` or `404`
  - `POST /api/admin/login` → `200 { ok: true }` + `Set-Cookie` or `401`
  - `POST /api/admin/logout` → `200 { ok: true }` + clears cookie
  - `GET /api/admin/me` → `200 { authenticated: true }` or `401`
  - `GET /api/admin/orders?status=` → `200 { orders, summary, counts }` or `401`
  - `POST /api/admin/orders/:code/action` → `200 { order, items }` or `401` / `404` / `409`

- [ ] **Step 1: Write failing API handler integration tests in `tests/api.test.ts`**
  Mock req/res objects against the real handlers using a temp SQLite file:
  - `GET /api/menu` returns 20 items, 3 addons, counts, and merchant instructions.
  - `POST /api/quote` returns Figma math (`49290`) and `400` on invalid payload.
  - `POST /api/orders` creates order (`201`) and `GET /api/orders/:code` retrieves it.
  - `GET /api/admin/orders` without cookie returns `401`; wrong PIN on login returns `401`; valid PIN sets cookie and allows `GET /api/admin/orders` and `POST /api/admin/orders/:code/action` (`accept` → `received`, second `accept` → `409`).

- [ ] **Step 2: Run tests to verify failure**
  Run: `npm test`
  Expected: FAIL (handlers missing).

- [ ] **Step 3: Implement all `api/` endpoints and `vite.config.ts`**
  Keep every handler thin (method guard → auth check if admin → call `_lib` → `sendJson`). `vite.config.ts` loads `.env` values cleanly and dispatches `/api/*` paths directly to the handler default exports (populating `req.query.code` for dynamic `[code]` routes).

- [ ] **Step 4: Run tests to verify pass**
  Run: `npm test`
  Expected: PASS.

---

### Task 4: Frontend Core, Design Tokens, Visuals & State

**Files:**
- Create: `src/main.ts`, `src/lib/types.ts`, `src/lib/format.ts`, `src/lib/api.ts`, `src/lib/cart.svelte.ts`, `src/lib/visuals.ts`
- Create: `src/components/Navbar.svelte`, `src/components/Toast.svelte`, `src/components/CategoryPills.svelte`, `src/components/MenuCard.svelte`, `src/components/DetailModal.svelte`, `src/components/OrderTracker.svelte`

**Interfaces:**
- Consumes: HTTP contract from Task 3
- Produces:
  - `src/lib/cart.svelte.ts`: Svelte 5 runes store (`tableSession`: `{ serviceType, tableNumber, customerName, customerWa, locationNote }`, `items`: cart lines with unique customization key, `promoCode`, `toast`, `addItem()`, `updateQty()`, `removeItem()`, `clearCart()`, `setService()`, `showToast()`, `totalQty`, persisted to `localStorage`).
  - `src/lib/visuals.ts`: `getDishVisual(slug: string, category: Category)` returning crisp bespoke Nusantara SVG artwork/palette gradients for each dish (overridable cleanly if `/images/<slug>.jpg` exists).
  - `src/lib/api.ts`: typed fetch functions matching every API endpoint.

- [ ] **Step 1: Create `src/main.ts`, `src/lib/types.ts`, `src/lib/format.ts`, `src/lib/api.ts`, `src/lib/cart.svelte.ts`, `src/lib/visuals.ts`**
  Format Rupiah as `Rp 32.000` (dot thousands separator, no decimals). Include spring bump counter in `cart.svelte.ts` so `Navbar` animates on add.

- [ ] **Step 2: Build reusable animated UI components**
  - `Navbar.svelte`: `76px` sticky bar, `OP` monogram badge, nav links, `Meja X ✎` / `Pesan Antar ✎` pill button, `Pesan Sekarang` CTA with spring-bouncing cart badge.
  - `Toast.svelte`: animated bottom toast (Daun Pisang success / Merah Cabai error).
  - `CategoryPills.svelte`: animated horizontal category pills with active highlight matching Figma.
  - `MenuCard.svelte`: `18px` radius, `16px` padding, SVG visual with gentle hover zoom, badge + rating pill, region/category micro-label, title, truncated description, Rupiah price, `+ Pesan` button.
  - `DetailModal.svelte`: animated backdrop + scaled card modal, region/calories/rating pills, spice selector (food) OR temperature selector (drinks), add-on checkboxes, kitchen note, qty stepper, `+ Keranjang` & `Pesan Sekarang` CTA.
  - `OrderTracker.svelte`: 4-step Figma tracker (`1. Diterima`, `2. Dimasak`, `3. Disajikan`, `4. Selesai`) with animated progress fill.

- [ ] **Step 3: Type-check frontend**
  Run: `npx tsc --noEmit`
  Expected: exits 0 (no TypeScript errors).

---

### Task 5: Customer Pages & Router (`TableEntry`, `MenuDashboard`, `Cart`, `Checkout`, `OrderStatus`)

**Files:**
- Create: `src/App.svelte`
- Create: `src/pages/TableEntry.svelte`, `src/pages/MenuDashboard.svelte`, `src/pages/Cart.svelte`, `src/pages/Checkout.svelte`, `src/pages/OrderStatus.svelte`

**Interfaces:**
- Consumes: Task 4 store, API client, and components
- Routes: `/` (redirects to table selector when no service/table chosen yet, or shows menu dashboard), `/meja` (explicit table/service switcher), `/keranjang`, `/pembayaran`, `/pesanan/:code`, `/admin` (Task 6).

- [ ] **Step 1: Build `TableEntry.svelte` (no login!)**
  Split-panel layout adapted from Figma Frame 1: Omah Pawon editorial hero left + service selector right (`Makan di Meja`, `Pesan Antar`, `Ambil Sendiri`). Quick chips (`Meja 1`, `Meja 2`, `Meja 5`, `Meja 8`) + numeric table input (`1..99`), smooth transitions, button `Mulai Memesan`.

- [ ] **Step 2: Build `MenuDashboard.svelte`**
  Hero banner with real-time search bar, `CategoryPills`, 4-column responsive menu grid using `animate:flip` + staggered entrance (`fly`), empty search reset button, `+ Pesan` quick-add and card click opening `DetailModal`.

- [ ] **Step 3: Build `Cart.svelte` & `Checkout.svelte`**
  - `Cart.svelte`: itemized list with qty stepper, upsell row (`Es Teler Istimewa`, `Teh Tarik Rempah`, `Wedang Uwuh Kraton`), promo input (`MERDEKA17`) with live server `/api/quote` feedback (error state `#C0392B` + success state `#27AE60`), sticky summary box, `Lanjut ke Pembayaran →`.
  - `Checkout.svelte`: service toggle, customer form (name, WA, table/address), 3 payment method cards matching Figma (`QRIS Nasional`, `E-Wallet`, `Transfer Bank / VA`) showing merchant instructions + crisp QRIS SVG preview + exact total, and **`Saya Sudah Bayar`** calling `POST /api/orders`, clearing cart, and navigating to `/pesanan/:code`.

- [ ] **Step 4: Build `OrderStatus.svelte`**
  Auto-polls `GET /api/orders/:code` every `3000ms` while `document.visibilityState === 'visible'` and status not in `['completed', 'rejected']`. Shows amber pulsing card while `awaiting_acc`, red card with reason when `rejected`, 4-step `OrderTracker` when accepted, printable receipt (`window.print()`), and `Pesan Menu Lagi`.

- [ ] **Step 5: Wire `src/App.svelte` with lightweight History API router**
  Smooth `fly`/`fade` transitions between views; intercepts internal links; handles browser Back/Forward cleanly.

---

### Task 6: Admin Panel (`/admin`)

**Files:**
- Create: `src/pages/Admin.svelte`

**Interfaces:**
- Consumes: `src/lib/api.ts`, `src/lib/format.ts`, `src/lib/types.ts`

- [ ] **Step 1: Build PIN gate & session persistence check**
  On mount call `GET /api/admin/me`. If `401`, display warm Omah Pawon styled PIN pad/input (hints dev default only if desired? No—keep production-clean, no hardcoded PIN in UI). On success, enter dashboard.

- [ ] **Step 2: Build live queue dashboard**
  Auto-poll `GET /api/admin/orders?status=...` every `3000ms` (paused when hidden). Show:
  - Today's KPI cards (`Total Order`, `Menunggu ACC`, `Omzet Terkonfirmasi`).
  - Filter tabs with live counts (`Menunggu ACC`, `Diproses Dapur`, `Selesai`, `Ditolak`).
  - Soft Web Audio chime toggle (muted/unmuted) when `awaiting_acc` count increases.
  - Order cards with `#OP-...`, timestamp, service/table badge, customer name/WA/location, item customization + kitchen notes, payment method + `payment_ref`, total, and one-click action buttons (`ACC & Terima`, `Tolak` with inline optional reason input, `Mulai Masak`, `Siap Disajikan`, `Selesai`).
  - `Logout` button calling `POST /api/admin/logout`.

- [ ] **Step 3: Build & type-check**
  Run: `npx tsc --noEmit; npm run build`
  Expected: both exit 0 with clean `dist/` output.

---

### Task 7: End-to-End Verification & Smoke Check

**Files:**
- Inspect/verify running local server via browser subagent (customer + admin flow)

- [ ] **Step 1: Run automated tests, typecheck, and production build**
  Run: `npm test; npx tsc --noEmit; npm run build`
  Expected: all tests pass, zero TS errors, `dist/` built cleanly.

- [ ] **Step 2: Start Vite dev server and verify full flow in browser**
  - Open `/`: confirm table selector (no login), pick `Meja 5`, enter menu dashboard.
  - Filter categories, search, open Detail Modal, customize `Rendang Daging Sapi Minang` (`Pedas Mantap` + `Nasi Putih Pulen`), add to cart + add `Es Pisang Ijo Makassar`.
  - Go to `/keranjang`: apply `MERDEKA17`, verify total `Rp 49.290`.
  - Go to `/pembayaran`: fill name `Budi Santoso`, pick `QRIS Nasional`, click **`Saya Sudah Bayar`** → confirm redirect to `/pesanan/OP-...` showing `Menunggu Konfirmasi Pembayaran oleh Admin`.
  - Open `/admin` in a new tab/view, login with `123456`, verify Budi's order appears, click **`ACC & Terima (Lunas)`** → verify `/pesanan/OP-...` auto-updates to **`1. Diterima`** without manual refresh! Advance through `Dimasak` → `Disajikan` → `Selesai`.
  - Inspect layout, contrast, console errors, and clean animations.

- [ ] **Step 3: Stop dev server, clean temporary test artifacts if any, and report deploy steps for Vercel + Turso**
  Summarize exact env vars needed in Vercel (`DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `ADMIN_PIN`, optional `QRIS_IMAGE_URL`, `MERCHANT_EWALLET_INFO`, `MERCHANT_BANK_INFO`).
