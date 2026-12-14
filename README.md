# 🏮 Lentera Resto

Aplikasi restoran: **QR menu per meja**, pemesanan mandiri, pembayaran QRIS statis dengan bukti, verifikasi kasir, layar dapur (KDS), panel admin, dan cetak struk.

Dibangun dengan **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (Postgres + Storage)**, dan **Cloudflare Workers (OpenNext)**.

---

## 🚀 Menjalankan

### 1. Prasyarat

- Node.js 22+
- Project Supabase
- Akun Cloudflare (untuk deploy)

### 2. Environment

Copy `.env.example` menjadi `.env.local`, lalu isi:

```env
ADMIN_EMAIL=admin@lenteraresto.com
ADMIN_PASSWORD=lentera123
AUTH_SECRET=ganti-dengan-string-acak-yang-panjang

SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

`SUPABASE_SERVICE_ROLE_KEY` adalah **secret key** Supabase (bukan publishable key). Jangan commit `.env.local`.

### 3. Jalankan schema Supabase

Di Supabase Dashboard → **SQL Editor**, jalankan berurutan:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_grants.sql`

Ini membuat tabel, function nomor pesanan, RLS, dan bucket Storage (`menu`, `branding`, `proofs`).

### 4. Install & jalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Data awal di-seed otomatis saat request pertama: 5 menu, 8 meja, dan 3 akun staf.

### Akun awal

| Role | Email | Password |
|---|---|---|
| Admin | `admin@lenteraresto.com` | nilai `ADMIN_PASSWORD` di env saat seeding (default `lentera123`) |
| Kasir | `kasir@lenteraresto.com` | `kasir123` |
| Dapur | `dapur@lenteraresto.com` | `dapur123` |

Password admin mengikuti env `ADMIN_PASSWORD` ketika data awal dibuat; kalau env diubah setelahnya,
password di database **tidak** ikut berubah. Ganti password lewat `/admin/users` setelah deploy pertama.

---

## ☁️ Deploy ke Cloudflare Workers

Project memakai `@opennextjs/cloudflare` + Wrangler.

```bash
npx wrangler login
```

Set secrets produksi (jangan lewat file yang di-commit):

```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put AUTH_SECRET
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
```

Atau gunakan `wrangler secret bulk` dengan file `.env` sementara (hapus setelahnya).

Preview Worker secara lokal:

```bash
npm run preview
```

Deploy:

```bash
npm run deploy
```

Setelah deploy, buka URL `*.workers.dev` yang ditampilkan Wrangler. Untuk domain sendiri, hubungkan lewat dashboard Cloudflare → Workers → Custom Domains.

Catatan:
- `wrangler.jsonc` memakai `nodejs_compat` dan aset OpenNext.
- `npm run build` biasa tetap dipakai untuk produksi Node/VPS.
- **Restart `npm start` setelah `npm run build`**; server lama yang menjalankan chunk lama bisa memunculkan `Application error: a client-side exception has occurred`.

---

## 🧭 Peta Halaman

| URL | Fungsi |
|---|---|
| `/` | Beranda + pintasan semua peran |
| `/m/[token]` | Menu pelanggan untuk meja tertentu |
| `/m/[token]/cart` | Keranjang |
| `/m/[token]/checkout` | Pilih QRIS/Tunai & buat pesanan |
| `/m/[token]/order/[id]` | Status pesanan + unggah bukti bayar |
| `/m/[token]/orders` | Semua pesanan & total tagihan meja |
| `/kasir` | Verifikasi bukti QRIS & konfirmasi tunai, tutup meja |
| `/kds` | Layar dapur: Baru → Dimasak → Siap |
| `/admin` | Dashboard |
| `/admin/menu` | CRUD menu + varian + foto |
| `/admin/categories` | CRUD kategori |
| `/admin/tables` | CRUD meja + QR + regenerate token + tutup meja |
| `/admin/orders` | Semua pesanan + ubah status |
| `/admin/payments` | Antrean pembayaran |
| `/admin/reports` | Omzet, menu terlaris, jam ramai, unduh Excel/PDF |
| `/admin/settings` | Identitas, QRIS, preferensi cetak |
| `/admin/users` | Kelola akun staf & role |
| `/print/[orderId]?mode=a4\|80mm&bw=1` | Struk A4 / thermal 80mm / hemat tinta |
| `/print/qr/[tableId]` | Kartu QR meja siap cetak |

---

## 🔁 Alur Pesanan

```text
Pelanggan pilih menu
      ↓
Buat pesanan  →  MENUNGGU_PEMBAYARAN
      ↓
QRIS: unggah bukti  →  MENUNGGU_VERIFIKASI
Tunai: bayar di kasir
      ↓
Kasir verifikasi  →  LUNAS + DITERIMA   ← pesanan baru masuk KDS
      ↓
Dapur: DIPROSES  →  SIAP
      ↓
Admin: DISAJIKAN  →  SELESAI
```

Status lain: `DITOLAK` (bukti tidak valid, pelanggan bisa unggah ulang) dan `DIBATALKAN`.

**Aturan inti:** dapur hanya menerima pesanan yang sudah **LUNAS**. Harga & total selalu dihitung ulang di server.

### Tutup meja

Admin (`/admin/tables`) dan kasir (`/kasir`) bisa menutup sesi meja. Setelah sesi ditutup, pelanggan berikutnya yang scan QR mendapat sesi baru; riwayat, keranjang, dan catatan sesi lama tidak ikut terbawa.

---

## 🗂️ Struktur Proyek

```text
app/
  api/                # REST API (public, cashier, kds, admin, auth)
  admin/(panel)/      # halaman admin dengan sidebar
  admin/login/        # login terpisah
  m/[token]/          # pengalaman pelanggan
  kasir/  kds/        # layar staf
  print/              # template struk & kartu QR
components/           # UI bersama (shell, cart provider, form menu, dll)
lib/
  types.ts            # tipe domain
  db.ts               # repository Supabase (semua akses data)
  supabase.ts         # Supabase admin client (service role)
  env.ts              # env lokal + binding Cloudflare
  seed.ts             # data awal
  pricing.ts          # validasi keranjang & hitung total (server-side)
  orders.ts           # transisi status + serializer
  reports.ts          # agregasi laporan
  report-export.ts    # generator XLSX/PDF
  password.ts         # hash password PBKDF2 (Web Crypto)
supabase/migrations/  # schema + grants
wrangler.jsonc        # konfigurasi Cloudflare Worker
open-next.config.ts   # konfigurasi OpenNext
```

### Catatan penyimpanan & keamanan

- Database: **Supabase Postgres**. File upload: **Supabase Storage** (bucket `menu`, `branding`, `proofs`).
- RLS aktif tanpa policy client; hanya **service role** (server) yang mengakses tabel.
- Secret key hanya di server (`SUPABASE_SERVICE_ROLE_KEY`), tidak pernah dikirim ke browser.
- Bucket bukti saat ini **public** agar struk/bukti mudah ditampilkan; untuk keamanan lebih tinggi, ubah ke private + signed URL.
- Password staf memakai **PBKDF2 100.000 iterasi** (batas Web Crypto Cloudflare Workers).
- `next dev` memakai `.env.local`; OpenNext preview memakai `.env.development` + `.dev.vars` (keduanya gitignored).

---

## ✅ Yang sudah berjalan

- Sesi meja otomatis per QR + cookie tamu
- Keranjang persisten per sesi (localStorage) + varian wajib/opsional + catatan
- Pembuatan pesanan dengan **Idempotency-Key** (anti dobel submit)
- Upload bukti bayar ke Supabase Storage (JPG/PNG/WEBP/PDF, maks 2 MB)
- Verifikasi/tolak pembayaran, bukti ditolak bisa diunggah ulang
- KDS tiga kolom dengan transisi status dan indikator waktu
- CRUD kategori, menu, varian (replace-all), meja, QR regenerate
- Tutup meja oleh admin/kasir — sesi berikutnya dimulai bersih
- Laporan omzet harian, jam ramai, menu terlaris, ekspor **Excel & PDF**
- Pengaturan restoran, QRIS, warna, banner, footer struk
- Template cetak A4 & thermal 80mm dengan mode hemat tinta
- Auth multi-role (`ADMIN`, `KASIR`, `DAPUR`) + manajemen pengguna
- Deploy Cloudflare Workers + Supabase

## 🔮 Rencana lanjutan

- Realtime penuh (saat ini polling: pelanggan 5–10 dtk, KDS 15 dtk, kasir 20 dtk)
- Cetak langsung ESC/POS untuk printer thermal
- Multi-outlet, multi-user dengan peran lebih rinci
- Notifikasi WhatsApp/email untuk status pesanan
- Private bucket + signed URL untuk bukti bayar
