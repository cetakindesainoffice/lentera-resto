# Struktur Halaman & Wireframe — Lentera Resto

| Field | Keterangan |
| --- | --- |
| Produk | **Lentera Resto** (QR Menu & Self-Order) |
| Versi | 1.0 |
| Tanggal | 13 Desember 2026 |
| Acuan | `PRD-Lentera-Resto.md` v1.4, `ERD-Lentera-Resto.md` v1.0 |
| Platform | Web responsif, mobile-first (pelanggan), desktop/tablet (staf) |

---

## 1. Prinsip Halaman

1. **Pelanggan tanpa hambatan** — tanpa login, tanpa install, maksimal 2 tap dari scan ke menu.
2. **Satu tujuan per layar** — kasir fokus verifikasi, dapur fokus masak, admin fokus kelola.
3. **Konsisten** — warna, radius, tombol, dan istilah status sama di semua area.
4. **Bisa dipakai di perangkat murah** — layout ringan, target sentuh ≥ 44px.
5. **Status selalu terlihat** — pembayaran & pesanan punya indikator jelas.

---

## 2. Peta Halaman (Sitemap)

```text
Lentera Resto
│
├── Pelanggan (publik, via QR)
│   ├── /m/[tableToken]              Menu utama
│   ├── /m/[tableToken]/cart         Keranjang
│   ├── /m/[tableToken]/checkout     Review & metode bayar
│   ├── /m/[tableToken]/pay          QRIS / instruksi cash
│   ├── /m/[tableToken]/status/[id]  Status pesanan
│   └── /m/[tableToken]/bill         Total bill sesi meja
│
├── Kasir (login admin)
│   ├── /kasir                       Antrean pesanan & pembayaran
│   └── /kasir/[orderId]             Detail & verifikasi
│
├── Dapur / KDS (login admin)
│   └── /kds                         Board pesanan realtime
│
├── Admin (login admin)
│   ├── /admin                       Ringkasan hari ini
│   ├── /admin/menu                  Daftar menu
│   ├── /admin/menu/new              Tambah menu
│   ├── /admin/menu/[id]             Edit menu + varian
│   ├── /admin/categories            Kategori
│   ├── /admin/tables                Meja & QR
│   ├── /admin/orders                Semua pesanan
│   ├── /admin/orders/[id]           Detail pesanan
│   ├── /admin/payments              Verifikasi pembayaran
│   ├── /admin/reports               Laporan & analitik
│   └── /admin/settings              Profil, QRIS, tampilan, footer
│
├── Cetak (login admin)
│   └── /print/[orderId]             Struk A4 / 80mm / BW
│
└── /admin/login                     Login satu admin
```

---

## 3. Routing & Akses

| Route | Akses | Tujuan | Catatan |
| --- | --- | --- | --- |
| `/m/[tableToken]` | Publik | Menu & mulai sesi | Token tidak valid → 404 ramah |
| `/m/[tableToken]/cart` | Publik (sesi) | Keranjang | Butuh `guest_token` |
| `/m/[tableToken]/checkout` | Publik (sesi) | Review pesanan | |
| `/m/[tableToken]/pay` | Publik (sesi) | Pembayaran | QRIS upload bukti |
| `/m/[tableToken]/status/[id]` | Publik (sesi) | Status | Hanya order milik sesi |
| `/m/[tableToken]/bill` | Publik (sesi) | Bill sesi | Semua order sesi |
| `/admin/login` | Publik | Login | Redirect jika sudah login |
| `/kasir`, `/kds`, `/admin/*`, `/print/*` | Admin | Operasional | Middleware cek sesi |
| `/admin/*` | Admin | Pengelolaan | |

Middleware:
```text
Jika route staf & belum login  → /admin/login?next=<path>
Jika /admin/login & sudah login → /admin
Jika token meja tidak valid      → /404 (pesan "QR tidak dikenali")
```

---

## 4. Design Token Ringkas

| Token | Nilai |
| --- | --- |
| `--color-primary` | `#F97316` |
| `--color-ink` | `#3F2D23` |
| `--color-bg` | `#FFF8F0` |
| `--color-success` | `#16A34A` |
| `--color-danger` | `#DC2626` |
| `--radius-card` | `16px` |
| `--radius-btn` | `12px` |
| `--shadow-card` | `0 6px 20px rgba(63,45,35,.08)` |
| `--font-heading` | Plus Jakarta Sans / Poppins |
| `--font-body` | Inter / system-ui |
| Touch target | minimal 44×44px |

---

## 5. Area Pelanggan (Mobile-first, 390px)

### 5.1 Layout Global

```text
┌───────────────────────────────────┐
│ Header sticky                     │  ← nama resto + ikon status
├───────────────────────────────────┤
│                                   │
│           KONTEN SCROLL           │
│                                   │
├───────────────────────────────────┤
│ [Menu]   [Keranjang]   [Pesanan]  │  ← bottom nav (jika perlu)
└───────────────────────────────────┘
```

- Header menampilkan **Meja 05** dan indikator sesi aktif.
- Keranjang selalu bisa diakses lewat **floating bar** saat ada item.
- Tanpa drawer/menu tersembunyi; semua fitur utama terlihat.

### 5.2 Halaman Menu — `/m/[tableToken]`

```text
┌───────────────────────────────────┐
│ Lentera Resto            🔔  🛒 2  │
├───────────────────────────────────┤
│ ╔═══════════════════════════════╗ │
│ ║   [ BANNER PROMO / FOTO ]     ║ │
│ ║   Selamat datang di           ║ │
│ ║   Lentera Resto               ║ │
│ ║   Silakan pilih menu favorit  ║ │
│ ╚═══════════════════════════════╝ │
│                                   │
│  Meja 05 · Sesi aktif             │
│  🔍 Cari menu...                  │
│                                   │
│ [Semua] [Makanan] [Minuman] [Dessert] │ ← sticky, scroll horizontal
│ ───────────────────────────────── │
│ Makanan                           │
│ ┌─────────────┐ ┌─────────────┐   │
│ │ [  FOTO  ]  │ │ [  FOTO  ]  │   │
│ │ Nasi Goreng │ │ Mie Ayam    │   │
│ │ Spesial     │ │             │   │
│ │ Rp 35.000   │ │ Rp 25.000   │   │
│ │ ★Best  🌶   │ │             │   │
│ │         ⊕   │ │         ⊕   │   │
│ └─────────────┘ └─────────────┘   │
│                                   │
│ ┌─────────────┐ ┌─────────────┐   │
│ │ [  FOTO  ]  │ │ [FOTO HABIS]│   │
│ │ Ayam Geprek │ │ Es Kopi Susu│   │
│ │ Rp 28.000   │ │ Rp 22.000   │   │
│ │ 🌶  ⊕       │ │   HABIS     │   │
│ └─────────────┘ └─────────────┘   │
│                                   │
├───────────────────────────────────┤
│ 🛒 2 item · Rp 43.000   [Lihat >] │ ← floating cart bar
└───────────────────────────────────┘
```

Perilaku:
- Kartu 2 kolom di HP, 3–4 kolom di tablet/desktop.
- Item habis: foto `grayscale`, overlay **HABIS**, tombol `⊕` nonaktif.
- Tap kartu → bottom sheet detail.
- Kategori sticky di bawah header saat scroll.
- Pull-to-refresh opsional; data realtime via subscription.

State:
| State | Tampilan |
| --- | --- |
| Loading | Skeleton kartu (6 placeholder) |
| Empty | Ilustrasi + "Menu belum tersedia" |
| Error | "Gagal memuat menu" + tombol **Coba lagi** |
| Token invalid | "QR tidak dikenali. Silakan hubungi pelayan." |

### 5.3 Detail Item (Bottom Sheet)

```text
▒▒▒▒▒▒▒▒▒▒ (overlay gelap) ▒▒▒▒▒▒▒▒▒▒
┌───────────────────────────────────┐
│              ─────                │  ← drag handle
│ ┌───────────────────────────────┐ │
│ │        [ FOTO BESAR 4:3 ]     │ │
│ └───────────────────────────────┘ │
│ Nasi Goreng Spesial        ★Best  │
│ 🌶 Pedas                          │
│ Rp 35.000                         │
│                                   │
│ Nasi goreng dengan telur & ayam.  │
│                                   │
│ Level Pedas *                     │
│ ( 1 ) ( 2 ) ( 3 ) ( 4 ) ( 5 )     │
│                                   │
│ Tambahan (opsional, maks 3)       │
│ [✓] Telur      +Rp 5.000          │
│ [ ] Keju       +Rp 7.000          │
│                                   │
│ Catatan                           │
│ ┌───────────────────────────────┐ │
│ │ mis. tanpa bawang             │ │
│ └───────────────────────────────┘ │
│                                   │
│ ┌────┐ ┌────────┐ ┌────────────┐ │
│ │ –  │ │   1    │ │     +      │ │
│ └────┘ └────────┘ └────────────┘ │
│                                   │
│ [      Tambah · Rp 35.000       ] │
└───────────────────────────────────┘
```

Aturan:
- Varian wajib belum dipilih → tombol tambah disabled + hint "Pilih level pedas".
- Harga tombol = (harga dasar + varian) × qty, update langsung.
- Menu tanpa varian → bagian varian disembunyikan.
- Sukses tambah → sheet menutup + toast "Ditambahkan ke keranjang" + animasi badge.

### 5.4 Keranjang — `/m/[tableToken]/cart`

```text
┌───────────────────────────────────┐
│ ←  Keranjang            Meja 05   │
├───────────────────────────────────┤
│ ┌───────────────────────────────┐ │
│ │ [foto] Nasi Goreng Spesial    │ │
│ │        Level 3 · Telur        │ │
│ │        Rp 40.000              │ │
│ │        [–] 1 [+]   🗑          │ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ [foto] Es Teh                 │ │
│ │        Rp 8.000               │ │
│ │        [–] 2 [+]   🗑          │ │
│ └───────────────────────────────┘ │
│                                   │
│ Catatan pesanan (opsional)        │
│ ┌───────────────────────────────┐ │
│ │                               │ │
│ └───────────────────────────────┘ │
│                                   │
│ ───────────────────────────────── │
│ Subtotal                Rp 56.000 │
│ Total                   Rp 56.000 │
│ (tanpa pajak & service)           │
├───────────────────────────────────┤
│ [   Lanjut ke Pembayaran  >     ] │
└───────────────────────────────────┘
```

- Tombol `–` pada qty 1 → hapus item (dengan konfirmasi kecil).
- Keranjang kosong: ilustrasi + tombol **Lihat Menu**.
- Data keranjang persist di `localStorage` per `guest_token`.

### 5.5 Checkout — `/m/[tableToken]/checkout`

```text
┌───────────────────────────────────┐
│ ←  Konfirmasi Pesanan   Meja 05   │
├───────────────────────────────────┤
│ Pesanan Anda                      │
│ ┌───────────────────────────────┐ │
│ │ Nasi Goreng Spesial           │ │
│ │ Level 3 · Telur      1× 40.000│ │
│ │ Es Teh               2× 16.000│ │
│ └───────────────────────────────┘ │
│                                   │
│ Subtotal                Rp 56.000 │
│ Total                   Rp 56.000 │
│                                   │
│ Metode Pembayaran                 │
│ ┌───────────────────────────────┐ │
│ │ (•) QRIS                      │ │
│ │     Scan & upload bukti       │ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ ( ) Tunai ke Kasir            │ │
│ │     Bayar di meja kasir       │ │
│ └───────────────────────────────┘ │
│                                   │
│ ℹ Pesanan diproses setelah       │
│   pembayaran diverifikasi.        │
├───────────────────────────────────┤
│ [   Konfirmasi & Lanjut Bayar   ] │
└───────────────────────────────────┘
```

Alur:
1. Tap **Konfirmasi & Lanjut** → buat order (`MENUNGGU_PEMBAYARAN`) → buka `/pay`.
2. Jika gagal → tampilkan error, jangan kosongkan keranjang.

### 5.6 Pembayaran QRIS — `/m/[tableToken]/pay`

```text
┌───────────────────────────────────┐
│ ←  Pembayaran            Meja 05  │
├───────────────────────────────────┤
│ Nomor Pesanan                     │
│ LR-20261213-0007                  │
│                                   │
│ Total yang harus dibayar          │
│ ╔═══════════════════════════════╗ │
│ ║        Rp 56.000              ║ │
│ ╚═══════════════════════════════╝ │
│                                   │
│ ┌───────────────────────────────┐ │
│ │                               │ │
│ │        [ GAMBAR QRIS ]        │ │
│ │          (besar)              │ │
│ │                               │ │
│ └───────────────────────────────┘ │
│ 1. Buka m-banking / e-wallet      │
│ 2. Scan QR di atas                │
│ 3. Bayar sesuai nominal           │
│ 4. Upload bukti di bawah          │
│                                   │
│ Bukti Pembayaran *                │
│ ┌───────────────────────────────┐ │
│ │  📤  Upload screenshot / PDF  │ │
│ │      (maks 2 MB)              │ │
│ └───────────────────────────────┘ │
│                                   │
│ [   Saya Sudah Bayar  →         ] │ ← disabled sebelum upload
└───────────────────────────────────┘
```

Setelah submit:

```text
┌───────────────────────────────────┐
│           ⏳                      │
│   Menunggu Verifikasi             │
│                                   │
│   Bukti sudah dikirim. Kasir      │
│   akan memeriksa pembayaran Anda. │
│                                   │
│   Nomor: LR-20261213-0007         │
│   Total: Rp 56.000                │
│                                   │
│   [ Lihat Status Pesanan ]        │
└───────────────────────────────────┘
```

### 5.7 Pembayaran Tunai — `/m/[tableToken]/pay`

```text
┌───────────────────────────────────┐
│ ←  Pembayaran Tunai      Meja 05  │
├───────────────────────────────────┤
│ Nomor Pesanan                     │
│ LR-20261213-0007                  │
│                                   │
│ Total: Rp 56.000                  │
│                                   │
│ ┌───────────────────────────────┐ │
│ │  💵 Silakan bayar ke kasir    │ │
│ │                               │ │
│ │  Tunjukkan nomor pesanan      │ │
│ │  di atas kepada kasir.        │ │
│ └───────────────────────────────┘ │
│                                   │
│ Status: Menunggu Pembayaran       │
│                                   │
│ [ Lihat Status Pesanan ]          │
└───────────────────────────────────┘
```

Kasir menandai **Lunas** → status pelanggan berubah otomatis.

### 5.8 Status Pesanan — `/m/[tableToken]/status/[id]`

```text
┌───────────────────────────────────┐
│ ←  Status Pesanan        Meja 05  │
├───────────────────────────────────┤
│ LR-20261213-0007     Rp 56.000    │
│                                   │
│ ● Menunggu Pembayaran      10:21  │
│ │                                 │
│ ● Menunggu Verifikasi      10:23  │
│ │                                 │
│ ● Diterima                 10:25  │
│ │                                 │
│ ● Diproses                 10:26  │
│ │                                 │
│ ○ Siap                            │
│ │                                 │
│ ○ Disajikan                       │
│ │                                 │
│ ○ Selesai                         │
│                                   │
│ [ Lihat Detail Pesanan  ▾ ]       │
└───────────────────────────────────┘
```

State khusus:
- **Ditolak**: banner merah "Bukti pembayaran tidak valid" + tombol **Upload Ulang** → `/pay`.
- **Dibatalkan**: banner abu "Pesanan dibatalkan".
- Update realtime; tanpa tombol refresh.

### 5.9 Bill Sesi — `/m/[tableToken]/bill`

```text
┌───────────────────────────────────┐
│ ←  Bill Meja 05                   │
├───────────────────────────────────┤
│ Pesanan dalam sesi ini            │
│ ┌───────────────────────────────┐ │
│ │ LR-...0007  Rp 56.000  Lunas  │ │
│ │ LR-...0011  Rp 18.000  Proses │ │
│ └───────────────────────────────┘ │
│                                   │
│ Total bill           Rp 74.000    │
│ Sudah dibayar        Rp 56.000    │
│ Belum dibayar        Rp 18.000    │
│                                   │
│ [ + Tambah Pesanan ]              │
└───────────────────────────────────┘
```

---

## 6. Area Kasir (Desktop / Tablet)

### 6.1 Layout

```text
┌────────────┬──────────────────────────────────────────────┐
│  LENTERA   │  Kasir — Antrean Pesanan           👤 Admin  │
│  RESTO     │──────────────────────────────────────────────│
│            │  ┌──────────┐ ┌──────────┐ ┌──────────────┐ │
│  ▸ Kasir   │  │Menunggu  │ │Menunggu  │ │ Omzet hari   │ │
│  ▸ Dapur   │  │Verifikasi│ │Bayar     │ │ Rp 1.250.000 │ │
│  ▸ Admin   │  │    3     │ │    1     │ │              │ │
│            │  └──────────┘ └──────────┘ └──────────────┘ │
│            │                                              │
│            │ [Verifikasi] [Belum Bayar] [Semua]           │
│            │                                              │
│            │ ┌──────────────────────────────────────────┐ │
│            │ │ LR-...0007 · Meja 05 · 10:23             │ │
│            │ │ 3 item · Rp 56.000 · QRIS                │ │
│            │ │ [bukti]  [ Verifikasi ]                  │ │
│            │ └──────────────────────────────────────────┘ │
│            │ ┌──────────────────────────────────────────┐ │
│            │ │ LR-...0008 · Meja 02 · 10:25             │ │
│            │ │ 2 item · Rp 32.000 · Tunai               │ │
│            │ │          [ Tandai Lunas ]                │ │
│            │ └──────────────────────────────────────────┘ │
└────────────┴──────────────────────────────────────────────┘
```

### 6.2 Antrean — `/kasir`

Elemen:
- **Kartu statistik**: Menunggu Verifikasi, Menunggu Bayar, Omzet hari ini.
- **Tab filter**: Verifikasi / Belum Bayar / Semua.
- **Daftar kartu pesanan**: nomor, meja, waktu, jumlah item, total, metode, thumbnail bukti.
- **Urutkan**: terbaru dulu; opsi "terlama dulu" untuk mengejar antrean.
- Badge jumlah antrean di sidebar.
- Suara notifikasi saat ada bukti baru (opsional).

State:
| State | Tampilan |
| --- | --- |
| Loading | Skeleton 3 kartu |
| Empty | "Tidak ada pesanan menunggu" + ikon centang |
| Error | Banner + tombol muat ulang |

### 6.3 Detail & Verifikasi — `/kasir/[orderId]`

```text
┌──────────────────────────────────────────────────────────┐
│ ←  LR-20261213-0007 · Meja 05                            │
├──────────────────────────┬───────────────────────────────┤
│ Detail Pesanan           │ Bukti Pembayaran              │
│                          │ ┌───────────────────────────┐ │
│ Nasi Goreng Spesial      │ │                           │ │
│  Level 3 · Telur   1×40k │ │     [ PREVIEW BUKTI ]     │ │
│ Es Teh             2×16k │ │                           │ │
│                          │ └───────────────────────────┘ │
│ Subtotal       Rp 56.000 │ [ Buka ukuran penuh ]         │
│ Total          Rp 56.000 │                               │
│ Metode         QRIS      │ Diunggah 10:23                │
│ Status         Menunggu  │                               │
│                          │ [ Tolak ]  [ Tandai Lunas ]   │
└──────────────────────────┴───────────────────────────────┘
```

Aksi:
- **Tandai Lunas** → konfirmasi → status order `DITERIMA` → masuk KDS → tampil dialog **Cetak Struk**.
- **Tolak** → isi alasan singkat → order `DITOLAK` → pelanggan bisa upload ulang.
- Setelah lunas: tombol **Cetak Struk** (A4 / 80mm / hemat tinta) + **Lihat di KDS**.

Konfirmasi cetak:

```text
┌─────────────────────────────┐
│ Pembayaran LUNAS            │
│                             │
│ Cetak struk sekarang?       │
│                             │
│ Mode:  [ A4 ▾ ]  [x] Hitam  │
│        putih (hemat tinta)  │
│                             │
│ [ Nanti ]   [ Cetak Struk ] │
└─────────────────────────────┘
```

---

## 7. Area Dapur — KDS (Tablet Landscape)

### 7.1 Layout Board — `/kds`

```text
┌──────────────────────────────────────────────────────────────────────┐
│ LENTERA RESTO · DAPUR     🔌 Online   🔔 Suara ON      🕐 10:31      │
├───────────────────┬───────────────────────┬──────────────────────────┤
│ BARU (3)          │ DIPROSES (2)          │ SIAP (1)                 │
│───────────────────│───────────────────────│──────────────────────────│
│ ┌───────────────┐ │ ┌───────────────────┐ │ ┌──────────────────────┐ │
│ │ LR-...0007    │ │ │ LR-...0005        │ │ │ LR-...0004           │ │
│ │ Meja 05  10:25│ │ │ Meja 02  10:18    │ │ │ Meja 08  10:12       │ │
│ │ ⏱ 6 mnt       │ │ │ ⏱ 13 mnt          │ │ │ ⏱ 19 mnt             │ │
│ │───────────────│ │ │───────────────────│ │ │──────────────────────│ │
│ │ 1× Nasi Goreng│ │ │ 2× Mie Ayam       │ │ │ 1× Ayam Geprek       │ │
│ │   Level 3     │ │ │   tanpa mie       │ │ │   Level 5            │ │
│ │   + Telur     │ │ │ 1× Es Teh         │ │ │ 2× Es Teh            │ │
│ │ 2× Es Teh     │ │ │                   │ │ │                      │ │
│ │ 📝 tanpa bawang│ │ │                   │ │ │                      │ │
│ │───────────────│ │ │───────────────────│ │ │──────────────────────│ │
│ │ [  MULAI  ]   │ │ │ [   SIAP   ]      │ │ │ [ DISAJIKAN ]        │ │
│ └───────────────┘ │ └───────────────────┘ │ └──────────────────────┘ │
│ ┌───────────────┐ │                       │                          │
│ │ LR-...0008    │ │                       │                          │
│ │ Meja 01  10:29│ │                       │                          │
│ │ ⏱ 2 mnt       │ │                       │                          │
│ │ ...           │ │                       │                          │
│ └───────────────┘ │                       │                          │
└───────────────────┴───────────────────────┴──────────────────────────┘
```

Detail:
- **Tema gelap** (`#1C1917`) agar nyaman dipandang di dapur.
- 3 kolom tetap; scroll vertikal per kolom.
- Kartu pesanan berisi: nomor, meja, waktu masuk, **timer**, item + qty, varian, catatan (highlight kuning).
- Timer berubah warna: hijau (< 5 mnt), kuning (5–15), merah (> 15).
- Tombol aksi besar (min. 48px).
- Hanya pesanan `LUNAS`/`DITERIMA` yang muncul.
- Notifikasi: bunyi + kartu baru berkedip 2 detik.
- Indikator koneksi realtime; jika putus → tombol **Muat Ulang** + polling otomatis.

State:
| State | Tampilan |
| --- | --- |
| Loading | 3 skeleton kolom |
| Kosong | "Belum ada pesanan" per kolom |
| Offline | Banner kuning "Koneksi terputus — mencoba ulang..." |
| Error | Banner merah + retry |

Aksi:
- **MULAI** → `DITERIMA` → `DIPROSES`.
- **SIAP** → `SIAP`.
- **DISAJIKAN** → `DISAJIKAN` (oleh kasir/dapur).
- Selesai → `SELESAI` (kasir/admin).

---

## 8. Area Admin (Desktop)

### 8.1 Layout Global

```text
┌────────────┬─────────────────────────────────────────────────────────┐
│  LENTERA   │  Dashboard                                   👤 Admin ▾   │
│  RESTO     │─────────────────────────────────────────────────────────│
│            │                                                         │
│  ▸ Dashboard│                  KONTEN HALAMAN                        │
│  ▸ Menu    │                                                         │
│  ▸ Kategori│                                                         │
│  ▸ Meja    │                                                         │
│  ▸ Pesanan │                                                         │
│  ▸ Bayar   │                                                         │
│  ▸ Laporan │                                                         │
│  ▸ Cetak   │                                                         │
│  ▸ Pengaturan│                                                       │
│            │                                                         │
│  [ Kasir ] │                                                         │
│  [ Dapur ] │                                                         │
└────────────┴─────────────────────────────────────────────────────────┘
```

- Sidebar gelap, item aktif berwarna amber.
- Topbar: breadcrumb + nama admin + logout.
- Mobile: sidebar jadi drawer.

### 8.2 Dashboard — `/admin`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Ringkasan Hari Ini                      📅 13 Des 2026   [Refresh]│
├──────────────┬──────────────┬──────────────┬────────────────────┤
│ Omzet        │ Pesanan      │ Menunggu     │ Item Habis         │
│ Rp 1.250.000 │ 42           │ Verifikasi 3 │ 2                  │
│ ↑ 12%        │ Lunas        │              │                    │
├──────────────┴──────────────┴──────────────┴────────────────────┤
│ Aksi Cepat                                                       │
│ [ + Menu ]  [ + Meja ]  [ Verifikasi Bayar ]  [ Laporan ]        │
├──────────────────────────────────────────────────────────────────┤
│ Pesanan Terbaru                                                  │
│ ┌──────────────────────────────────────────────────────────────┐ │
│ │ No          Meja  Total      Metode  Status        Waktu     │ │
│ │ LR-...0007  05    Rp 56.000  QRIS    Menunggu      10:23     │ │
│ │ LR-...0006  02    Rp 32.000  Tunai   Diproses     10:18     │ │
│ │ LR-...0005  08    Rp 41.000  QRIS    Lunas        10:12     │ │
│ └──────────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────────┤
│ Menu Terlaris Hari Ini                                           │
│ 1. Nasi Goreng Spesial    18×   Rp 630.000                       │
│ 2. Es Teh                 31×   Rp 248.000                       │
│ 3. Mie Ayam               12×   Rp 300.000                       │
└──────────────────────────────────────────────────────────────────┘
```

### 8.3 Daftar Menu — `/admin/menu`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Menu                              [ 🔍 Cari ]  [ + Tambah Menu ] │
│ Filter: [Semua Kategori ▾]  [Semua Status ▾]                     │
├─────┬────────────────────┬──────────┬──────────┬────────┬───────┤
│ Foto│ Nama               │ Kategori │ Harga    │ Status │ Aksi  │
├─────┼────────────────────┼──────────┼──────────┼────────┼───────┤
│ 🖼  │ Nasi Goreng Spesial│ Makanan  │ 35.000   │ ● Tersedia │ ✏ 🗑 │
│ 🖼  │ Mie Ayam           │ Makanan  │ 25.000   │ ● Tersedia │ ✏ 🗑 │
│ 🖼  │ Ayam Geprek        │ Makanan  │ 28.000   │ ○ Habis    │ ✏ 🗑 │
│ 🖼  │ Es Teh             │ Minuman  │ 8.000    │ ● Tersedia │ ✏ 🗑 │
│ 🖼  │ Es Kopi Susu       │ Minuman  │ 22.000   │ ● Tersedia │ ✏ 🗑 │
└─────┴────────────────────┴──────────┴──────────┴────────┴───────┘
```

- Toggle status langsung di daftar (satu klik).
- Hapus = soft delete + konfirmasi.
- Klik nama → halaman edit.
- Drag handle untuk urutan (opsional).

### 8.4 Form Menu — `/admin/menu/new` & `/admin/menu/[id]`

```text
┌─────────────────────────────────────────────┬─────────────────────┐
│ Detail Menu                                 │ Preview Kartu       │
│                                             │ ┌─────────────────┐ │
│ Nama *                                      │ │ [   FOTO   ]    │ │
│ ┌─────────────────────────────────────────┐ │ │ Nama Menu       │ │
│ │ Nasi Goreng Spesial                     │ │ │ Rp 35.000       │ │
│ └─────────────────────────────────────────┘ │ └─────────────────┘ │
│                                             │                     │
│ Kategori *          Harga *                 │                     │
│ [Makanan ▾]         [ 35000 ]               │                     │
│                                             │                     │
│ Deskripsi                                   │                     │
│ ┌─────────────────────────────────────────┐ │                     │
│ │ Nasi goreng dengan telur & ayam         │ │                     │
│ └─────────────────────────────────────────┘ │                     │
│                                             │                     │
│ Foto                                        │                     │
│ ┌─────────────────────────────────────────┐ │                     │
│ │  📤 Upload (1200×900, 4:3)              │ │                     │
│ └─────────────────────────────────────────┘ │                     │
│                                             │                     │
│ Label                                       │                     │
│ [x] Best Seller   [ ] Pedas   [ ] Baru      │                     │
│                                             │                     │
│ ☑ Tersedia                                  │                     │
│ ☑ Menu ini memiliki varian                  │                     │
│                                             │                     │
│ ── Varian ───────────────────────────────   │                     │
│ ┌─────────────────────────────────────────┐ │                     │
│ │ Level Pedas          [wajib] [max 1] 🗑 │ │                     │
│ │   • Level 1  +0                         │ │                     │
│ │   • Level 2  +0        [ + Opsi ]       │ │                     │
│ │ Tambahan             [opsional] [max 3] │ │                     │
│ │   • Telur    +5.000                     │ │                     │
│ │   • Keju     +7.000                     │ │                     │
│ └─────────────────────────────────────────┘ │                     │
│                                [ + Grup Varian ]                    │
├─────────────────────────────────────────────┴─────────────────────┤
│                              [ Batal ]   [ Simpan Menu ]          │
└───────────────────────────────────────────────────────────────────┘
```

Validasi:
- Nama, kategori, harga wajib.
- Harga ≥ 0.
- Jika `punya_varian`, minimal 1 grup & 1 opsi.
- Upload foto opsional; fallback placeholder.

### 8.5 Kategori — `/admin/categories`

```text
┌──────────────────────────────────────────────────────────┐
│ Kategori                              [ + Tambah ]       │
├────┬──────────────┬─────────────┬──────────┬─────────────┤
│ ⇅  │ Nama         │ Jumlah Item │ Aktif    │ Aksi        │
├────┼──────────────┼─────────────┼──────────┼─────────────┤
│ ⋮  │ Makanan      │ 3           │ ●        │ ✏ 🗑        │
│ ⋮  │ Minuman      │ 2           │ ●        │ ✏ 🗑        │
│ ⋮  │ Dessert      │ 0           │ ○        │ ✏ 🗑        │
└────┴──────────────┴─────────────┴──────────┴─────────────┘
```

Hapus kategori yang masih punya item → ditolak dengan pesan jelas.

### 8.6 Meja & QR — `/admin/tables`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Meja & QR                              [ + Tambah Meja ]         │
│ Total: 8 meja · Aktif: 8                                         │
├───────────────┬───────────────┬───────────────┬─────────────────┤
│ ┌───────────┐ │ ┌───────────┐ │ ┌───────────┐ │ ┌───────────┐   │
│ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │   │
│ │ ▓ QR 01 ▓ │ │ │ ▓ QR 02 ▓ │ │ │ ▓ QR 03 ▓ │ │ │ ▓ QR 04 ▓ │   │
│ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │ │ │ ▓▓▓▓▓▓▓▓ │   │
│ │ Meja 01   │ │ │ Meja 02   │ │ │ Meja 03   │ │ │ Meja 04   │   │
│ │ ● Aktif   │ │ │ ● Aktif   │ │ │ ● Aktif   │ │ │ ● Aktif   │   │
│ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│   │
│ └───────────┘ │ └───────────┘ │ └───────────┘ │ └───────────┘   │
│ ┌───────────┐ │ ┌───────────┐ │ ┌───────────┐ │ ┌───────────┐   │
│ │ ▓ QR 05 ▓ │ │ │ ▓ QR 06 ▓ │ │ │ ▓ QR 07 ▓ │ │ │ ▓ QR 08 ▓ │   │
│ │ Meja 05   │ │ │ Meja 06   │ │ │ Meja 07   │ │ │ Meja 08   │   │
│ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│ │ │ [⬇][🔄][🗑]│   │
│ └───────────┘ │ └───────────┘ │ └───────────┘ │ └───────────┘   │
└───────────────┴───────────────┴───────────────┴─────────────────┘
```

Modal QR:

```text
┌─────────────────────────────┐
│ Meja 05                  ✕  │
│ ┌─────────────────────────┐ │
│ │      [ QR BESAR ]       │ │
│ │                         │ │
│ └─────────────────────────┘ │
│ lentera-resto.com/m/xxxx    │
│                             │
│ [ Unduh PNG ] [ Cetak QR ]  │
│ [ Regenerate Token ]        │
└─────────────────────────────┘
```

Aturan:
- **Tambah meja** → input nomor → QR otomatis dibuat.
- **Regenerate** → token lama tidak berlaku; konfirmasi dulu.
- **Hapus** → soft delete; meja hilang dari daftar & QR mati.
- Bisa cetak semua QR dalam 1 lembar (opsional).

### 8.7 Pesanan — `/admin/orders`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Pesanan                                                          │
│ [📅 Hari ini ▾] [Status ▾] [Pembayaran ▾] [ 🔍 Cari no/meja ]    │
├────────────┬──────┬─────────┬────────┬────────────┬─────────────┤
│ No         │ Meja │ Total   │ Metode │ Bayar      │ Status      │
├────────────┼──────┼─────────┼────────┼────────────┼─────────────┤
│ LR-...0007 │ 05   │ 56.000  │ QRIS   │ ● Lunas    │ Diproses    │
│ LR-...0006 │ 02   │ 32.000  │ Tunai  │ ● Lunas    │ Siap        │
│ LR-...0005 │ 08   │ 41.000  │ QRIS   │ ○ Menunggu │ Menunggu    │
└────────────┴──────┴─────────┴────────┴────────────┴─────────────┘
```

Klik baris → detail:

```text
┌──────────────────────────────────────────────────────────┐
│ LR-20261213-0007 · Meja 05              [ Cetak Struk ]  │
├────────────────────────────┬─────────────────────────────┤
│ Item                       │ Timeline                    │
│ 1× Nasi Goreng (Lvl 3)     │ 10:21 Dibuat                │
│ 2× Es Teh                  │ 10:23 Menunggu Verifikasi   │
│                            │ 10:25 Diterima              │
│ Total        Rp 56.000     │ 10:26 Diproses              │
│ Metode       QRIS          │ 10:31 Siap                  │
│ Bayar        Lunas         │                             │
│                            │ [ Ubah Status ▾ ]           │
└────────────────────────────┴─────────────────────────────┘
```

### 8.8 Verifikasi Pembayaran — `/admin/payments`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Verifikasi Pembayaran                 Menunggu: 3               │
├──────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────┐   │
│ │ LR-...0007 · Meja 05 · QRIS · Rp 56.000 · 10:23            │   │
│ │ ┌────────┐  Bukti: screenshot_1023.jpg                     │   │
│ │ │[bukti] │  [ Lihat penuh ]                                │   │
│ │ └────────┘  [ Tolak ]              [ Tandai Lunas ]        │   │
│ └────────────────────────────────────────────────────────────┘   │
│ ┌────────────────────────────────────────────────────────────┐   │
│ │ LR-...0008 · Meja 02 · Tunai · Rp 32.000 · 10:25           │   │
│ │ (tanpa bukti — konfirmasi uang diterima)                   │   │
│ │ [ Tandai Lunas ]                                           │   │
│ └────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

### 8.9 Laporan — `/admin/reports`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Laporan & Analitik        [ Hari ini ▾ ] [ 13 Des – 13 Des ]     │
├──────────────────────────────────────────────────────────────────┤
│ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐         │
│ │ Omzet     │ │ Pesanan   │ │ Rata-rata │ │ QRIS/Cash │         │
│ │ 1.250.000 │ │ 42        │ │ 29.761    │ │ 68% / 32% │         │
│ └───────────┘ └───────────┘ └───────────┘ └───────────┘         │
│                                                                  │
│ Omzet per Hari                                                   │
│  ▁ ▂ ▃ ▅ ▆ ▄ █ ▇ ▅ ▃ ▂ ▁                                        │
│                                                                  │
│ ┌────────────────────────────┐ ┌───────────────────────────────┐ │
│ │ Menu Terlaris              │ │ Jam Sibuk                     │ │
│ │ 1. Nasi Goreng   18×       │ │ 12:00 ████████                │ │
│ │ 2. Es Teh        31×       │ │ 13:00 ██████████              │ │
│ │ 3. Mie Ayam      12×       │ │ 18:00 ███████                 │ │
│ └────────────────────────────┘ └───────────────────────────────┘ │
│                                                                  │
│ [ Ekspor Excel / PDF ]                                           │
└──────────────────────────────────────────────────────────────────┘
```

Hanya menghitung **pesanan lunas**. Filter periode: hari ini, 7 hari, 30 hari, custom.

### 8.10 Pengaturan — `/admin/settings`

```text
┌──────────────────────────────────────────────────────────────────┐
│ Pengaturan                                                       │
│ [ Profil ] [ Pembayaran ] [ Tampilan ] [ Struk ]                 │
├──────────────────────────────────────────────────────────────────┤
│ Profil Restoran                                                  │
│ Nama        [ Lentera Resto                ]                     │
│ Alamat      [ Jl. ...                      ]                     │
│ Telepon     [ 08xx...                      ]                     │
│ Jam Buka    [ 10:00 ]  Jam Tutup [ 22:00 ]                       │
│                                                                  │
│ Logo                                                             │
│ ┌────────┐  Belum ada logo — memakai teks + ikon.               │
│ │ [teks] │  (upload menyusul)                                   │
│ └────────┘                                                       │
│                                                                  │
│                          [ Simpan Perubahan ]                    │
└──────────────────────────────────────────────────────────────────┘
```

Tab **Pembayaran**: upload/ganti gambar QRIS statis + preview.
Tab **Tampilan**: warna utama (default amber), banner promo, teks sambutan.
Tab **Struk**: footer struk (default "Terima kasih • IG @lenteraresto"), mode default A4/80mm, default hemat tinta.

### 8.11 Login — `/admin/login`

```text
┌───────────────────────────────────────────────┐
│                                               │
│              🏮  LENTERA RESTO                │
│              Panel Admin                      │
│                                               │
│  ┌─────────────────────────────────────────┐  │
│  │ Email                                   │  │
│  └─────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────┐  │
│  │ Password                            👁  │  │
│  └─────────────────────────────────────────┘  │
│                                               │
│  [              Masuk                ]        │
│                                               │
│  Lupa password? Hubungi pengelola.            │
└───────────────────────────────────────────────┘
```

- Satu akun admin.
- Sesi panjang (remember me) untuk perangkat kasir & dapur.
- Redirect ke halaman awal sesuai `next`.

---

## 9. Halaman Cetak — `/print/[orderId]`

### 9.1 Toolbar (tidak ikut tercetak)

```text
┌──────────────────────────────────────────────────────────────┐
│ ← Kembali     Mode: [ A4 ▾ ]   [x] Hitam-putih   [ Cetak ]  │
└──────────────────────────────────────────────────────────────┘
```

- `A4` → `print-a4.css`
- `THERMAL_80MM` → `print-80mm.css` (`@page { size: 80mm auto; margin: 4mm }`)
- `bw = 1` → `print-bw.css` (`filter: grayscale(1)`)

### 9.2 Template A4 (default — Epson L3210)

```text
┌──────────────────────────────────────────────────────────┐
│  🏮 LENTERA RESTO                                        │
│  Jl. Contoh No. 1 · 0812-3456-7890                       │
│  ──────────────────────────────────────────────────────  │
│  No. Pesanan : LR-20261213-0007        Meja : 05         │
│  Tanggal     : 13 Des 2026 10:25                         │
│  ──────────────────────────────────────────────────────  │
│  Item                                     Qty      Total │
│  Nasi Goreng Spesial                        1     40.000 │
│    Level 3, Telur                                        │
│  Es Teh                                     2     16.000 │
│  ──────────────────────────────────────────────────────  │
│                                     TOTAL     Rp 56.000  │
│                                     Metode    QRIS       │
│                                     Status    LUNAS      │
│  ──────────────────────────────────────────────────────  │
│           Terima kasih • IG @lenteraresto                │
└──────────────────────────────────────────────────────────┘
```

### 9.3 Template Thermal 80mm

```text
┌────────────────────────────┐
│      LENTERA RESTO         │
│   Jl. Contoh No. 1         │
│   0812-3456-7890           │
│ ────────────────────────── │
│ LR-20261213-0007           │
│ Meja 05 · 13/12/26 10:25   │
│ ────────────────────────── │
│ Nasi Goreng Spesial        │
│   Level 3, Telur           │
│   1 x 40.000      40.000   │
│ Es Teh                     │
│   2 x 8.000       16.000   │
│ ────────────────────────── │
│ TOTAL             56.000   │
│ QRIS · LUNAS               │
│ ────────────────────────── │
│ Terima kasih •             │
│ IG @lenteraresto           │
└────────────────────────────┘
```

Aturan cetak:
- Font monospace 9–10pt untuk 80mm; 11–12pt untuk A4.
- Nama item panjang dipotong dengan elipsis.
- Catatan item dicetak di baris bawah (indent).
- Footer diambil dari `restaurant.footer_struk`.
- Setiap cetak/reprint dicatat di `print_logs`.

---

## 10. Komponen Bersama

| Komponen | Dipakai di | Catatan |
| --- | --- | --- |
| `MenuCard` | Pelanggan | Foto 4:3, badge, status habis |
| `VariantSelector` | Detail item | Wajib/opsional, max pilih |
| `QtyStepper` | Keranjang | Min 1, tombol 44px |
| `CartBar` | Pelanggan | Floating, total & jumlah item |
| `StatusTimeline` | Status pesanan, admin | Vertikal, ikon per status |
| `PaymentMethodCard` | Checkout | Radio card |
| `UploadProof` | Pembayaran | Preview + validasi ukuran/tipe |
| `OrderCard` | Kasir, KDS, admin | Versi kasir & versi dapur |
| `KpiCard` | Dashboard, laporan | Angka + tren |
| `DataTable` | Admin | Sort, filter, pagination |
| `EmptyState` | Semua | Ikon + pesan + aksi |
| `Skeleton` | Semua | Placeholder loading |
| `Toast` | Semua | Sukses/gagal singkat |
| `ConfirmDialog` | Semua | Aksi destruktif |
| `PrintToolbar` | Halaman print | Mode & tombol cetak |

---

## 11. State & Perilaku Umum

| State | Perilaku |
| --- | --- |
| **Loading** | Skeleton sesuai layout; tidak ada spinner full-screen |
| **Empty** | Ilustrasi ringan + pesan + CTA |
| **Error** | Pesan jelas + tombol coba lagi; jangan hilangkan input |
| **Offline** | Banner "Koneksi terputus"; KDS fallback polling |
| **Realtime putus** | Indikator + reconnect otomatis |
| **Submit** | Tombol disabled + spinner; cegah double submit (idempotency) |
| **Sukses** | Toast + redirect/refresh data |
| **Sesi habis** | Redirect ke login dengan `next` |

Notifikasi:
- Kasir: badge + (opsional) bunyi saat bukti baru.
- KDS: bunyi + highlight kartu baru.
- Pelanggan: status berubah otomatis; toast saat pembayaran lunas.

---

## 12. Responsif

| Breakpoint | Pelanggan | Staf |
| --- | --- | --- |
| `< 640px` | 1–2 kolom kartu, bottom sheet, bottom nav | Kasir & KDS: layout vertikal sederhana, sidebar drawer |
| `640–1024px` | 3 kolom | Tablet KDS 3 kolom; admin 2 kolom |
| `> 1024px` | 4 kolom | Sidebar tetap, board KDS 3 kolom, tabel penuh |

Aturan:
- Tabel admin berubah jadi kartu di layar kecil.
- Tombol aksi utama selalu terlihat tanpa scroll horizontal.
- KDS dirancang **landscape**; portrait tetap bisa dengan scroll.

---

## 13. Aksesibilitas

- Kontras teks minimal 4.5:1.
- Semua gambar punya `alt` (nama menu).
- Fokus keyboard terlihat di admin/kasir.
- Target sentuh ≥ 44×44px.
- Status tidak hanya dibedakan warna — ada teks/ikon.
- Form punya label eksplisit, error di dekat field.

---

## 14. Alur Navigasi Ringkas

Pelanggan:
```text
Scan → Menu → Detail → Keranjang → Checkout → Bayar → Status → (Bill)
                  ↑                                      │
                  └────────── Tambah Pesanan ────────────┘
```

Kasir:
```text
Login → Kasir → Detail → Verifikasi → Cetak → (KDS terupdate)
```

Dapur:
```text
Login → KDS → Mulai → Siap → (Disajikan/Selesai oleh kasir)
```

Admin:
```text
Login → Dashboard → Menu/Kategori/Meja/Pesanan/Bayar/Laporan/Pengaturan
```

---

## 15. Urutan Pembangunan (5 Minggu)

| Minggu | Halaman / Fokus |
| --- | --- |
| **1** | Setup project, design token, login, layout admin, CRUD kategori & menu + upload foto |
| **2** | Varian menu, meja & QR, halaman menu pelanggan + detail item |
| **3** | Keranjang, checkout, pembayaran QRIS + upload bukti, cash |
| **4** | Verifikasi kasir, KDS realtime, status pesanan, cetak A4/80mm/BW |
| **5** | Laporan, pengaturan, bill sesi, polishing UI, pengujian end-to-end |

---

## 16. Checklist Halaman

Pelanggan:
- [ ] Menu + kategori sticky + pencarian
- [ ] Detail item + varian + catatan
- [ ] Keranjang + persistensi
- [ ] Checkout + pilih metode
- [ ] QRIS + upload bukti wajib
- [ ] Cash + instruksi kasir
- [ ] Status realtime + upload ulang saat ditolak
- [ ] Bill sesi + tambah pesanan

Kasir:
- [ ] Antrean + filter + statistik
- [ ] Detail + preview bukti
- [ ] Lunas / Tolak
- [ ] Dialog cetak + mode A4/80mm/BW

KDS:
- [ ] Board 3 kolom + timer warna
- [ ] Realtime + notifikasi suara
- [ ] Aksi Mulai / Siap
- [ ] Indikator offline & fallback

Admin:
- [ ] Dashboard KPI + pesanan terbaru
- [ ] CRUD menu + varian + foto
- [ ] CRUD kategori + urutan
- [ ] CRUD meja + QR + regenerate
- [ ] Pesanan + detail + timeline
- [ ] Verifikasi pembayaran
- [ ] Laporan + ekspor Excel/PDF
- [ ] Pengaturan profil/QRIS/tampilan/struk
- [ ] Login + proteksi route

Cetak:
- [ ] A4 rapi 1 halaman
- [ ] Thermal 80mm presisi
- [ ] Mode hitam-putih
- [ ] Footer "Terima kasih • IG @lenteraresto"
- [ ] Reprint tercatat

---

*Struktur halaman & wireframe v1.0 — selaras dengan PRD v1.4 dan ERD v1.0.*