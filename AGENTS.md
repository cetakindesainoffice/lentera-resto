# AGENTS.md

Lentera Resto: Next.js 15 (App Router) + TypeScript + Tailwind QR-menu/self-order app. User-facing copy is Indonesian; keep new UI text Indonesian. This checkout has no `.git`, so don't rely on git history/diff.

# Aturan Utama Proyek

Sebelum merancang fitur baru, mengubah UI, atau menulis kode apa pun, WAJIB baca dan patuhi dokumen spesifikasi berikut:
- `@API-Spec-Lentera-Resto.md`
- `@ERD-Lentera-Resto.md`
- `@PRD-Lentera-Resto.md`
- `@Wireframe-Lentera-Resto.md`


## Commands

- Install: `npm install`
- Dev: `npm run dev` → http://localhost:3000
- Production: `npm run build` then `npm start`
- After `npm run build`, restart any running `npm start` process. A server left running across a rebuild serves stale chunk hashes and causes “Application error: a client-side exception has occurred”. Hard-refresh the browser after restarting.
- Typecheck: `npx tsc --noEmit`
- There is no lint, test, formatter, or CI config. Verify with typecheck + build + manual flow starting at `/`.
- Seed logins: `admin@lenteraresto.com / lentera123`, `kasir@lenteraresto.com / kasir123`, `dapur@lenteraresto.com / dapur123`. Only the admin email/password come from `ADMIN_EMAIL`/`ADMIN_PASSWORD`; kasir/dapur passwords are hardcoded in `lib/seed.ts`.

## Data store

- The database is `data/db.json` (gitignored), auto-seeded from `lib/seed.ts` when missing. It contains customized restaurant/QRIS data — back it up before deleting or resetting.
- Read with `getDb()`; persist only through `mutateDb()`. In-place edits to the object returned by `getDb()` are not written to disk.
- The DB is cached in `globalThis.__lenteraDb`; editing `data/db.json` while the dev server runs requires a restart. Reset = stop server, back up, delete `data/db.json`, restart.
- `lib/db.ts` uses `node:fs`. Never import it (or `lib/auth.ts`, `next/headers`, `node:*`) from client components. `lib/session.ts` is intentionally Edge-safe; keep it free of Node and `next/headers` imports.
- Storage is single-process JSON with no locking. Not safe for multi-instance/serverless deployment.
- Dates/reports are hardcoded to `Asia/Jakarta`. Use `jakartaDateKey()`; do not use local-time date math. Reports only count orders with payment `LUNAS`, keyed by `paidAt`.
- Server components/pages that read the DB directly need `export const dynamic = "force-dynamic"` (see root, admin dashboard, print pages) or they may be cached.

## Auth and roles

- Roles: `ADMIN` (all), `KASIR` (`/kasir` + verify/reject/close-table APIs), `DAPUR` (`/kds`). `/print` is ADMIN-only, so KASIR cannot open receipts.
- `middleware.ts` only verifies the session cookie; it does not enforce roles. Role checks live in route-group layouts (`app/admin/(panel)/layout.tsx`, `app/kasir/layout.tsx`, `app/kds/layout.tsx`, `app/print/layout.tsx`).
- API routes are not covered by middleware. Every protected route must call `isAdmin()` or `hasRole(...)` itself.
- Session cookie: `lr_admin` (HMAC, 12 h or 30 d with "remember"). Guest cookie: `lr_guest`, set by `POST /api/public/session`; order/proof APIs require it.
- `AUTH_SECRET` falls back to a hardcoded dev secret if unset. `ADMIN_EMAIL`/`ADMIN_PASSWORD` only apply when the DB is first seeded or its user list is empty; changing `.env.local` later does not update existing users.

## Order and payment flow

- Status path: `MENUNGGU_PEMBAYARAN` → `MENUNGGU_VERIFIKASI` (proof uploaded) → verify sets payment `LUNAS` + status `DITERIMA` → `DIPROSES` → `SIAP` → `DISAJIKAN` → `SELESAI`. Off-path: `DITOLAK` (re-upload allowed) and `DIBATALKAN`.
- QRIS verification requires an uploaded proof; CASH can be verified without one. KDS only lists `LUNAS` orders and only allows `DITERIMA→DIPROSES→SIAP`.
- Only `/admin/orders` (not `/kasir`) can mark `DISAJIKAN`/`SELESAI` or cancel. Don't assume the cashier UI completes the serving flow.
- Closing a table (`POST /api/tables/:id/close`, ADMIN/KASIR) closes its open session. The next QR scan creates a new session, and old orders/carts are not shown because guest data is scoped by session ID.
- Order creation requires an `Idempotency-Key` header, a valid open guest session, and server-side pricing. Always validate/recompute money through `lib/pricing.ts`; never trust client totals.
- Order numbers are `LR-YYYYMMDD-NNNN` with a daily counter reset at Jakarta midnight.
- Realtime is polling only: customer 5–10 s, KDS 15 s, kasir 20 s. No WebSocket/SSE.

## API conventions

- API responses use `{ data }` on success and `{ error: { code, message, details? } }` on failure via `ok()`/`fail()`/`handleApiError()` in `lib/api.ts`.
- Order payloads are snake_case at the API boundary and camelCase internally (`serializeOrder`/`deserializeOrder` in `lib/orders.ts`). Preserve this when adding endpoints.
- Validation errors are thrown as `CartError`; `handleApiError()` maps them to 400 responses.
- Guest order access is scoped by `sessionId` from the `lr_guest` cookie, not by order ID alone.

## Uploads and files

- Runtime uploads go to `public/uploads` and are served by `app/uploads/[name]/route.ts`; Next only scans `public` at server start, so don't rely on static serving for new files.
- URLs are `/uploads/<filename>`. Proofs: JPG/PNG/WEBP/PDF, max 2 MB. Admin QRIS/banner/menu photos: images only, max 5 MB.
- Uploaded files are publicly readable with no auth; proof URLs are only unguessable, not access-controlled.
- Existing QRIS orders in this checkout reference proof files that are missing from `public/uploads`; don't conclude the upload route is broken from those 404s.

## UI notes

- Reuse the component classes in `app/globals.css`: `.btn-*`, `.card`, `.input`, `.label`, `.badge`, `.chip`, `.skeleton`.
- Brand colors are fixed in `tailwind.config.ts`. The `primaryColor` setting, `defaultPrintMode`, `defaultBw`, and `logoUrl` are stored but not applied anywhere yet.
- Customer cart and order note persist in `localStorage` under `lr_cart_<tableToken>_<sessionId>` / `lr_note_<tableToken>_<sessionId>`; keys from earlier table sessions are cleaned up on bootstrap. Customer context is provided by `app/m/[token]/layout.tsx`.
- Images use plain `<img>`, not `next/image`.

## Docs caveat

`README.md`, `PRD-Lentera-Resto.md`, `API-Spec-Lentera-Resto.md`, and `ERD-Lentera-Resto.md` are partly stale or aspirational. Code wins. Notable drift: multi-role users instead of a single admin; Supabase/Postgres is only a future plan, not implemented.
