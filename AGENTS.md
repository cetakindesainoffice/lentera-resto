# AGENTS.md

Lentera Resto: Next.js 15 (App Router) + TypeScript + Tailwind app on **Cloudflare Workers** (OpenNext) with **Supabase Postgres + Storage**. User-facing copy is Indonesian; keep new UI text Indonesian.

## Commands

- Install: `npm install`
- Dev: `npm run dev` → http://localhost:3000 (Node, reads `.env.local`)
- Typecheck: `npx tsc --noEmit`
- Node production: `npm run build` then `npm start`
- Cloudflare preview: `npm run preview` (OpenNext build + local Workers runtime)
- Cloudflare deploy: `npm run deploy`
- No lint/test/CI scripts exist. Verify with typecheck + build + manual flow starting at `/`.

- After `npm run build`, restart any running `npm start`; stale chunk hashes cause “Application error: a client-side exception has occurred”.
- Stop `npm run preview` before rebuilding/deploying; it locks `.open-next` on Windows (`EPERM`).
- Seed logins: `admin@lenteraresto.com` (password = `ADMIN_PASSWORD` at seed time, default `lentera123`), `kasir@lenteraresto.com / kasir123`, `dapur@lenteraresto.com / dapur123`. Changing `ADMIN_PASSWORD` later does not update the DB; change it via `/admin/users`. Change the admin password after production deploy.

## Data and persistence

- Data lives in **Supabase Postgres**, not `data/db.json`. Uploads live in Supabase Storage. There is no local filesystem persistence.
- Access is centralized in `lib/db.ts` (async repository). Read data with `list*/get*`; mutate with the exported functions. Do not reintroduce `node:fs` or a JSON file store.
- `lib/supabase.ts` uses the **service role/secret key** server-side. Never import `lib/db.ts`, `lib/supabase.ts`, `lib/auth.ts`, `lib/password.ts`, or `lib/env.ts` into client components.
- `getServerEnv()` in `lib/env.ts` reads `process.env` first, then Cloudflare bindings. Supabase accepts `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`; publishable keys cannot access tables.
- Schema: `supabase/migrations/0001_init.sql` (tables/functions/buckets) and `0002_grants.sql` (service_role grants). Run both in Supabase SQL Editor on a new project.
- `ensureSeed()` auto-creates restaurant, categories, 5 menu items, 8 tables, and 3 staff users when the relevant tables are empty. It runs on the first request in each isolate.
- `next dev` uses `.env.local`; OpenNext preview uses `.env.development` + `.dev.vars` (both gitignored). On Cloudflare, set secrets via `wrangler secret put` / dashboard.
- RLS is enabled with no client policies; only the service role accesses tables. Storage buckets `menu`, `branding`, `proofs` are public.
- Dates/reports are hardcoded to `Asia/Jakarta`. Use `jakartaDateKey()`; reports count `LUNAS` orders by `paidAt`.
- IDs are UUIDs. Order numbers are `LR-YYYYMMDD-NNNN` produced by the `next_order_number()` Postgres function.

## Auth and roles

- Roles: `ADMIN` (all), `KASIR` (`/kasir` + verify/reject/close-table), `DAPUR` (`/kds`). `/print` is ADMIN-only.
- `middleware.ts` only verifies the session cookie; role checks live in route-group layouts. API routes are not covered by middleware — guard each with `isAdmin()` / `hasRole(...)`.
- Session cookie: `lr_admin` (HMAC, 12 h or 30 d with “remember”). Guest cookie: `lr_guest`, set by `POST /api/public/session`; order/proof APIs require it.
- Password hashing uses Web Crypto PBKDF2 at **100,000 iterations** (`lib/password.ts`). Cloudflare Workers rejects PBKDF2 above 100,000; do not raise it without a fallback.
- `ADMIN_EMAIL`/`ADMIN_PASSWORD` are only used by seeding. Existing users must be changed through `/admin/users`, not by editing env.

## Order and payment flow

- Status path: `MENUNGGU_PEMBAYARAN` → `MENUNGGU_VERIFIKASI` (proof uploaded) → verify sets payment `LUNAS` + status `DITERIMA` → `DIPROSES` → `SIAP` → `DISAJIKAN` → `SELESAI`. Off-path: `DITOLAK` (re-upload allowed) and `DIBATALKAN`.
- QRIS verification requires an uploaded proof; CASH can be verified without one. KDS only lists `LUNAS` orders and only allows `DITERIMA→DIPROSES→SIAP`.
- Only `/admin/orders` (not `/kasir`) marks `DISAJIKAN`/`SELESAI` or cancels.
- Closing a table (`POST /api/tables/:id/close`, ADMIN/KASIR) closes the open session. The next QR scan creates a new session; old orders and session-scoped cart/note keys are not shown.
- Order creation requires an `Idempotency-Key` header, an open guest session, and server-side pricing (`lib/pricing.ts`). Never trust client totals.
- Realtime is polling only: customer 5–10 s, KDS 15 s, kasir 20 s. No WebSocket/SSE.

## API conventions

- Success: `{ data, meta? }`; failure: `{ error: { code, message, details? } }` via `ok()`/`fail()`/`handleApiError()` in `lib/api.ts`.
- Order payloads are snake_case at the API boundary and camelCase internally (`serializeOrder`/`deserializeOrder` in `lib/orders.ts`). Preserve this.
- Validation errors use `CartError`; `handleApiError()` maps them to 400/500 responses.
- Guest order access is scoped by `sessionId` from the `lr_guest` cookie, not by order ID alone.

## Uploads and files

- Uploads go through Supabase Storage. Proofs: JPG/PNG/WEBP/PDF, max 2 MB, bucket `proofs`. Admin QRIS/banner/menu photos: images only, max 5 MB, buckets `branding`/`menu`.
- URLs are Supabase public object URLs. Buckets are currently public; if you switch proofs to private, generate signed URLs at read time instead of storing them.
- Old `/uploads/*` routes and `public/uploads` are legacy; don’t add new code that depends on them.

## UI notes

- Reuse the component classes in `app/globals.css`: `.btn-*`, `.card`, `.input`, `.label`, `.badge`, `.chip`, `.skeleton`.
- Brand colors are fixed in `tailwind.config.ts`. The `primaryColor` setting, `defaultPrintMode`, `defaultBw`, and `logoUrl` are stored but not applied anywhere yet.
- Customer cart/note persist in `localStorage` under `lr_cart_<tableToken>_<sessionId>` / `lr_note_<tableToken>_<sessionId>`; keys from earlier table sessions are cleaned up on bootstrap. Customer context is `app/m/[token]/layout.tsx`.
- Images use plain `<img>`, not `next/image`.
- Reports export XLSX/PDF via `lib/report-export.ts` (Buffer-based; works with `nodejs_compat`). CSV is intentionally not supported.

## Docs caveat

`README.md` is the setup/deploy reference. `PRD-Lentera-Resto.md`, `API-Spec-Lentera-Resto.md`, and `ERD-Lentera-Resto.md` are partly stale. Code wins. Notable drift: multi-role users instead of a single admin; Supabase is now implemented; UI/API route names don’t all match the old API spec.
