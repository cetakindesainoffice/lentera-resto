# 🏮 Lentera Resto

Aplikasi restoran lengkap: **QR menu per meja**, pemesanan mandiri, pembayaran QRIS statis dengan bukti, verifikasi kasir, layar dapur (KDS), dan panel admin.

Dibangun dengan **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, dan **lucide-react**.

---

## 🚀 Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Produksi:

```bash
npm run build
npm start
```

### Akun admin demo

| Field | Nilai |
|---|---|
| Email | `admin@lenteraresto.com` |
| Password | `lentera123` |

Ubah lewat `.env.local`:

```env
ADMIN_EMAIL=admin@lenteraresto.com
ADMIN_PASSWORD=lentera123
```

---

## 🧭 Peta Halaman

| URL | Fungsi |
|---|---|
| `/` | Beranda + pintasan demo semua peran |
| `/m/[token]` | Menu pelanggan untuk meja tertentu |
| `/m/[token]/cart` | Keranjang |
| `/m/[token]/checkout` | Pilih QRIS/Tunai & buat pesanan |
| `/m/[token]/order/[id]` | Status pesanan + unggah bukti bayar |
| `/m/[token]/orders` | Semua pesanan & total tagihan meja |
| `/kasir` | Verifikasi bukti QRIS & konfirmasi tunai |
| `/kds` | Layar dapur: Baru → Dimasak → Siap |
| `/admin` | Dashboard |
| `/admin/menu` | CRUD menu + varian + foto |
| `/admin/categories` | CRUD kategori |
| `/admin/tables` | CRUD meja + QR + regenerate token |
| `/admin/orders` | Semua pesanan + ubah status |
| `/admin/payments` | Antrean pembayaran |
| `/admin/reports` | Omzet, menu terlaris, jam ramai, ekspor Excel & PDF |
| `/admin/settings` | Identitas, QRIS, preferensi cetak |
| `/print/[orderId]?mode=a4\|80mm&bw=1` | Struk A4 / thermal 80mm / hemat tinta |
| `/print/qr/[tableId]` | Kartu QR meja siap cetak |

Meja demo otomatis dibuat: **01–08**, masing-masing punya token QR unik.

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
Kasir: DISAJIKAN  →  SELESAI
```

Status lain: `DITOLAK` (bukti tidak valid, pelanggan bisa unggah ulang) dan `DIBATALKAN`.

**Aturan inti:** dapur hanya menerima pesanan yang sudah **LUNAS**. Harga & total selalu dihitung ulang di server.

---

## 🖨️ Cetak Struk

1. Buka pesanan di `/admin/orders` → pilih **Struk A4** atau **Thermal 80mm**.
2. Toolbar menyediakan tombol **A4 / 80mm**, **Hemat tinta**, dan **Cetak**.
3. Dialog cetak browser → pilih printer (mis. **Epson L3210**), lalu **Print**.
4. Mode **Hemat tinta** mengubah struk menjadi grayscale untuk menghemat tinta inkjet.

Footer struk default: `Terima kasih • IG @lenteraresto` (bisa diubah di Pengaturan).

> Cetak selalu manual lewat dialog browser — tidak ada auto-print atau ESC/POS di versi ini.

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
  seed.ts             # data awal (menu, meja, pengaturan)
  db.ts               # penyimpanan JSON + util sesi & nomor pesanan
  pricing.ts          # validasi keranjang & hitung total (server-side)
  orders.ts           # transisi status + serializer
  reports.ts          # agregasi laporan
  menuAdmin.ts        # normalisasi varian
public/qris-demo.svg  # placeholder QRIS (ganti di Pengaturan)
data/db.json          # database demo (dibuat otomatis, di-gitignore)
```

### Catatan penyimpanan

Versi ini memakai **penyimpanan JSON lokal** (`data/db.json`) agar bisa langsung dijalankan tanpa setup database. Semua akses data terpusat di `lib/db.ts`, sehingga mudah dimigrasikan ke **Supabase/Postgres** (skema lengkap ada di `ERD-Lentera-Resto.md`).

---

## ✅ Yang sudah berjalan

- Sesi meja otomatis per QR + cookie tamu
- Keranjang persisten (localStorage) + varian wajib/opsional + catatan
- Pembuatan pesanan dengan **Idempotency-Key** (anti dobel submit)
- Upload bukti bayar (JPG/PNG/WEBP/PDF, maks 2 MB) + validasi tipe
- Verifikasi/tolak pembayaran, bukti ditolak bisa diunggah ulang
- KDS tiga kolom dengan transisi status dan indikator waktu
- CRUD kategori, menu, varian (replace-all), meja, QR regenerate
- Tutup meja oleh admin/kasir — sesi berikutnya dimulai bersih tanpa riwayat atau keranjang pelanggan sebelumnya
- Laporan omzet harian, jam ramai, menu terlaris, ekspor Excel & PDF
- Pengaturan restoran, QRIS, warna, banner, footer struk
- Template cetak A4 & thermal 80mm dengan mode hemat tinta
- Middleware auth untuk `/admin`, `/kasir`, `/kds`, `/print`

## 🔮 Rencana lanjutan

- Migrasi ke Supabase (Postgres, Auth, Storage, Realtime)
- Realtime penuh (saat ini fallback polling: pelanggan 5–8 dtk, KDS 15 dtk, kasir 20 dtk)
- Cetak langsung ESC/POS untuk printer thermal
- Multi-outlet, multi-user dengan peran
- Notifikasi WhatsApp/email untuk status pesanan
