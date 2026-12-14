# PRD — Lentera Resto (QR Menu & Self-Order)

| Field | Keterangan |
| --- | --- |
| Nama Produk | **Lentera Resto** |
| Versi Dokumen | **1.4 (Final)** |
| Tanggal | 13 Desember 2026 |
| Status | **Final — siap implementasi** |
| Pemilik Produk | Gerry |
| Platform | Web app responsif (mobile-first) + QR code per meja |
| Skala | Satu restoran / cafe (single outlet) |
| Akun staf | **1 akun admin** |

---

## 1. Ringkasan Eksekutif

**Lentera Resto** adalah aplikasi web responsif yang memungkinkan pelanggan melihat menu restoran dengan memindai QR code di meja, menambahkan pesanan ke keranjang, lalu membayar — tanpa install aplikasi atau membuat akun.

Pembayaran **tanpa payment gateway**: pelanggan memilih **QRIS statis** (gambar QRIS restoran tampil di layar, pelanggan bayar via m-banking/e-wallet, lalu **wajib upload bukti**) atau **cash ke kasir**. Verifikasi manual oleh admin/kasir.

**Prinsip alur:** *bayar dulu, baru diproses*. Pesanan **tidak** langsung masuk dapur — baru diteruskan ke Kitchen Display System setelah pembayaran **LUNAS**. Setelah lunas, kasir dapat **mencetak struk secara manual** dari browser ke printer apa pun yang terpasang.

Aplikasi hanya memiliki **satu akun admin**. Perangkat kasir dan dapur memakai akun tersebut dengan sesi panjang. Dashboard admin mengelola menu (termasuk varian), stok, meja (tambah/kurangi), QR, verifikasi bayar, laporan, dan tampilan.

Desain visual menjadi prioritas: tampilan menu dibuat **menarik dan menggugah selera**, dengan foto makanan besar, kartu menu modern, dan animasi halus.

---

## 2. Latar Belakang & Masalah

| Masalah | Dampak |
| --- | --- |
| Menu fisik perlu cetak ulang setiap perubahan harga/menu | Biaya cetak berulang, menu usang |
| Pelanggan menunggu lama untuk memanggil pelayan dan memesan | Pengalaman buruk, potensi pelanggan pergi |
| Pesanan dicatat manual → rawan salah/terlewat | Komplain, food cost naik, pesanan terbuang |
| Stok habis tidak diketahui pelanggan | Pesanan batal di tengah jalan |
| Tidak ada data penjualan terstruktur | Sulit mengambil keputusan (menu terlaris, jam ramai) |
| Tampilan menu digital sering membosankan | Pelanggan enggan memesan mandiri |

Solusi: menu digital yang **enak dilihat**, pemesanan mandiri, verifikasi bayar terkontrol, cetak struk fleksibel, dan laporan penjualan.

---

## 3. Tujuan & Metrik Keberhasilan

### 3.1 Tujuan Produk

1. Pelanggan dapat melihat menu dan memesan **< 2 menit** sejak scan QR.
2. Setelah pembayaran diverifikasi, pesanan sampai ke dapur **real-time (< 3 detik)**.
3. Admin dapat mengubah menu, varian, harga, stok, dan jumlah meja **tanpa bantuan developer**.
4. Struk dapat dicetak **manual** ke printer apa pun yang terpasang (USB) — default A4 untuk Epson L3210, tersedia layout thermal 80mm, dan mode hemat tinta hitam-putih.
5. Pemilik mendapat laporan penjualan harian otomatis.

### 3.2 Metrik (setelah 1 bulan operasional)

| Metrik | Target awal |
| --- | --- |
| Waktu rata-rata scan → order terkirim | ≤ 2 menit |
| Waktu verifikasi pembayaran oleh kasir | ≤ 3 menit |
| Persentase pesanan via QR (vs manual) | ≥ 50% |
| Pesanan salah/terlewat akibat input | turun ≥ 80% |
| Waktu update menu oleh admin | < 1 menit |
| Uptime aplikasi pada jam operasional | ≥ 99% |

---

## 4. Target Pengguna & Persona

| Persona | Deskripsi | Kebutuhan utama |
| --- | --- | --- |
| **Pelanggan** (guest) | Pengunjung di meja, memindai QR | Menu menarik + foto, cepat, tanpa login, pesan, bayar & upload bukti |
| **Kasir** | Staf depan, pakai akun admin di perangkat kasir | Antrean pesanan, cek bukti, tandai lunas, cetak struk |
| **Staf Dapur** | Koki, pakai akun admin di tablet dapur | KDS real-time (hanya lunas), ubah status, notifikasi |
| **Admin / Pemilik** | Satu-satunya akun pengelola | Kelola menu, meja, pembayaran, laporan, tampilan |

---

## 5. Ruang Lingkup

### 5.1 In Scope (v1 / MVP)

| Modul | Ringkasan |
| --- | --- |
| Katalog Menu (pelanggan) | Menu per kategori, foto besar, harga, varian (menu tertentu), status habis |
| Keranjang & Checkout | Tambah/kurangi item, catatan, review pesanan |
| Pemesanan | Kirim pesanan, nomor pesanan, status pesanan |
| Pembayaran | QRIS statis (wajib upload bukti) atau cash; verifikasi manual sebelum masuk dapur |
| Kitchen Display System | Layar dapur real-time, hanya pesanan **LUNAS** |
| Cetak Struk | Halaman cetak ramah printer, **mode A4** (default, Epson L3210), **thermal 80mm**, dan **hemat tinta hitam-putih**; cetak manual via dialog browser |
| Dashboard Admin | CRUD menu & varian, kelola meja (tambah/kurang), QR, verifikasi bayar, laporan |
| Laporan & Analitik | Omzet, jumlah pesanan, menu terlaris, jam sibuk, ekspor Excel & PDF |
| Autentikasi | **Satu akun admin**, akses pelanggan tanpa login |
| Desain Visual | UI menarik, foto makanan dominan, animasi halus |

### 5.2 Out of Scope (v1)

- Payment gateway otomatis (Midtrans/Xendit) — pembayaran tetap manual.
- Aplikasi native Android/iOS.
- Delivery / take-away online, reservasi, membership.
- Multi-outlet / franchise.
- Pajak (PB1) & service charge — total = subtotal.
- Auto-print saat lunas — tetap manual (klik "Cetak").
- Cetak langsung via ESC/POS (LAN/Bluetooth) — MVP memakai dialog print browser.
- Multi-akun staf & RBAC — hanya 1 akun admin.
- Upload file logo (sementara memakai logo teks + ikon).
- Multi-bahasa (ID/EN).

---

## 6. Alur Pengguna Utama

### 6.1 Pelanggan (Bayar Dulu)

```
Scan QR di meja
   → Buka web (nomor meja terdeteksi otomatis)
   → Lihat menu per kategori / cari
   → Buka detail item (foto, deskripsi, harga, varian bila ada)
   → Pilih varian (mis. level pedas, ukuran) — hanya menu bervarian
   → Tambah ke keranjang (+ catatan)
   → Checkout: review pesanan
   → Pilih metode bayar
        ├─ QRIS statis → tampil QRIS → bayar
        │                 → WAJIB upload bukti
        │                 → status: Menunggu Verifikasi
        │                 → kasir verifikasi → LUNAS → masuk dapur
        └─ Cash        → instruksi bayar ke kasir
                          → kasir terima uang → LUNAS → masuk dapur
   → Pantau status
   → Selesai
```

### 6.2 Kasir

```
Buka antrean pesanan
   → Filter: menunggu pembayaran / menunggu verifikasi
   → QRIS: buka bukti, cocokkan mutasi
   → Cash: terima uang
   → Tandai "Lunas" (pesanan masuk dapur) atau "Tolak"
   → Klik "Cetak" → pilih mode (A4 / 80mm / hemat tinta)
     → dialog print browser → pilih printer (USB)
```

### 6.3 Dapur (KDS)

```
Pesanan LUNAS masuk (realtime + bunyi)
   → Lihat item, varian, catatan
   → "Diproses" → "Siap"
```

> KDS tidak menampilkan pesanan yang belum lunas.

### 6.4 Admin

```
Login (satu akun)
   → Kelola kategori, menu, varian, foto, stok
   → Kelola meja (tambah/kurangi) & generate QR
   → Atur profil restoran, QRIS, tampilan
   → Verifikasi pembayaran, cetak struk, pantau pesanan
   → Laporan penjualan
```

---

## 7. Kebutuhan Fungsional

Prioritas: **M** = Must (wajib MVP), **S** = Should, **C** = Could.

### 7.1 Katalog Menu (Pelanggan)

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| MENU-01 | Daftar menu per kategori | Dikelompokkan (Makanan, Minuman, Dessert), urutan diatur admin | M |
| MENU-02 | Detail item | Foto besar, nama, deskripsi, harga, label (Best Seller, Pedas) | M |
| MENU-03 | Pencarian & filter | Cari nama; filter kategori | S |
| MENU-04 | Status ketersediaan | Item habis tidak bisa dipesan + label | M |
| MENU-05 | Varian item | Opsi untuk menu **tertentu** (level pedas, ukuran, topping), harga bisa menyesuaikan | M |
| MENU-06 | Gambar menu | Foto berkualitas, lazy load, fallback placeholder | M |
| MENU-07 | Tampilan menggugah selera | Hero/banner, kartu menu modern, animasi halus (lihat §9) | M |

### 7.2 Keranjang & Checkout

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| CART-01 | Tambah/kurangi item | Qty +/–, hapus, total otomatis | M |
| CART-02 | Catatan per item | "tanpa bawang", "extra sambal" | M |
| CART-03 | Persistensi keranjang | Tidak hilang saat refresh | S |
| CART-04 | Review sebelum kirim | Item, varian, catatan, total | M |
| CART-05 | Konfirmasi pesanan | Kirim → nomor pesanan | M |
| CART-06 | Tambah pesanan (append) | Pesan lagi di sesi meja yang sama | S |
| CART-07 | Validasi | Minimal 1 item; cegah spam order | M |

### 7.3 Pembayaran

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| PAY-01 | Pilih metode | QRIS statis atau Cash | M |
| PAY-02 | Tampil QRIS statis | Gambar QRIS restoran di halaman bayar | M |
| PAY-03 | Upload bukti (wajib) | Wajib unggah bukti sebelum masuk verifikasi | M |
| PAY-04 | Konfirmasi bayar | Setelah upload → "Menunggu Verifikasi" | M |
| PAY-05 | Verifikasi | Admin/kasir tandai "Lunas" / "Tolak" | M |
| PAY-06 | Upload ulang | Jika ditolak, pelanggan upload bukti baru | S |
| PAY-07 | Status pembayaran | Belum Bayar → Menunggu Verifikasi → Lunas / Ditolak | M |
| PAY-08 | Kunci setelah lunas | Pesanan tidak bisa diubah pelanggan setelah LUNAS | M |

### 7.4 Status Pesanan (Pelanggan)

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| ORD-01 | Halaman status | Menunggu Pembayaran → Menunggu Verifikasi → Diterima → Diproses → Siap → Disajikan → Selesai | M |
| ORD-02 | Update real-time | Status berubah tanpa refresh | M |
| ORD-03 | Riwayat sesi meja | Daftar pesanan & total bill dalam sesi | S |
| ORD-04 | Pembatalan terbatas | Batal hanya sebelum bukti diunggah | C |

### 7.5 Kitchen Display System (KDS)

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| KDS-01 | Antrean pesanan | Kolom Baru / Diproses / Siap; hanya pesanan LUNAS | M |
| KDS-02 | Realtime | Muncul < 3 detik tanpa refresh | M |
| KDS-03 | Notifikasi | Bunyi + highlight | S |
| KDS-04 | Timer & warna SLA | Warna berubah bila terlalu lama | S |
| KDS-05 | Detail item | Qty, varian, catatan | M |
| KDS-06 | Ubah status | "Mulai", "Siap" | M |

### 7.6 Cetak Struk (Receipt)

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| RCP-01 | Halaman cetak bersih | `/print/{orderId}` tanpa navigasi, font jelas, siap dicetak | M |
| RCP-02 | Mode A4 (default) | Layout 1 halaman untuk printer inkjet A4 — cocok untuk **Epson L3210** | M |
| RCP-03 | Mode thermal 80mm | CSS `@page { size: 80mm auto }` untuk printer struk thermal | M |
| RCP-04 | Isi struk | Header (logo teks "Lentera Resto" + alamat), no. pesanan, meja, tanggal-jam, item + qty + varian + catatan, total, metode bayar, footer **"Terima kasih • IG @lenteraresto"** | M |
| RCP-05 | Cetak manual | Tombol "Cetak" → dialog print OS → pilih printer apa pun yang terpasang (USB) | M |
| RCP-06 | Pilih mode saat cetak | Dropdown A4 / 80mm sebelum membuka dialog print | M |
| RCP-07 | Cetak ulang | Reprint struk pesanan lama | S |
| RCP-08 | Simpan PDF | Unduh struk sebagai PDF | S |
| RCP-09 | **Mode hemat tinta (hitam-putih)** | Toggle grayscale untuk printer inkjet L3210 — tanpa warna, konsumsi tinta lebih hemat | M |
| RCP-10 | Auto-print | Otomatis saat lunas | C (ditunda) |
| RCP-11 | ESC/POS langsung | Print tanpa dialog ke printer LAN/Bluetooth | C (v2) |

> **Catatan printer:** Epson L3210 adalah inkjet **A4** (bukan thermal). Untuk perangkat ini gunakan **mode A4 + hemat tinta (hitam-putih)**. Mode 80mm disiapkan agar aplikasi tetap bisa dipakai bila nanti memakai printer struk thermal. "Printer mana saja" terpenuhi selama driver printer terpasang di OS dan terdeteksi di dialog print browser.

### 7.7 Dashboard Admin

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| ADM-01 | CRUD kategori | Tambah/edit/hapus/urutkan | M |
| ADM-02 | CRUD menu | Nama, deskripsi, harga, kategori, foto, label | M |
| ADM-03 | Kelola varian | Grup & opsi varian untuk menu tertentu | M |
| ADM-04 | Atur ketersediaan | Toggle habis/tersedia | M |
| ADM-05 | Kelola meja | **Tambah/hapus/ubah** meja; seed awal 8 meja | M |
| ADM-06 | Generate QR meja | Buat & unduh QR per meja, regenerate token | M |
| ADM-07 | Monitor pesanan | Semua pesanan, filter status & tanggal | M |
| ADM-08 | Verifikasi pembayaran | Lihat bukti, tandai lunas/tolak | M |
| ADM-09 | Cetak struk | Cetak dari dashboard (A4 / 80mm / hemat tinta) | M |
| ADM-10 | Pengaturan restoran | Nama, logo (teks sementara), alamat, jam buka, footer struk | M |
| ADM-11 | Upload QRIS statis | Ganti gambar QRIS | M |
| ADM-12 | Pengaturan tampilan | Warna utama (palet Lentera), banner promo, teks sambutan | S |

### 7.8 Laporan & Analitik

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| REP-01 | Ringkasan harian | Omzet (pesanan lunas), jumlah pesanan, rata-rata nilai | M |
| REP-02 | Menu terlaris | Ranking qty & omzet | M |
| REP-03 | Laporan periode | Harian/mingguan/bulanan, rentang tanggal | S |
| REP-04 | Jam sibuk | Distribusi pesanan per jam | S |
| REP-05 | Ekspor Excel/PDF | Unduh data | S |
| REP-06 | Metode pembayaran | Proporsi QRIS vs Cash | C |

### 7.9 Autentikasi & Akses

| ID | Fitur | Deskripsi | Prioritas |
| --- | --- | --- | --- |
| AUTH-01 | Login admin tunggal | Satu akun admin (email + password) | M |
| AUTH-02 | Sesi panjang perangkat staf | Login sekali di perangkat kasir/dapur, sesi bertahan (remember me) | M |
| AUTH-03 | Akses pelanggan tanpa login | Berbasis token meja | M |
| AUTH-04 | Proteksi rute | Dashboard, KDS, kasir wajib login | M |
| AUTH-05 | Logout & ganti password | Logout manual, ubah password admin | M |

> Tidak ada akun kasir/dapur terpisah. Perangkat staf memakai akun admin. Opsi "device PIN" untuk dapur tanpa membagikan password admin dipertimbangkan v1.1.

---

## 8. Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
| --- | --- |
| **Performa** | First load < 3 detik pada 3G; 200+ item menu tetap responsif |
| **Realtime** | Pesanan muncul di KDS < 3 detik setelah verifikasi; fallback polling |
| **Upload bukti** | Kompresi otomatis (maks ±2 MB), JPG/PNG/PDF |
| **Cetak** | Halaman print presisi: A4 1 halaman, thermal 80mm, mode hitam-putih |
| **Mobile-first** | Optimal di 360–430px; tombol ramah sentuh |
| **Kapasitas** | ≥ 50 meja & ≥ 200 item tanpa penurunan performa |
| **Reliabilitas** | Uptime ≥ 99%; retry saat koneksi putus |
| **Keamanan** | HTTPS; token QR acak & bisa dicabut; rate limiting order; password hash; bukti hanya untuk admin |
| **Privasi** | Data pelanggan minimal; tidak menyimpan data kartu/QR |
| **Aksesibilitas** | Kontras memadai, alt text, target sentuh ≥ 44px |
| **Kompatibilitas** | Chrome/Safari 2 tahun terakhir; print via Chrome/Edge |
| **Backup** | Backup DB harian, retensi ≥ 7 hari |

---

## 9. Desain & Pengalaman Visual

Tujuan: pelanggan langsung "lapar" saat membuka menu, dan aplikasi terasa premium namun tetap cepat. Identitas: **Lentera Resto** — hangat, modern, mengundang.

### 9.1 Prinsip

1. **Foto dulu, teks kemudian** — foto makanan mendominasi kartu menu.
2. **Cepat & ringan** — animasi halus, tidak mengorbankan performa.
3. **Jelas** — harga, nama, dan status habis terbaca dalam sekali lihat.
4. **Konsisten** — warna, radius, dan tipografi seragam di sisi pelanggan & admin.

### 9.2 Elemen UI Utama (Pelanggan)

| Elemen | Deskripsi |
| --- | --- |
| Hero / banner | Gambar promo besar, nama **Lentera Resto**, teks sambutan hangat |
| Kategori sticky | Tab kategori menempel di atas saat scroll |
| Kartu menu | Foto 4:3, nama, deskripsi singkat, harga bold, badge (Best Seller/Pedas/Habis) |
| Detail item | Bottom sheet foto besar, varian, catatan, tombol "Tambah" |
| Keranjang | Floating bar / badge jumlah item, animasi saat menambah |
| Status pesanan | Timeline vertikal dengan ikon & animasi progres |
| Halaman bayar | QRIS besar & jelas + tombol upload bukti menonjol |

### 9.3 Palet, Tipografi & Logo (final)

| Peran | Nilai |
| --- | --- |
| Warna utama | Amber/Oranye `#F97316` |
| Warna pendukung | Cokelat tua `#3F2D23` untuk teks/judul |
| Latar | Krem hangat `#FFF8F0` |
| Aksen sukses | Hijau `#16A34A` (Lunas/Siap) |
| Aksen bahaya | Merah `#DC2626` (Habis/Ditolak) |
| Font judul | Plus Jakarta Sans / Poppins (bold) |
| Font isi | Inter / system-ui |
| **Logo** | **Belum ada file logo** → pakai **teks "Lentera Resto" + ikon lentera/lampu sementara** (bisa diganti nanti) |

### 9.4 Panduan Foto Menu

- Resolusi minimal **1200 × 900 px**, rasio **4:3**.
- Pencahayaan natural, latar bersih, fokus pada makanan.
- Kompresi WebP + lazy load; placeholder abu-abu saat loading.
- Label "Best Seller" dengan pita/ikon kecil agar tidak menutupi foto.
- Placeholder khusus bila belum ada foto.

### 9.5 Interaksi

- Animasi tambah ke keranjang (scale + toast singkat).
- Skeleton loading saat menu dimuat.
- Empty state ramah ("Menu belum tersedia").
- Transisi halaman halus (150–250ms).
- Admin: sidebar gelap, konten terang, tabel rapi.

---

## 10. Model Data (Entitas Utama)

| Entitas | Field inti |
| --- | --- |
| **Restaurant** | id, nama, logo_url (nullable), alamat, jam buka, qris_image_url, warna_utama, banner_url, footer_struk |
| **Admin** | id, nama, email, password_hash, last_login |
| **Table** | id, nomor_meja, token_qr (unik), status (aktif/nonaktif) |
| **Category** | id, nama, urutan, aktif |
| **MenuItem** | id, category_id, nama, deskripsi, harga, foto_url, label[], tersedia, urutan, punya_varian |
| **VariantGroup** | id, menu_item_id, nama_grup, wajib_pilih, max_pilih |
| **VariantOption** | id, variant_group_id, nama_opsi, tambahan_harga |
| **Order** | id, nomor_pesanan, table_id, session_id, status, subtotal, total, metode_bayar, status_bayar, created_at |
| **OrderItem** | id, order_id, menu_item_id, nama_snapshot, harga_snapshot, qty, varian_snapshot, catatan |
| **Payment** | id, order_id, metode, jumlah, status, bukti_url (wajib QRIS), verified_at |
| **OrderStatusLog** | id, order_id, status_lama, status_baru, created_at |
| **PrintLog** (opsional) | id, order_id, mode (a4/80mm/grayscale), dicetak_pada |

> `subtotal = total` (tanpa pajak/service). Snapshot menjaga riwayat tetap konsisten saat menu berubah. `footer_struk` default: **"Terima kasih • IG @lenteraresto"**.

### Status pesanan

```
MENUNGGU_PEMBAYARAN
   → MENUNGGU_VERIFIKASI (QRIS: bukti terunggah)
   → DITERIMA (LUNAS → masuk KDS)
   → DIPROSES → SIAP → DISAJIKAN → SELESAI
```

Penyimpangan: `DITOLAK` (upload ulang) dan `DIBATALKAN`.

### Status pembayaran

`BELUM_BAYAR → MENUNGGU_VERIFIKASI → LUNAS` / `DITOLAK`

---

## 11. Arsitektur & Rekomendasi Teknologi

| Lapisan | Usulan | Alasan |
| --- | --- | --- |
| Frontend | Next.js + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion | Cepat, komponen modern, animasi halus |
| Backend/DB | Supabase (PostgreSQL + Auth + Realtime + Storage) | Realtime KDS, storage foto & bukti bayar |
| Hosting | Vercel + Supabase | Deploy mudah, biaya awal rendah |
| QR | Library `qrcode` | Generate QR per meja |
| Cetak | Halaman `/print/{orderId}?mode=a4\|80mm&bw=1` + CSS print | Fleksibel untuk printer apa pun via dialog browser |

Alternatif: Laravel + Filament + MySQL bila tim lebih familiar PHP.

### Catatan implementasi
- URL meja `/m/{tableToken}` — token acak, bisa di-regenerate.
- Order API memakai idempotency key (anti duplikat saat retry).
- Realtime KDS + fallback polling 10–15 detik.
- Bukti bayar diakses via signed URL, hanya admin.
- **Print:** tiga stylesheet (`print-a4.css`, `print-80mm.css`, `print-bw.css`); default A4 karena printer saat ini Epson L3210 (inkjet A4, USB). Mode hitam-putih memakai `filter: grayscale(1)` / gaya monokrom.
- Sediakan opsi **simpan PDF** sebagai fallback bila printer bermasalah.

---

## 12. Asumsi

1. Koneksi internet stabil di kasir & dapur.
2. Tersedia tablet/monitor KDS dan perangkat kasir.
3. QRIS statis sudah dimiliki restoran.
4. Verifikasi pembayaran manual oleh kasir.
5. Single outlet; data disiapkan untuk multi-outlet di masa depan.
6. Pelanggan memakai smartphone browser modern.
7. Tanpa pajak/service charge.
8. **Printer saat ini: Epson L3210 (inkjet A4, USB)** → mode default **A4 + hemat tinta**. Layout **thermal 80mm** disiapkan untuk printer struk di masa depan.
9. "Cetak di printer mana saja" = printer yang **terpasang di OS** dan muncul di dialog print browser.
10. Jumlah meja awal **8** (bisa ditambah/dikurangi admin).
11. Item menu awal **5** (CRUD penuh oleh admin).
12. Hanya **1 akun admin**; perangkat staf memakai akun tersebut.
13. Cetak struk **manual** (klik "Cetak"), bukan otomatis.
14. **Tidak ada file logo** — memakai teks + ikon sementara.
15. Footer struk default: **"Terima kasih • IG @lenteraresto"**.

---

## 13. Keputusan Final

| # | Keputusan |
| --- | --- |
| 1 | Upload bukti bayar **wajib** untuk QRIS. |
| 2 | Pesanan menunggu verifikasi; masuk dapur hanya setelah **LUNAS**. |
| 3 | Varian hanya untuk menu yang memiliki varian. |
| 4 | Tanpa pajak/service charge. |
| 5 | Cetak struk **manual** via dialog browser, bisa ke printer apa pun yang terpasang. |
| 6 | Printer saat ini **Epson L3210 (USB, A4)** → default **A4 + hemat tinta**; mode 80mm tersedia. |
| 7 | Meja awal **8**, admin bebas **tambah/kurangi**. |
| 8 | Menu awal **5 item**, admin punya **CRUD penuh**. |
| 9 | Hanya **1 akun admin**. |
| 10 | Brand: **Lentera Resto**. |
| 11 | Palet warna: amber `#F97316` + krem hangat + cokelat tua (§9.3). |
| 12 | Tampilan **menarik & menggugah selera** (foto dominan). |
| 13 | **Logo sementara** = teks "Lentera Resto" + ikon lentera. |
| 14 | Footer struk: **"Terima kasih • IG @lenteraresto"**. |
| 15 | **Mode hemat tinta hitam-putih** tersedia. |

> **Tidak ada pertanyaan terbuka.** PRD siap dijadikan acuan implementasi.

---

## 14. Rencana Rilis

| Fase | Cakupan | Estimasi |
| --- | --- | --- |
| **MVP (v1.0)** | Katalog + varian + desain Lentera, keranjang, order, QRIS + upload bukti, cash, verifikasi, KDS (lunas), cetak A4/80mm/hemat tinta manual, admin menu/meja/QR, laporan harian | 5 minggu |
| **v1.1** | Upload ulang bukti, notifikasi suara KDS, timer SLA, device PIN dapur, ekspor Excel/PDF | 1–2 minggu |
| **v1.2** | Laporan periode & jam sibuk, pengaturan tampilan, upload logo, PWA | 1–2 minggu |
| **v2** | ESC/POS langsung, payment gateway, multi-bahasa, membership | TBD |

> Estimasi asumsi 1 developer full-time.

---

## 15. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Epson L3210 inkjet A4 (bukan thermal) | Layout 80mm tidak cocok | Default mode A4; mode 80mm hanya untuk printer thermal |
| Biaya tinta inkjet untuk struk | Operasional mahal | **Mode hemat tinta hitam-putih** + opsi PDF |
| Printer tidak terdeteksi browser | Tidak bisa cetak | Pastikan driver OS; fallback simpan PDF |
| Verifikasi QRIS manual lambat | Pesanan tertahan | Target ≤ 3 menit + antrean jelas |
| Bukti bayar palsu | Kerugian finansial | Cocokkan mutasi; status Ditolak + upload ulang |
| Koneksi dapur putus | Pesanan tidak muncul | Fallback polling + indikator koneksi |
| Akun admin dipakai bersama | Keamanan lemah | Sesi per perangkat + device PIN (v1.1) |
| Foto berat | Loading lambat | Kompresi WebP, lazy load, CDN |
| Harga berubah saat order berjalan | Data tidak konsisten | Snapshot harga & varian |
| Logo belum tersedia | Identitas kurang kuat | Logo teks + ikon sementara; mudah diganti |

---

## 16. Kriteria Penerimaan Rilis (Definition of Done)

- [ ] Pelanggan scan QR, melihat menu menarik **Lentera Resto** (foto + varian), dan memesan tanpa login.
- [ ] QRIS wajib upload bukti; pesanan Menunggu Verifikasi sampai divalidasi.
- [ ] Pesanan baru muncul di KDS **setelah LUNAS**, lengkap varian & catatan.
- [ ] Cash diverifikasi → langsung masuk dapur.
- [ ] Struk dapat dicetak **manual** ke Epson L3210 (mode A4, USB) **dan** layout thermal 80mm tersedia.
- [ ] **Mode hemat tinta hitam-putih** berfungsi dan menghasilkan struk monokrom.
- [ ] Struk memuat footer **"Terima kasih • IG @lenteraresto"**.
- [ ] Ada opsi **simpan PDF** sebagai fallback.
- [ ] Admin dapat **menambah/menghapus meja** dan generate QR.
- [ ] Admin dapat **CRUD menu & varian** beserta foto, langsung tampil ke pelanggan.
- [ ] Hanya **1 akun admin**; dashboard/KDS/kasir tidak bisa diakses tanpa login.
- [ ] Total tagihan tanpa pajak/service charge.
- [ ] Laporan harian hanya menghitung pesanan lunas.
- [ ] Tampilan nyaman di HP 360px dan tablet KDS; foto termuat cepat.
- [ ] Logo teks + ikon tampil konsisten di web & struk.
- [ ] Tidak ada error kritis pada alur end-to-end.

---

## 17. Lampiran — Contoh Skenario End-to-End

1. Pelanggan Meja 5 scan QR → `lentera-resto.com/m/abc123`.
2. Memilih "Nasi Goreng Spesial" (Rp 35.000) ×1 varian **Level Pedas 3**, dan "Es Teh" ×2.
3. Checkout: total Rp 47.000 (tanpa pajak) → pilih **QRIS**.
4. QRIS tampil → bayar via m-banking → **upload bukti** → **MENUNGGU_VERIFIKASI**.
5. Pesanan belum masuk dapur. Kasir membuka bukti, cocokkan mutasi → **LUNAS**.
6. Pesanan masuk KDS (**DITERIMA**) → dapur "Mulai" (**DIPROSES**) → "Siap" (**SIAP**).
7. Kasir klik **Cetak** → pilih **A4 + hemat tinta (hitam-putih)** → dialog print → printer Epson L3210 → struk tercetak dengan footer "Terima kasih • IG @lenteraresto".
8. Kasir tandai **DISAJIKAN → SELESAI**.
9. Data masuk laporan harian: omzet, menu terlaris, jam pesanan.

---

*PRD v1.4 — FINAL. Seluruh keputusan sudah disepakati; siap masuk tahap desain teknis & implementasi.*
