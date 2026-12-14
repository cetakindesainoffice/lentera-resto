# Spesifikasi API — Lentera Resto

| Field | Keterangan |
| --- | --- |
| Produk | **Lentera Resto** (QR Menu & Self-Order) |
| Versi | 1.0 |
| Tanggal | 13 Desember 2026 |
| Acuan | PRD v1.4 · ERD v1.0 · Wireframe v1.0 |
| Gaya | REST JSON + Supabase Realtime |
| Base URL | `https://lentera-resto.com/api/v1` |

---

## 1. Konvensi

### 1.1 Versi & Format

- Semua endpoint di bawah `/api/v1`.
- Request/response `application/json; charset=utf-8` (kecuali upload file → `multipart/form-data`).
- Waktu: ISO 8601 dengan zona `+07:00`, contoh `2026-12-13T10:25:00+07:00`.
- Mata uang: **integer rupiah** tanpa desimal (`56000`), bukan float.
- ID: UUID v4 string.
- Nomor pesanan: `LR-YYYYMMDD-####`.

### 1.2 Envelope Response

Sukses:
```json
{
  "data": { },
  "meta": { }
}
```

Error:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Harga menu tidak valid",
    "details": [
      { "field": "items[0].menu_item_id", "issue": "Menu tidak ditemukan" }
    ]
  }
}
```

### 1.3 Kode Error Standar

| HTTP | `code` | Kapan |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Payload tidak valid |
| 401 | `UNAUTHORIZED` | Belum login / token tamu tidak valid |
| 403 | `FORBIDDEN` | Akses ditolak |
| 404 | `NOT_FOUND` | Resource tidak ada |
| 409 | `CONFLICT` | Item habis, meja nonaktif, sudah lunas, duplikat |
| 422 | `BUSINESS_RULE` | Aturan bisnis dilanggar |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 500 | `INTERNAL_ERROR` | Kesalahan server |

### 1.4 Autentikasi

| Aktor | Metode | Header/Cookie |
| --- | --- | --- |
| Admin (dashboard, kasir, KDS) | Supabase Auth session | Cookie `sb-session` (httpOnly) |
| Pelanggan | Guest token dari sesi meja | `X-Guest-Token: <uuid>` atau cookie `guest_token` |
| QR meja | Token meja di path/body | `table_token` |

Aturan:
- Endpoint `/public/*` tidak butuh login admin.
- Endpoint `/admin/*`, `/cashier/*`, `/kds/*`, `/print/*` wajib sesi admin.
- Guest token **hanya** berlaku untuk order dalam sesi tersebut.

### 1.5 Pagination, Filter, Sort

Query umum:
```text
?page=1&limit=20&sort=created_at:desc
```

Response meta:
```json
{
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "total_pages": 3
  }
}
```

Filter contoh:
```text
/admin/orders?status=DITERIMA&status_bayar=LUNAS&date_from=2026-12-13&date_to=2026-12-13
```

### 1.6 Idempotency & Rate Limit

- `POST /public/orders` wajib header `Idempotency-Key` (UUID) → request ulang mengembalikan order yang sama.
- Rate limit per IP + guest token:
  - `POST /public/orders`: 5/menit
  - `POST /public/payments/proof`: 3/menit
  - `POST /auth/login`: 5/15 menit
- Header respons: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`.

### 1.7 Status Referensi

| Domain | Nilai |
| --- | --- |
| Order | `MENUNGGU_PEMBAYARAN`, `MENUNGGU_VERIFIKASI`, `DITOLAK`, `DITERIMA`, `DIPROSES`, `SIAP`, `DISAJIKAN`, `SELESAI`, `DIBATALKAN` |
| Pembayaran | `BELUM_BAYAR`, `MENUNGGU_VERIFIKASI`, `LUNAS`, `DITOLAK` |
| Metode | `QRIS`, `CASH` |
| Cetak | `A4`, `THERMAL_80MM` |

---

## 2. Ringkasan Endpoint

### 2.1 Publik (pelanggan)

| Method | Path | Fungsi |
| --- | --- | --- |
| `GET` | `/public/menu?table_token=` | Menu + info meja |
| `GET` | `/public/menu/items/:id` | Detail item + varian |
| `POST` | `/public/sessions` | Buka/lanjutkan sesi meja |
| `GET` | `/public/sessions/me` | Info sesi + bill |
| `POST` | `/public/orders` | Buat pesanan |
| `GET` | `/public/orders/:id` | Detail pesanan |
| `GET` | `/public/orders/:id/status` | Polling status |
| `POST` | `/public/orders/:id/payment-proof` | Upload bukti bayar |
| `POST` | `/public/orders/:id/confirm-payment` | Konfirmasi sudah bayar (setelah bukti) |

### 2.2 Admin

| Method | Path | Fungsi |
| --- | --- | --- |
| `POST` | `/auth/login` | Login admin |
| `POST` | `/auth/logout` | Logout |
| `GET` | `/auth/me` | Profil admin |
| `PATCH` | `/auth/password` | Ganti password |
| `GET/POST` | `/admin/categories` | List / tambah kategori |
| `PATCH/DELETE` | `/admin/categories/:id` | Ubah / hapus |
| `GET/POST` | `/admin/menu` | List / tambah menu |
| `GET/PATCH/DELETE` | `/admin/menu/:id` | Detail / ubah / hapus |
| `PATCH` | `/admin/menu/:id/availability` | Toggle habis/tersedia |
| `POST` | `/admin/uploads/sign` | Signed URL upload gambar |
| `GET/POST` | `/admin/tables` | List / tambah meja |
| `PATCH/DELETE` | `/admin/tables/:id` | Ubah / hapus |
| `POST` | `/admin/tables/:id/regenerate` | Ganti token QR |
| `GET` | `/admin/orders` | List semua pesanan |
| `GET` | `/admin/orders/:id` | Detail pesanan |
| `PATCH` | `/admin/orders/:id/status` | Ubah status |
| `GET` | `/admin/payments` | Antrean pembayaran |
| `POST` | `/admin/payments/:orderId/verify` | Tandai lunas |
| `POST` | `/admin/payments/:orderId/reject` | Tolak bukti |
| `GET` | `/admin/reports/summary` | KPI periode |
| `GET` | `/admin/reports/top-menu` | Menu terlaris |
| `GET` | `/admin/reports/hourly` | Jam sibuk |
| `GET` | `/admin/reports/export` | Ekspor Excel/PDF |
| `GET/PATCH` | `/admin/settings` | Profil & tampilan |
| `POST` | `/admin/settings/qris` | Upload QRIS |
| `POST` | `/admin/print/:orderId/log` | Catat cetak/reprint |

### 2.3 Kasir & KDS

| Method | Path | Fungsi |
| --- | --- | --- |
| `GET` | `/cashier/orders` | Antrean pesanan |
| `GET` | `/cashier/orders/:id` | Detail verifikasi |
| `POST` | `/cashier/orders/:id/verify` | Verifikasi lunas |
| `POST` | `/cashier/orders/:id/reject` | Tolak bukti |
| `PATCH` | `/cashier/orders/:id/status` | Ubah status (disajikan/selesai) |
| `POST` | `/tables/:id/close` | Tutup sesi meja (admin/kasir) |
| `GET` | `/kds/orders` | Pesanan aktif dapur |
| `PATCH` | `/kds/orders/:id/status` | Mulai / siap |

---

## 3. Autentikasi (Admin)

### 3.1 `POST /auth/login`

Request:
```json
{
  "email": "admin@lenteraresto.com",
  "password": "rahasia",
  "remember": true
}
```

Response `200`:
```json
{
  "data": {
    "admin": {
      "id": "9f1c...",
      "nama": "Gerry",
      "email": "admin@lenteraresto.com"
    },
    "expires_at": "2027-01-12T10:00:00+07:00"
  }
}
```

Error:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Email atau password salah"
  }
}
```

### 3.2 `POST /auth/logout`

Response `204`.

### 3.3 `GET /auth/me`

Response `200`:
```json
{
  "data": {
    "id": "9f1c...",
    "nama": "Gerry",
    "email": "admin@lenteraresto.com",
    "last_login": "2026-12-13T09:58:00+07:00"
  }
}
```

### 3.4 `PATCH /auth/password`

Request:
```json
{
  "current_password": "rahasia",
  "new_password": "baru12345"
}
```

Response `204`.

---

## 4. Endpoint Publik — Menu & Sesi

### 4.1 `GET /public/menu?table_token=<uuid>`

Response `200`:
```json
{
  "data": {
    "restaurant": {
      "nama": "Lentera Resto",
      "logo_url": null,
      "banner_url": "https://.../banner.webp",
      "warna_utama": "#F97316",
      "sambutan": "Selamat datang di Lentera Resto"
    },
    "table": {
      "nomor_meja": "05",
      "status": "AKTIF"
    },
    "categories": [
      {
        "id": "cat-1",
        "nama": "Makanan",
        "items": [
          {
            "id": "item-1",
            "nama": "Nasi Goreng Spesial",
            "deskripsi": "Nasi goreng dengan telur & ayam",
            "harga": 35000,
            "foto_url": "https://.../nasi-goreng.webp",
            "label": ["Best Seller"],
            "tersedia": true,
            "punya_varian": true
          }
        ]
      },
      {
        "id": "cat-2",
        "nama": "Minuman",
        "items": [
          {
            "id": "item-4",
            "nama": "Es Teh",
            "deskripsi": "Teh manis dingin",
            "harga": 8000,
            "foto_url": null,
            "label": [],
            "tersedia": true,
            "punya_varian": false
          }
        ]
      }
    ]
  }
}
```

Error kasus:
- `404 NOT_FOUND` — token tidak dikenali.
- `409 CONFLICT` — meja `NONAKTIF`.

### 4.2 `GET /public/menu/items/:id`

Response `200`:
```json
{
  "data": {
    "id": "item-1",
    "nama": "Nasi Goreng Spesial",
    "deskripsi": "Nasi goreng dengan telur & ayam",
    "harga": 35000,
    "foto_url": "https://.../nasi-goreng.webp",
    "label": ["Best Seller", "Pedas"],
    "tersedia": true,
    "variant_groups": [
      {
        "id": "vg-1",
        "nama_grup": "Level Pedas",
        "wajib_pilih": true,
        "max_pilih": 1,
        "options": [
          { "id": "vo-1", "nama_opsi": "Level 1", "tambahan_harga": 0 },
          { "id": "vo-2", "nama_opsi": "Level 2", "tambahan_harga": 0 },
          { "id": "vo-3", "nama_opsi": "Level 3", "tambahan_harga": 0 }
        ]
      },
      {
        "id": "vg-2",
        "nama_grup": "Tambahan",
        "wajib_pilih": false,
        "max_pilih": 3,
        "options": [
          { "id": "vo-4", "nama_opsi": "Telur", "tambahan_harga": 5000 },
          { "id": "vo-5", "nama_opsi": "Keju", "tambahan_harga": 7000 }
        ]
      }
    ]
  }
}
```

### 4.3 `POST /public/sessions`

Membuka sesi atau melanjutkan sesi `OPEN` yang sudah ada.

Request:
```json
{
  "table_token": "550e8400-e29b-41d4-a716-446655440000"
}
```

Response `200` (baru maupun lanjut):
```json
{
  "data": {
    "session_id": "ss-1",
    "guest_token": "gt-abc123",
    "table": { "nomor_meja": "05" },
    "status": "OPEN",
    "opened_at": "2026-12-13T10:20:00+07:00",
    "orders": [
      {
        "id": "ord-1",
        "nomor_pesanan": "LR-20261213-0006",
        "status": "DIPROSES",
        "status_bayar": "LUNAS",
        "total": 32000
      }
    ]
  }
}
```

Aturan:
- Jika sudah ada sesi `OPEN` untuk meja → pakai ulang (guest token lama tetap).
- Jika tidak ada → buat sesi baru.

### 4.4 `GET /public/sessions/me`

Header: `X-Guest-Token: gt-abc123`

Response `200`:
```json
{
  "data": {
    "session_id": "ss-1",
    "table": { "nomor_meja": "05" },
    "status": "OPEN",
    "bill": {
      "total": 74000,
      "sudah_dibayar": 56000,
      "belum_dibayar": 18000
    },
    "orders": [
      {
        "id": "ord-1",
        "nomor_pesanan": "LR-20261213-0006",
        "status": "DIPROSES",
        "status_bayar": "LUNAS",
        "total": 32000,
        "created_at": "2026-12-13T10:18:00+07:00"
      }
    ]
  }
}
```

### 4.5 `POST /public/orders`

Header wajib:
```text
Idempotency-Key: 8f14e45f-ea4e-4b3c-9a2d-1c2b3a4d5e6f
X-Guest-Token: gt-abc123
```

Request:
```json
{
  "table_token": "550e8400-e29b-41d4-a716-446655440000",
  "items": [
    {
      "menu_item_id": "item-1",
      "qty": 1,
      "variant_option_ids": ["vo-3", "vo-4"],
      "catatan": "tanpa bawang"
    },
    {
      "menu_item_id": "item-4",
      "qty": 2,
      "variant_option_ids": [],
      "catatan": null
    }
  ],
  "metode_bayar": "QRIS",
  "catatan": "pisah sambal"
}
```

Response `201`:
```json
{
  "data": {
    "id": "ord-7",
    "nomor_pesanan": "LR-20261213-0007",
    "status": "MENUNGGU_PEMBAYARAN",
    "status_bayar": "BELUM_BAYAR",
    "metode_bayar": "QRIS",
    "subtotal": 56000,
    "total": 56000,
    "items": [
      {
        "menu_item_id": "item-1",
        "nama": "Nasi Goreng Spesial",
        "harga_satuan": 40000,
        "qty": 1,
        "subtotal": 40000,
        "varian": [
          { "grup": "Level Pedas", "opsi": "Level 3", "tambahan": 0 },
          { "grup": "Tambahan", "opsi": "Telur", "tambahan": 5000 }
        ],
        "catatan": "tanpa bawang"
      },
      {
        "menu_item_id": "item-4",
        "nama": "Es Teh",
        "harga_satuan": 8000,
        "qty": 2,
        "subtotal": 16000,
        "varian": [],
        "catatan": null
      }
    ],
    "payment": {
      "id": "pay-7",
      "metode": "QRIS",
      "status": "BELUM_BAYAR",
      "jumlah": 56000
    },
    "created_at": "2026-12-13T10:21:00+07:00"
  }
}
```

Jika `Idempotency-Key` diulang:
- Status `200`, body sama, header `Idempotent-Replayed: true`.
- Tidak membuat order baru.

Aturan validasi server:

| Aturan | Error |
| --- | --- |
| Sesi `OPEN` & milik meja | `403 FORBIDDEN` |
| Meja `AKTIF` | `409 CONFLICT` (`TABLE_INACTIVE`) |
| Item ada & `tersedia` | `409 CONFLICT` (`ITEM_UNAVAILABLE`) |
| Varian wajib dipilih | `400 VALIDATION_ERROR` |
| `max_pilih` tidak dilampaui | `400 VALIDATION_ERROR` |
| Qty 1–99 | `400 VALIDATION_ERROR` |
| Harga **selalu** dari DB | — |
| Minimal 1 item | `400 VALIDATION_ERROR` |

Error contoh:
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Item tidak tersedia",
    "details": [{ "field": "items[0].menu_item_id", "issue": "Ayam Geprek sedang habis" }]
  }
}
```

### 4.6 `GET /public/orders/:id`

Header: `X-Guest-Token`

Response `200`:
```json
{
  "data": {
    "id": "ord-7",
    "nomor_pesanan": "LR-20261213-0007",
    "table": { "nomor_meja": "05" },
    "status": "MENUNGGU_VERIFIKASI",
    "status_bayar": "MENUNGGU_VERIFIKASI",
    "metode_bayar": "QRIS",
    "total": 56000,
    "items": [
      {
        "nama": "Nasi Goreng Spesial",
        "qty": 1,
        "subtotal": 40000,
        "varian_ringkas": "Level 3, Telur",
        "catatan": "tanpa bawang"
      },
      { "nama": "Es Teh", "qty": 2, "subtotal": 16000, "varian_ringkas": null }
    ],
    "payment": {
      "metode": "QRIS",
      "status": "MENUNGGU_VERIFIKASI",
      "proof": {
        "id": "proof-1",
        "status": "PENDING",
        "uploaded_at": "2026-12-13T10:23:00+07:00"
      }
    },
    "created_at": "2026-12-13T10:21:00+07:00"
  }
}
```

### 4.7 `GET /public/orders/:id/status`

Response ringan untuk polling (fallback realtime):
```json
{
  "data": {
    "status": "DIPROSES",
    "status_bayar": "LUNAS",
    "updated_at": "2026-12-13T10:26:00+07:00",
    "timeline": [
      { "status": "MENUNGGU_PEMBAYARAN", "at": "2026-12-13T10:21:00+07:00" },
      { "status": "MENUNGGU_VERIFIKASI", "at": "2026-12-13T10:23:00+07:00" },
      { "status": "DITERIMA", "at": "2026-12-13T10:25:00+07:00" },
      { "status": "DIPROSES", "at": "2026-12-13T10:26:00+07:00" }
    ]
  }
}
```

### 4.8 `POST /public/orders/:id/payment-proof`

`Content-Type: multipart/form-data`

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `file` | file | ya | JPG/PNG/PDF, maks 2 MB |

Header: `X-Guest-Token`

Response `201`:
```json
{
  "data": {
    "proof": {
      "id": "proof-2",
      "status": "PENDING",
      "uploaded_at": "2026-12-13T10:23:00+07:00"
    },
    "payment": {
      "status": "MENUNGGU_VERIFIKASI"
    },
    "order": {
      "status": "MENUNGGU_VERIFIKASI",
      "status_bayar": "MENUNGGU_VERIFIKASI"
    }
  }
}
```

Efek:
- Bukti tersimpan privat (signed URL).
- Trigger menyinkronkan status order.
- Hanya boleh jika order **belum LUNAS**.
- Jika sebelumnya `DITOLAK`, upload baru mengembalikan ke `MENUNGGU_VERIFIKASI`.

Error:
- `409 CONFLICT` — sudah lunas.
- `400 VALIDATION_ERROR` — file terlalu besar / tipe salah.
- `429 RATE_LIMITED`.

### 4.9 `POST /public/orders/:id/confirm-payment`

Dipakai untuk alur **upload dua tahap** (opsional, file besar): unggah langsung ke storage lalu daftarkan URL.

Request:
```json
{
  "file_url": "payment-proofs/gt-abc123/proof-20261213.jpg"
}
```

Response `200`:
```json
{
  "data": {
    "proof_id": "proof-3",
    "payment_status": "MENUNGGU_VERIFIKASI",
    "order_status": "MENUNGGU_VERIFIKASI"
  }
}
```

> Jika memakai `multipart` (§4.8), endpoint ini **tidak perlu** dipanggil.

### 4.10 `GET /public/orders/:id` — aturan akses

- `X-Guest-Token` harus milik sesi order.
- Guest tidak bisa melihat order sesi lain → `403 FORBIDDEN`.
- Setelah sesi `CLOSED`, guest masih bisa melihat riwayat (read-only) selama 24 jam.

---

## 5. Alur Pelanggan End-to-End (Contoh)

```text
POST /public/sessions            → guest_token
GET  /public/menu                → daftar menu
GET  /public/menu/items/:id      → varian
POST /public/orders              → order + total
POST /public/orders/:id/payment-proof
GET  /public/orders/:id/status   → polling / realtime
GET  /public/sessions/me         → bill
```

Contoh error saat meja nonaktif:
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Meja sedang tidak aktif",
    "details": [{ "field": "table_token", "issue": "Hubungi kasir" }]
  }
}
```

---

## 6. Endpoint Kasir

Semua wajib sesi admin.

### 6.1 `GET /cashier/orders`

Query:
```text
?status=MENUNGGU_VERIFIKASI&status=MENUNGGU_PEMBAYARAN
&date=2026-12-13&page=1&limit=20
```

Response `200`:
```json
{
  "data": [
    {
      "id": "ord-7",
      "nomor_pesanan": "LR-20261213-0007",
      "table": { "nomor_meja": "05" },
      "jumlah_item": 3,
      "total": 56000,
      "metode_bayar": "QRIS",
      "status": "MENUNGGU_VERIFIKASI",
      "status_bayar": "MENUNGGU_VERIFIKASI",
      "bukti_thumb_url": "https://.../signed-thumb.jpg",
      "created_at": "2026-12-13T10:21:00+07:00"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "total_pages": 1,
    "ringkasan": {
      "menunggu_verifikasi": 3,
      "menunggu_bayar": 1,
      "omzet_hari_ini": 1250000
    }
  }
}
```

### 6.2 `GET /cashier/orders/:id`

Response `200`:
```json
{
  "data": {
    "id": "ord-7",
    "nomor_pesanan": "LR-20261213-0007",
    "table": { "nomor_meja": "05" },
    "status": "MENUNGGU_VERIFIKASI",
    "status_bayar": "MENUNGGU_VERIFIKASI",
    "metode_bayar": "QRIS",
    "total": 56000,
    "items": [
      {
        "nama": "Nasi Goreng Spesial",
        "qty": 1,
        "harga_satuan": 40000,
        "subtotal": 40000,
        "varian_ringkas": "Level 3, Telur",
        "catatan": "tanpa bawang"
      },
      { "nama": "Es Teh", "qty": 2, "harga_satuan": 8000, "subtotal": 16000 }
    ],
    "payment": {
      "status": "MENUNGGU_VERIFIKASI",
      "proof": {
        "id": "proof-2",
        "url": "https://.../signed-proof.jpg",
        "uploaded_at": "2026-12-13T10:23:00+07:00"
      }
    }
  }
}
```

> URL bukti memakai **signed URL** berlaku ±5 menit.

### 6.3 `POST /cashier/orders/:id/verify`

Request:
```json
{ "catatan": "Sesuai mutasi 10:24" }
```

Response `200`:
```json
{
  "data": {
    "order_id": "ord-7",
    "status": "DITERIMA",
    "status_bayar": "LUNAS",
    "paid_at": "2026-12-13T10:25:00+07:00",
    "kds_visible": true
  }
}
```

Efek: verifikasi pembayaran → order `DITERIMA` → muncul di KDS.
Idempotensi: verifikasi ulang → `200` tanpa perubahan; jika sudah lunas → `409 CONFLICT`.

### 6.4 `POST /cashier/orders/:id/reject`

Request:
```json
{ "alasan": "Nominal tidak sesuai" }
```

Response `200`:
```json
{
  "data": {
    "order_id": "ord-7",
    "status": "DITOLAK",
    "status_bayar": "DITOLAK",
    "allow_reupload": true
  }
}
```

`alasan` wajib, maks 200 karakter.

### 6.5 `PATCH /cashier/orders/:id/status`

Request:
```json
{ "status": "DISAJIKAN" }
```

Transisi diizinkan (oleh kasir):
| Dari | Ke |
| --- | --- |
| `SIAP` | `DISAJIKAN` |
| `DISAJIKAN` | `SELESAI` |
| `DITERIMA` / `DIPROSES` / `SIAP` | `DIBATALKAN` (dengan alasan) |

Response `200`:
```json
{ "data": { "id": "ord-7", "status": "DISAJIKAN" } }
```

### 6.6 `POST /tables/:id/close`

Menutup sesi meja yang sedang `OPEN`. Boleh diakses `ADMIN` dan `KASIR`.

Response `200`:
```json
{
  "data": {
    "meja": { "id": "table-01", "number": "01" },
    "sesi": { "id": "ses-...", "ditutup_pada": "2026-12-14T04:36:37.704Z" },
    "jumlah_pesanan": 3,
    "belum_lunas": 0,
    "total_belum_lunas": 0,
    "pesan": "Meja 01 ditutup. Pelanggan berikutnya akan memulai sesi baru."
  }
}
```

Jika tidak ada sesi aktif, response tetap `200` dengan `sesi: null`. Pesanan yang belum lunas tetap muncul di antrean kasir. Setelah sesi ditutup, scan QR berikutnya membuat sesi baru; pelanggan baru tidak melihat pesanan, keranjang, atau catatan sesi sebelumnya.

---

## 7. Endpoint KDS

### 7.1 `GET /kds/orders`

Response `200`:
```json
{
  "data": {
    "baru": [
      {
        "id": "ord-7",
        "nomor_pesanan": "LR-20261213-0007",
        "table": { "nomor_meja": "05" },
        "status": "DITERIMA",
        "created_at": "2026-12-13T10:25:00+07:00",
        "menit_berlalu": 6,
        "items": [
          {
            "nama": "Nasi Goreng Spesial",
            "qty": 1,
            "varian_ringkas": "Level 3, Telur",
            "catatan": "tanpa bawang"
          },
          { "nama": "Es Teh", "qty": 2, "varian_ringkas": null }
        ]
      }
    ],
    "diproses": [],
    "siap": []
  }
}
```

Hanya order `LUNAS` dengan status `DITERIMA` / `DIPROSES` / `SIAP`.

### 7.2 `PATCH /kds/orders/:id/status`

Request:
```json
{ "status": "DIPROSES" }
```

Transisi:
| Dari | Ke |
| --- | --- |
| `DITERIMA` | `DIPROSES` |
| `DIPROSES` | `SIAP` |

Response `200`:
```json
{ "data": { "id": "ord-7", "status": "DIPROSES", "updated_at": "2026-12-13T10:26:00+07:00" } }
```

Error transisi tidak valid → `422 BUSINESS_RULE`.

---

## 8. Admin — Kategori

### 8.1 `GET /admin/categories`

Response `200`:
```json
{
  "data": [
    { "id": "cat-1", "nama": "Makanan", "urutan": 1, "is_active": true, "jumlah_item": 3 },
    { "id": "cat-2", "nama": "Minuman", "urutan": 2, "is_active": true, "jumlah_item": 2 }
  ]
}
```

### 8.2 `POST /admin/categories`

Request:
```json
{ "nama": "Dessert", "urutan": 3, "is_active": true }
```

Response `201`:
```json
{ "data": { "id": "cat-3", "nama": "Dessert", "urutan": 3, "is_active": true } }
```

Validasi: `nama` unik (case-insensitive), 1–50 karakter.

### 8.3 `PATCH /admin/categories/:id`

Request (parsial):
```json
{ "nama": "Camilan", "urutan": 4 }
```

Response `200`.

### 8.4 `DELETE /admin/categories/:id`

Response `204`.

Jika masih memiliki item:
```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Kategori masih memiliki 3 item",
    "details": [{ "field": "id", "issue": "Pindahkan atau hapus item terlebih dahulu" }]
  }
}
```

---

## 9. Admin — Menu & Varian

### 9.1 `GET /admin/menu`

Query:
```text
?category_id=cat-1&q=goreng&tersedia=true&page=1&limit=20
```

Response `200`:
```json
{
  "data": [
    {
      "id": "item-1",
      "nama": "Nasi Goreng Spesial",
      "category": { "id": "cat-1", "nama": "Makanan" },
      "harga": 35000,
      "foto_url": "https://.../nasi-goreng.webp",
      "label": ["Best Seller"],
      "tersedia": true,
      "punya_varian": true,
      "jumlah_grup_varian": 2,
      "urutan": 1
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 5, "total_pages": 1 }
}
```

### 9.2 `GET /admin/menu/:id`

Response `200`:
```json
{
  "data": {
    "id": "item-1",
    "category_id": "cat-1",
    "nama": "Nasi Goreng Spesial",
    "deskripsi": "Nasi goreng dengan telur & ayam",
    "harga": 35000,
    "foto_url": "https://.../nasi-goreng.webp",
    "label": ["Best Seller"],
    "tersedia": true,
    "punya_varian": true,
    "urutan": 1,
    "variant_groups": [
      {
        "id": "vg-1",
        "nama_grup": "Level Pedas",
        "wajib_pilih": true,
        "max_pilih": 1,
        "urutan": 1,
        "options": [
          { "id": "vo-1", "nama_opsi": "Level 1", "tambahan_harga": 0, "urutan": 1, "is_active": true }
        ]
      }
    ]
  }
}
```

### 9.3 `POST /admin/menu`

Request:
```json
{
  "category_id": "cat-1",
  "nama": "Nasi Goreng Spesial",
  "deskripsi": "Nasi goreng dengan telur & ayam",
  "harga": 35000,
  "foto_url": "menu-images/nasi-goreng.webp",
  "label": ["Best Seller"],
  "tersedia": true,
  "punya_varian": true,
  "urutan": 1,
  "variant_groups": [
    {
      "nama_grup": "Level Pedas",
      "wajib_pilih": true,
      "max_pilih": 1,
      "urutan": 1,
      "options": [
        { "nama_opsi": "Level 1", "tambahan_harga": 0, "urutan": 1 },
        { "nama_opsi": "Level 3", "tambahan_harga": 0, "urutan": 2 }
      ]
    }
  ]
}
```

Response `201`:
```json
{
  "data": {
    "id": "item-6",
    "nama": "Nasi Goreng Spesial",
    "harga": 35000,
    "punya_varian": true,
    "variant_groups_created": 1
  }
}
```

Validasi:
- `nama` wajib, ≤ 80 karakter.
- `harga` integer ≥ 0.
- `category_id` valid.
- Jika `punya_varian = true` → minimal 1 grup & 1 opsi.
- `max_pilih` ≥ 1 dan ≤ jumlah opsi.

### 9.4 `PATCH /admin/menu/:id`

Body sama seperti POST (parsial). **`variant_groups` bersifat replace-all** bila dikirim:
- Grup/opsi lama dihapus, diganti yang baru (dalam satu transaksi).
- Jika `variant_groups` tidak dikirim → varian tidak berubah.
- Riwayat pesanan tetap aman karena memakai snapshot.

Response `200`:
```json
{ "data": { "id": "item-1", "updated_at": "2026-12-13T11:00:00+07:00" } }
```

### 9.5 `PATCH /admin/menu/:id/availability`

Request:
```json
{ "tersedia": false }
```

Response `200`:
```json
{ "data": { "id": "item-1", "tersedia": false } }
```

Efek langsung ke menu pelanggan (realtime).

### 9.6 `DELETE /admin/menu/:id`

Soft delete (`deleted_at`). Response `204`.
Menu hilang dari daftar & pelanggan, tetapi riwayat order tetap.

### 9.7 `POST /admin/uploads/sign`

Request:
```json
{ "bucket": "menu-images", "filename": "nasi-goreng.webp", "content_type": "image/webp" }
```

Response `200`:
```json
{
  "data": {
    "upload_url": "https://<project>.supabase.co/storage/v1/object/upload/sign/menu-images/...",
    "token": "signed-token",
    "path": "menu-images/nasi-goreng.webp",
    "public_url": "https://.../menu-images/nasi-goreng.webp"
  }
}
```

Aturan:
- Bucket diizinkan: `menu-images`, `branding`.
- `payment-proofs` **tidak** boleh via endpoint ini (hanya server).
- Maks 5 MB; tipe `image/jpeg|png|webp`.

---

## 10. Admin — Meja & QR

### 10.1 `GET /admin/tables`

Response `200`:
```json
{
  "data": [
    {
      "id": "tbl-1",
      "nomor_meja": "01",
      "status": "AKTIF",
      "urutan": 1,
      "token_qr": "550e8400-e29b-41d4-a716-446655440000",
      "url": "https://lentera-resto.com/m/550e8400-e29b-41d4-a716-446655440000",
      "qr_image_url": "https://.../qr/tbl-1.png",
      "sesi_aktif": true
    }
  ],
  "meta": { "total": 8, "aktif": 8 }
}
```

### 10.2 `POST /admin/tables`

Request:
```json
{ "nomor_meja": "09", "urutan": 9 }
```

Response `201`:
```json
{
  "data": {
    "id": "tbl-9",
    "nomor_meja": "09",
    "token_qr": "1b4e28ba-2fa1-11d2-883f-0016d3cca427",
    "url": "https://lentera-resto.com/m/1b4e28ba-..."
  }
}
```

### 10.3 `PATCH /admin/tables/:id`

Request:
```json
{ "nomor_meja": "09A", "status": "NONAKTIF" }
```

Response `200`.

### 10.4 `POST /admin/tables/:id/regenerate`

Response `200`:
```json
{
  "data": {
    "id": "tbl-9",
    "token_qr": "baru-uuid",
    "url": "https://lentera-resto.com/m/baru-uuid"
  }
}
```

QR lama langsung tidak berlaku.

### 10.5 `DELETE /admin/tables/:id`

Soft delete. Response `204`. Ditolak (`409`) jika masih ada sesi `OPEN`.

### 10.6 `GET /admin/tables/:id/qr.png?size=512`

Response `image/png` (opsional; alternatif generate di client).

---

## 11. Admin — Pesanan & Pembayaran

### 11.1 `GET /admin/orders`

Query:
```text
?date_from=2026-12-13&date_to=2026-12-13
&status=DIPROSES&status=SIAP
&status_bayar=LUNAS
&q=LR-20261213
&page=1&limit=20&sort=created_at:desc
```

Response `200`:
```json
{
  "data": [
    {
      "id": "ord-7",
      "nomor_pesanan": "LR-20261213-0007",
      "table": { "nomor_meja": "05" },
      "total": 56000,
      "metode_bayar": "QRIS",
      "status": "DIPROSES",
      "status_bayar": "LUNAS",
      "created_at": "2026-12-13T10:21:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 }
}
```

### 11.2 `GET /admin/orders/:id`

Response `200`:
```json
{
  "data": {
    "id": "ord-7",
    "nomor_pesanan": "LR-20261213-0007",
    "table": { "nomor_meja": "05" },
    "status": "DIPROSES",
    "status_bayar": "LUNAS",
    "metode_bayar": "QRIS",
    "subtotal": 56000,
    "total": 56000,
    "paid_at": "2026-12-13T10:25:00+07:00",
    "items": [
      {
        "nama": "Nasi Goreng Spesial",
        "qty": 1,
        "harga_satuan": 40000,
        "subtotal": 40000,
        "varian_ringkas": "Level 3, Telur",
        "catatan": "tanpa bawang"
      }
    ],
    "timeline": [
      { "status": "MENUNGGU_PEMBAYARAN", "actor": "GUEST", "at": "2026-12-13T10:21:00+07:00" },
      { "status": "MENUNGGU_VERIFIKASI", "actor": "GUEST", "at": "2026-12-13T10:23:00+07:00" },
      { "status": "DITERIMA", "actor": "ADMIN", "at": "2026-12-13T10:25:00+07:00" },
      { "status": "DIPROSES", "actor": "ADMIN", "at": "2026-12-13T10:26:00+07:00" }
    ],
    "print_count": 1,
    "last_printed_at": "2026-12-13T10:26:30+07:00"
  }
}
```

### 11.3 `PATCH /admin/orders/:id/status`

Sama seperti kasir, ditambah kemampuan `DIBATALKAN`:
```json
{ "status": "DIBATALKAN", "alasan": "Pelanggan membatalkan" }
```

### 11.4 `GET /admin/payments`

Query: `?status=MENUNGGU_VERIFIKASI&page=1&limit=20`

Response `200`:
```json
{
  "data": [
    {
      "order_id": "ord-7",
      "nomor_pesanan": "LR-20261213-0007",
      "table": { "nomor_meja": "05" },
      "metode": "QRIS",
      "jumlah": 56000,
      "status": "MENUNGGU_VERIFIKASI",
      "proof": {
        "id": "proof-2",
        "url": "https://.../signed.jpg",
        "uploaded_at": "2026-12-13T10:23:00+07:00"
      }
    }
  ],
  "meta": { "total": 3 }
}
```

### 11.5 `POST /admin/payments/:orderId/verify`

Sama dengan §6.3. Response `200` + efek ke KDS.

### 11.6 `POST /admin/payments/:orderId/reject`

Sama dengan §6.4.

---

## 12. Admin — Laporan

Semua laporan hanya menghitung pesanan **LUNAS** dan memakai zona `Asia/Jakarta`.

### 12.1 `GET /admin/reports/summary?from=2026-12-01&to=2026-12-13`

Response `200`:
```json
{
  "data": {
    "periode": { "from": "2026-12-01", "to": "2026-12-13" },
    "omzet": 1250000,
    "jumlah_pesanan": 42,
    "rata_rata": 29761,
    "metode": {
      "QRIS": { "jumlah": 28, "total": 850000 },
      "CASH": { "jumlah": 14, "total": 400000 }
    }
  }
}
```

### 12.2 `GET /admin/reports/top-menu?from=&to=&limit=10`

```json
{
  "data": [
    { "menu_item_id": "item-1", "nama": "Nasi Goreng Spesial", "qty": 18, "omzet": 630000 },
    { "menu_item_id": "item-4", "nama": "Es Teh", "qty": 31, "omzet": 248000 }
  ]
}
```

### 12.3 `GET /admin/reports/hourly?date=2026-12-13`

```json
{
  "data": [
    { "jam": 10, "jumlah_pesanan": 3 },
    { "jam": 12, "jumlah_pesanan": 8 },
    { "jam": 13, "jumlah_pesanan": 10 }
  ]
}
```

### 12.4 `GET /admin/reports/export?from=&to=&format=xlsx|pdf`

Format default `xlsx`. Response `200` dengan header `Content-Disposition: attachment`:

- `format=xlsx` → `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `format=pdf` → `Content-Type: application/pdf`

Nama file: `laporan-YYYY-MM-DD-YYYY-MM-DD.xlsx` atau `.pdf`.

---

## 13. Admin — Pengaturan & Cetak

### 13.1 `GET /admin/settings`

```json
{
  "data": {
    "nama": "Lentera Resto",
    "logo_url": null,
    "alamat": "Jl. Contoh No. 1",
    "telepon": "0812-3456-7890",
    "jam_buka": "10:00",
    "jam_tutup": "22:00",
    "qris_image_url": "https://.../qris.webp",
    "warna_utama": "#F97316",
    "banner_url": "https://.../banner.webp",
    "footer_struk": "Terima kasih • IG @lenteraresto",
    "default_print_mode": "A4",
    "default_bw": false
  }
}
```

### 13.2 `PATCH /admin/settings`

Body parsial:
```json
{
  "nama": "Lentera Resto",
  "alamat": "Jl. Baru No. 2",
  "footer_struk": "Terima kasih • IG @lenteraresto",
  "default_print_mode": "A4",
  "default_bw": true
}
```

Response `200` dengan data terbaru.

### 13.3 `POST /admin/settings/qris`

`multipart/form-data` field `file` (JPG/PNG/WebP, maks 2 MB).

Response `200`:
```json
{ "data": { "qris_image_url": "https://.../qris-20261213.webp" } }
```

### 13.4 `POST /admin/print/:orderId/log`

Request:
```json
{ "mode": "A4", "bw": true, "is_reprint": false }
```

Response `201`:
```json
{ "data": { "print_log_id": "pl-1", "printed_at": "2026-12-13T10:26:30+07:00" } }
```

Aturan: hanya boleh untuk order `LUNAS`.

---

## 14. Realtime (Supabase Broadcast)

Kanal bersifat **broadcast** dari server (service role); klien tidak membaca tabel langsung.

| Channel | Event | Payload | Subscriber |
| --- | --- | --- | --- |
| `order:{orderId}` | `status_changed` | `{order_id,status,status_bayar,updated_at}` | Pelanggan |
| `session:{sessionId}` | `order_created` | `{order_id,nomor_pesanan,total}` | Pelanggan |
| `session:{sessionId}` | `payment_updated` | `{order_id,status_bayar}` | Pelanggan |
| `cashier:payments` | `proof_uploaded` | `{order_id,nomor_pesanan,table}` | Kasir |
| `kds:orders` | `order_paid` | `{order_id,nomor_pesanan,items}` | KDS |
| `kds:orders` | `order_status` | `{order_id,status}` | KDS |
| `menu:public` | `availability_changed` | `{menu_item_id,tersedia}` | Pelanggan |

Fallback:
- Pelanggan: polling `GET /public/orders/:id/status` tiap 10 detik bila websocket putus.
- KDS: polling `GET /kds/orders` tiap 15 detik.
- Kasir: polling `GET /cashier/orders` tiap 20 detik.

---

## 15. Katalog Kode Bisnis

| `code` | HTTP | Arti |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Payload tidak valid |
| `UNAUTHORIZED` | 401 | Belum login / guest token salah |
| `FORBIDDEN` | 403 | Bukan pemilik sesi / akses ditolak |
| `NOT_FOUND` | 404 | Order/menu/meja tidak ada |
| `TABLE_INACTIVE` | 409 | Meja nonaktif |
| `SESSION_CLOSED` | 409 | Sesi sudah ditutup |
| `ITEM_UNAVAILABLE` | 409 | Item habis |
| `ALREADY_PAID` | 409 | Order sudah lunas |
| `INVALID_TRANSITION` | 422 | Perubahan status tidak diizinkan |
| `PROOF_REQUIRED` | 422 | Bukti belum diunggah |
| `MENU_IN_USE` | 409 | Kategori masih dipakai |
| `TABLE_IN_USE` | 409 | Meja masih punya sesi aktif |
| `RATE_LIMITED` | 429 | Terlalu banyak request |

---

## 16. Keamanan & Catatan Implementasi

1. **Service role hanya di server** — jangan pernah dikirim ke browser.
2. Cookie admin: `httpOnly`, `Secure`, `SameSite=Lax`.
3. Semua mutasi admin diverifikasi sesi + CSRF token (double submit).
4. Signed URL bukti bayar berlaku ±5 menit; jangan simpan URL permanen di client.
5. Upload divalidasi MIME + ukuran di server, bukan hanya ekstensi.
6. Harga & total **selalu dihitung ulang** dari database.
7. Mutasi order memakai transaksi DB (order + items + payment).
8. Idempotency disimpan di tabel `idempotency_keys` dengan TTL 24 jam.
9. Log error tanpa menyimpan data sensitif (password, isi bukti).
10. Rate limit berbasis IP + guest token + user admin.

---

## 17. Contoh Alur Lengkap (curl)

```bash
# 1. buka sesi meja
curl -X POST https://lentera-resto.com/api/v1/public/sessions \
  -H "Content-Type: application/json" \
  -d '{"table_token":"550e8400-e29b-41d4-a716-446655440000"}'

# 2. buat pesanan
curl -X POST https://lentera-resto.com/api/v1/public/orders \
  -H "Content-Type: application/json" \
  -H "X-Guest-Token: gt-abc123" \
  -H "Idempotency-Key: 8f14e45f-ea4e-4b3c-9a2d-1c2b3a4d5e6f" \
  -d '{
    "table_token":"550e8400-e29b-41d4-a716-446655440000",
    "items":[{"menu_item_id":"item-1","qty":1,"variant_option_ids":["vo-3","vo-4"]}],
    "metode_bayar":"QRIS"
  }'

# 3. upload bukti
curl -X POST https://lentera-resto.com/api/v1/public/orders/ord-7/payment-proof \
  -H "X-Guest-Token: gt-abc123" \
  -F "file=@bukti.jpg"

# 4. kasir verifikasi
curl -X POST https://lentera-resto.com/api/v1/cashier/orders/ord-7/verify \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-session=..." \
  -d '{"catatan":"Sesuai mutasi"}'
```

---

## 18. Checklist Implementasi API

- [ ] Middleware auth admin + guest token
- [ ] Endpoint publik menu & sesi
- [ ] Order creation (transaksi + idempotency + hitung server-side)
- [ ] Upload bukti + signed URL
- [ ] Verifikasi / tolak pembayaran
- [ ] KDS list + transisi status
- [ ] CRUD kategori, menu, varian (replace-all)
- [ ] CRUD meja + regenerate QR
- [ ] Laporan summary/top-menu/hourly/export
- [ ] Pengaturan + upload QRIS
- [ ] Print log
- [ ] Broadcast realtime + fallback polling
- [ ] Rate limit & error catalog
- [ ] Uji end-to-end: pesan → bayar → verifikasi → KDS → cetak

---

*Spesifikasi API v1.0 — selaras dengan PRD v1.4, ERD v1.0, dan Wireframe v1.0.*