# ERD & Skema Database — Lentera Resto

| Field | Keterangan |
| --- | --- |
| Produk | **Lentera Resto** (QR Menu & Self-Order) |
| Versi | 1.0 |
| Tanggal | 13 Desember 2026 |
| Database | PostgreSQL 15+ (Supabase) |
| Acuan | `PRD-Lentera-Resto.md` v1.4 |
| Konvensi | `snake_case`, PK `uuid`, waktu `timestamptz`, uang `numeric(12,2)` |

---

## 1. Ringkasan Desain

- **Single outlet** — tabel `restaurant` hanya berisi **1 baris** (`id = 1`).
- **Single admin** — `admin_users` memetakan 1 user Supabase Auth; tidak ada role.
- **Meja & sesi** — QR mengarah ke token meja. Setiap kunjungan membuka `table_sessions` (maksimal 1 sesi `OPEN` per meja). Satu sesi bisa punya banyak order (append).
- **Menu & varian** — `menu_items` boleh punya `variant_groups` → `variant_options`. Menu tanpa varian cukup `punya_varian = false`.
- **Snapshot** — harga, nama, dan varian disalin ke `order_items` / `order_item_variants` agar riwayat tidak berubah saat menu diedit.
- **Pembayaran** — 1:1 `orders` ↔ `payments`; riwayat bukti bayar di `payment_proofs` (mendukung upload ulang).
- **Alur status** — bayar dulu → verifikasi → **LUNAS** → baru masuk KDS.
- **Tanpa pajak/service charge** — `orders.subtotal = orders.total`.
- **Audit** — `order_status_logs` (perubahan status) dan `print_logs` (cetak/reprint).

---

## 2. Konvensi & Tipe Data

| Kebutuhan | Tipe | Catatan |
| --- | --- | --- |
| ID | `uuid` | `gen_random_uuid()` |
| Waktu | `timestamptz` | Default `now()` |
| Uang | `numeric(12,2)` | Rupiah tanpa desimal efektif; hindari `float` |
| Status | `enum` PostgreSQL | Lihat §4 |
| Label menu | `text[]` | Contoh `{Best Seller,Pedas}` |
| Soft delete | `deleted_at timestamptz` | Untuk menu & meja agar relasi order aman |
| Nama tabel | plural snake_case | `menu_items`, `order_items` |

Aturan umum:
- Semua tabel punya `created_at` & `updated_at` (kecuali log append-only).
- `updated_at` diisi otomatis oleh trigger `fn_set_updated_at()`.
- Nomor pesanan unik harian: `LR-YYYYMMDD-####`.

---

## 3. Diagram Relasi (Mermaid)

```mermaid
erDiagram
    RESTAURANT {
        smallint id PK
        text nama
        text qris_image_url
        text footer_struk
    }
    ADMIN_USERS {
        uuid id PK
        text nama
        text email
    }
    DINING_TABLES {
        uuid id PK
        text nomor_meja UK
        text token_qr UK
        table_status status
    }
    TABLE_SESSIONS {
        uuid id PK
        uuid table_id FK
        text guest_token UK
        session_status status
        timestamptz opened_at
        timestamptz closed_at
    }
    CATEGORIES {
        uuid id PK
        text nama
        int urutan
    }
    MENU_ITEMS {
        uuid id PK
        uuid category_id FK
        text nama
        numeric harga
        bool tersedia
        bool punya_varian
    }
    VARIANT_GROUPS {
        uuid id PK
        uuid menu_item_id FK
        text nama_grup
        bool wajib_pilih
        int max_pilih
    }
    VARIANT_OPTIONS {
        uuid id PK
        uuid variant_group_id FK
        text nama_opsi
        numeric tambahan_harga
    }
    ORDERS {
        uuid id PK
        text nomor_pesanan UK
        uuid session_id FK
        uuid table_id FK
        order_status status
        numeric subtotal
        numeric total
        payment_method metode_bayar
        payment_status status_bayar
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid menu_item_id FK
        text nama_snapshot
        numeric harga_snapshot
        int qty
        numeric subtotal
    }
    ORDER_ITEM_VARIANTS {
        uuid id PK
        uuid order_item_id FK
        text nama_grup_snapshot
        text nama_opsi_snapshot
        numeric tambahan_harga
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        payment_method metode
        numeric jumlah
        payment_status status
    }
    PAYMENT_PROOFS {
        uuid id PK
        uuid payment_id FK
        text file_url
        proof_status status
    }
    ORDER_STATUS_LOGS {
        bigint id PK
        uuid order_id FK
        order_status status_baru
        text actor
    }
    PRINT_LOGS {
        uuid id PK
        uuid order_id FK
        print_mode mode
        bool bw
    }

    DINING_TABLES ||--o{ TABLE_SESSIONS : "membuka"
    TABLE_SESSIONS ||--o{ ORDERS : "berisi"
    DINING_TABLES ||--o{ ORDERS : "tempat"
    CATEGORIES ||--o{ MENU_ITEMS : "mengelompokkan"
    MENU_ITEMS ||--o{ VARIANT_GROUPS : "punya"
    VARIANT_GROUPS ||--o{ VARIANT_OPTIONS : "berisi"
    MENU_ITEMS ||--o{ ORDER_ITEMS : "dipesan"
    ORDERS ||--|{ ORDER_ITEMS : "terdiri"
    ORDER_ITEMS ||--o{ ORDER_ITEM_VARIANTS : "varian"
    ORDERS ||--|| PAYMENTS : "dibayar"
    PAYMENTS ||--o{ PAYMENT_PROOFS : "bukti"
    ORDERS ||--o{ ORDER_STATUS_LOGS : "riwayat"
    ORDERS ||--o{ PRINT_LOGS : "cetak"
```

---

## 4. Enum

```sql
create type table_status     as enum ('AKTIF', 'NONAKTIF');
create type session_status   as enum ('OPEN', 'CLOSED', 'CANCELLED');

create type order_status as enum (
  'MENUNGGU_PEMBAYARAN',
  'MENUNGGU_VERIFIKASI',
  'DITOLAK',
  'DITERIMA',
  'DIPROSES',
  'SIAP',
  'DISAJIKAN',
  'SELESAI',
  'DIBATALKAN'
);

create type payment_method as enum ('QRIS', 'CASH');
create type payment_status as enum (
  'BELUM_BAYAR',
  'MENUNGGU_VERIFIKASI',
  'LUNAS',
  'DITOLAK'
);

create type proof_status as enum ('PENDING', 'VERIFIED', 'REJECTED');
create type print_mode   as enum ('A4', 'THERMAL_80MM');
create type actor_type   as enum ('SYSTEM', 'ADMIN', 'GUEST');
```

> Catatan status:
> - QRIS: `BELUM_BAYAR` → `MENUNGGU_VERIFIKASI` → `LUNAS` / `DITOLAK`.
> - CASH: `BELUM_BAYAR` → `LUNAS` / `DITOLAK` (langsung saat kasir menerima uang).
> - Order `DITOLAK` dapat kembali ke `MENUNGGU_VERIFIKASI` setelah upload ulang.

---

## 5. Tabel Inti (DDL)

### 5.1 `restaurant` — profil & pengaturan (singleton)

```sql
create table restaurant (
  id              smallint primary key default 1 check (id = 1),
  nama            text        not null default 'Lentera Resto',
  logo_url        text,                        -- null = pakai logo teks
  alamat          text,
  telepon         text,
  jam_buka        time,
  jam_tutup       time,
  qris_image_url  text,                        -- gambar QRIS statis
  warna_utama     text        not null default '#F97316',
  banner_url      text,
  footer_struk    text        not null default 'Terima kasih • IG @lenteraresto',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
```

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | smallint | no | Selalu `1` (single outlet) |
| `logo_url` | text | yes | Kosong → UI & struk pakai logo teks + ikon |
| `qris_image_url` | text | yes | Ditampilkan di halaman bayar |
| `footer_struk` | text | no | Default "Terima kasih • IG @lenteraresto" |

### 5.2 `admin_users` — satu akun admin

```sql
create table admin_users (
  id          uuid primary key references auth.users(id) on delete cascade,
  nama        text        not null,
  email       text        not null unique,
  last_login  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
```

- Password dikelola Supabase Auth (`auth.users`), **tidak** disimpan di tabel ini.
- Jumlah baris dijaga **1** lewat trigger `fn_enforce_single_admin()` (lihat §7).
- `last_login` di-update saat login berhasil.

### 5.3 `dining_tables` — meja & token QR

```sql
create table dining_tables (
  id          uuid primary key default gen_random_uuid(),
  nomor_meja  text         not null,
  token_qr    uuid         not null unique default gen_random_uuid(),
  status      table_status not null default 'AKTIF',
  urutan      int          not null default 0,
  deleted_at  timestamptz,                    -- soft delete
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);

-- nomor meja unik hanya untuk yang belum dihapus
create unique index uq_dining_tables_nomor
  on dining_tables (lower(nomor_meja))
  where deleted_at is null;
```

| Kolom | Keterangan |
| --- | --- |
| `nomor_meja` | Contoh `01`, `VIP-1`, `5` |
| `token_qr` | UUID acak; URL `/m/{token_qr}`. Regenerate = ganti nilai UUID |
| `status` | `NONAKTIF` menyembunyikan meja dari operasional |
| `deleted_at` | "Hapus meja" = soft delete agar order lama tetap valid |

### 5.4 `table_sessions` — sesi kunjungan per meja

```sql
create table table_sessions (
  id           uuid primary key default gen_random_uuid(),
  table_id     uuid           not null references dining_tables(id) on delete restrict,
  guest_token  uuid           not null unique default gen_random_uuid(),
  status       session_status not null default 'OPEN',
  opened_at    timestamptz    not null default now(),
  closed_at    timestamptz,
  created_at   timestamptz    not null default now(),
  updated_at   timestamptz    not null default now()
);

-- hanya satu sesi OPEN per meja
create unique index uq_one_open_session_per_table
  on table_sessions (table_id)
  where status = 'OPEN';
```

- `guest_token` disimpan di cookie/localStorage pelanggan agar refresh tidak membuat sesi baru.
- Sesi ditutup manual oleh admin/kasir saat bill selesai, atau otomatis (job harian).
- Semua order dalam satu sesi = satu bill.

### 5.5 `categories` — kategori menu

```sql
create table categories (
  id          uuid primary key default gen_random_uuid(),
  nama        text        not null,
  urutan      int         not null default 0,
  is_active   boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index uq_categories_nama on categories (lower(nama));
```

### 5.6 `menu_items` — item menu

```sql
create table menu_items (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid          not null references categories(id) on delete restrict,
  nama          text          not null,
  deskripsi     text,
  harga         numeric(12,2) not null check (harga >= 0),
  foto_url      text,
  label         text[]        not null default '{}',   -- {Best Seller,Pedas}
  tersedia      boolean       not null default true,
  punya_varian  boolean       not null default false,
  urutan        int           not null default 0,
  deleted_at    timestamptz,
  created_at    timestamptz   not null default now(),
  updated_at    timestamptz   not null default now()
);
```

- `tersedia = false` → tampil label **Habis** dan tidak bisa dipesan.
- `punya_varian = false` → UI menyembunyikan pemilihan varian.
- Harga di sini adalah **harga dasar**; tambahan varian dihitung terpisah.

### 5.7 `variant_groups` — grup varian per menu

```sql
create table variant_groups (
  id            uuid primary key default gen_random_uuid(),
  menu_item_id  uuid    not null references menu_items(id) on delete cascade,
  nama_grup     text    not null,              -- "Level Pedas", "Ukuran"
  wajib_pilih   boolean not null default false,
  max_pilih     int     not null default 1 check (max_pilih >= 1),
  urutan        int     not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_variant_groups_menu on variant_groups (menu_item_id, urutan);
```

### 5.8 `variant_options` — opsi dalam grup varian

```sql
create table variant_options (
  id                uuid primary key default gen_random_uuid(),
  variant_group_id  uuid          not null references variant_groups(id) on delete cascade,
  nama_opsi         text          not null,    -- "Level 3", "Large"
  tambahan_harga    numeric(12,2) not null default 0 check (tambahan_harga >= 0),
  urutan            int           not null default 0,
  is_active         boolean       not null default true,
  created_at        timestamptz   not null default now(),
  updated_at        timestamptz   not null default now()
);

create index idx_variant_options_group on variant_options (variant_group_id, urutan);
```

Contoh data:

| menu | grup | opsi | tambahan |
| --- | --- | --- | --- |
| Nasi Goreng Spesial | Level Pedas (wajib, max 1) | Level 1–5 | 0 |
| Es Kopi Susu | Ukuran (wajib, max 1) | Regular / Large | 0 / 3.000 |
| Nasi Goreng Spesial | Tambahan (opsional, max 3) | Telur / Keju | 5.000 / 7.000 |

---

## 6. Tabel Transaksi (DDL)

### 6.1 `orders` — pesanan

```sql
create table orders (
  id            uuid primary key default gen_random_uuid(),
  nomor_pesanan text         not null unique,          -- LR-20261213-0001
  session_id    uuid         not null references table_sessions(id) on delete restrict,
  table_id      uuid         not null references dining_tables(id)  on delete restrict,
  status        order_status not null default 'MENUNGGU_PEMBAYARAN',
  subtotal      numeric(12,2) not null default 0 check (subtotal >= 0),
  total         numeric(12,2) not null default 0 check (total >= 0),
  metode_bayar  payment_method,                        -- null sampai dipilih
  status_bayar  payment_status not null default 'BELUM_BAYAR',
  catatan       text,
  paid_at       timestamptz,
  completed_at  timestamptz,
  cancelled_at  timestamptz,
  cancel_reason text,
  created_at    timestamptz  not null default now(),
  updated_at    timestamptz  not null default now(),
  constraint chk_orders_no_tax check (total = subtotal)
);

create index idx_orders_status_created on orders (status, created_at desc);
create index idx_orders_session        on orders (session_id);
create index idx_orders_table_created  on orders (table_id, created_at desc);
create index idx_orders_status_bayar   on orders (status_bayar);
```

Aturan:
- `nomor_pesanan` dibuat otomatis oleh trigger `fn_assign_order_number()` (§7).
- `total = subtotal` dikunci constraint (tanpa pajak/service).
- Order baru **tidak** tampil di KDS sampai `status_bayar = 'LUNAS'`.

### 6.2 `order_items` — baris pesanan (snapshot)

```sql
create table order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid          not null references orders(id) on delete cascade,
  menu_item_id    uuid          references menu_items(id) on delete set null,
  nama_snapshot   text          not null,
  harga_snapshot  numeric(12,2) not null check (harga_snapshot >= 0),
  harga_varian    numeric(12,2) not null default 0 check (harga_varian >= 0),
  qty             int           not null check (qty > 0),
  subtotal        numeric(12,2) not null default 0,
  varian_ringkas  text,                        -- "Level 3, Extra Telur" (untuk struk)
  catatan         text,                        -- "tanpa bawang"
  created_at      timestamptz   not null default now()
);

create index idx_order_items_order on order_items (order_id);
create index idx_order_items_menu  on order_items (menu_item_id);
```

> `subtotal = (harga_snapshot + harga_varian) * qty` dihitung oleh trigger `fn_recalc_order_totals()`.

### 6.3 `order_item_variants` — varian terpilih (snapshot, ternormalisasi)

```sql
create table order_item_variants (
  id                   uuid primary key default gen_random_uuid(),
  order_item_id        uuid          not null references order_items(id) on delete cascade,
  variant_group_id     uuid          references variant_groups(id)  on delete set null,
  variant_option_id    uuid          references variant_options(id) on delete set null,
  nama_grup_snapshot   text          not null,
  nama_opsi_snapshot   text          not null,
  tambahan_harga       numeric(12,2) not null default 0
);

create index idx_order_item_variants_item on order_item_variants (order_item_id);
```

Kenapa ternormalisasi? Memudahkan analitik seperti **"Level pedas terlaris"** tanpa membongkar JSON.

### 6.4 `payments` — pembayaran (1:1 dengan order)

```sql
create table payments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid           not null unique references orders(id) on delete cascade,
  metode        payment_method not null,
  jumlah        numeric(12,2)  not null check (jumlah >= 0),
  status        payment_status not null default 'BELUM_BAYAR',
  verified_at   timestamptz,
  verified_by   uuid           references admin_users(id) on delete set null,
  created_at    timestamptz    not null default now(),
  updated_at    timestamptz    not null default now()
);

create index idx_payments_status on payments (status);
```

### 6.5 `payment_proofs` — riwayat bukti bayar

```sql
create table payment_proofs (
  id                uuid primary key default gen_random_uuid(),
  payment_id        uuid         not null references payments(id) on delete cascade,
  file_url          text         not null,             -- object storage path
  status            proof_status not null default 'PENDING',
  rejection_reason  text,
  uploaded_at       timestamptz  not null default now(),
  reviewed_at       timestamptz,
  reviewed_by       uuid         references admin_users(id) on delete set null
);

create index idx_payment_proofs_payment on payment_proofs (payment_id, uploaded_at desc);
```

- Upload ulang = insert baris baru; bukti lama tetap tersimpan sebagai riwayat.
- Bukti `PENDING` terbaru yang ditampilkan ke kasir.

### 6.6 `order_status_logs` — audit perubahan status

```sql
create table order_status_logs (
  id           bigserial primary key,
  order_id     uuid         not null references orders(id) on delete cascade,
  status_lama  order_status,
  status_baru  order_status not null,
  actor        actor_type   not null default 'SYSTEM',
  actor_id     uuid         references admin_users(id) on delete set null,
  catatan      text,
  created_at   timestamptz  not null default now()
);

create index idx_order_status_logs_order on order_status_logs (order_id, created_at);
```

### 6.7 `print_logs` — audit cetak struk

```sql
create table print_logs (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid       not null references orders(id) on delete cascade,
  mode        print_mode not null,
  bw          boolean    not null default false,   -- mode hemat tinta
  is_reprint  boolean    not null default false,
  printed_by  uuid       references admin_users(id) on delete set null,
  printed_at  timestamptz not null default now()
);

create index idx_print_logs_order on print_logs (order_id, printed_at desc);
```

### 6.8 `order_number_counters` — sequence nomor pesanan harian

```sql
create table order_number_counters (
  tanggal   date primary key,
  last_seq  int  not null default 0
);
```

Digunakan oleh fungsi `fn_next_order_number()` untuk menghasilkan `LR-YYYYMMDD-####` yang aman dari race condition.

---

## 7. Trigger & Function

### 7.1 `fn_set_updated_at()` — timestamp otomatis

```sql
create or replace function fn_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
```

Diterapkan ke: `restaurant`, `admin_users`, `dining_tables`, `table_sessions`, `categories`, `menu_items`, `variant_groups`, `variant_options`, `orders`, `payments`.

```sql
-- contoh pemasangan
create trigger trg_menu_items_updated
  before update on menu_items
  for each row execute function fn_set_updated_at();
```

### 7.2 `fn_enforce_single_admin()` — hanya 1 admin

```sql
create or replace function fn_enforce_single_admin()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from admin_users where id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)) then
    raise exception 'Hanya satu akun admin yang diizinkan';
  end if;
  return new;
end $$;

create trigger trg_single_admin
  before insert on admin_users
  for each row execute function fn_enforce_single_admin();
```

### 7.3 `fn_next_order_number()` — nomor harian aman race

```sql
create or replace function fn_next_order_number()
returns text language plpgsql as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_seq   int;
begin
  insert into order_number_counters (tanggal, last_seq)
  values (v_today, 1)
  on conflict (tanggal) do update
    set last_seq = order_number_counters.last_seq + 1
  returning last_seq into v_seq;

  return 'LR-' || to_char(v_today, 'YYYYMMDD') || '-'
         || lpad(v_seq::text, 4, '0');
end $$;

create or replace function fn_assign_order_number()
returns trigger language plpgsql as $$
begin
  if new.nomor_pesanan is null or btrim(new.nomor_pesanan) = '' then
    new.nomor_pesanan := fn_next_order_number();
  end if;
  return new;
end $$;

create trigger trg_orders_number
  before insert on orders
  for each row execute function fn_assign_order_number();
```

### 7.4 Subtotal item & total order

```sql
-- subtotal per baris
create or replace function fn_set_order_item_subtotal()
returns trigger language plpgsql as $$
begin
  new.subtotal := (new.harga_snapshot + new.harga_varian) * new.qty;
  return new;
end $$;

create trigger trg_order_item_subtotal
  before insert or update on order_items
  for each row execute function fn_set_order_item_subtotal();

-- total order = jumlah subtotal item
create or replace function fn_recalc_order_totals()
returns trigger language plpgsql as $$
declare
  v_order uuid;
  v_sum   numeric(12,2);
begin
  v_order := coalesce(new.order_id, old.order_id);

  select coalesce(sum(subtotal), 0)
    into v_sum
    from order_items
   where order_id = v_order;

  update orders
     set subtotal = v_sum,
         total    = v_sum
   where id = v_order;

  return null;
end $$;

create trigger trg_order_totals
  after insert or update or delete on order_items
  for each row execute function fn_recalc_order_totals();
```

### 7.5 Sinkronisasi pembayaran → order

```sql
create or replace function fn_sync_payment_to_order()
returns trigger language plpgsql as $$
begin
  if new.status = 'LUNAS' then
    update orders
       set status_bayar = 'LUNAS',
           paid_at      = coalesce(paid_at, now()),
           status       = case
                            when status in ('MENUNGGU_PEMBAYARAN','MENUNGGU_VERIFIKASI','DITOLAK')
                            then 'DITERIMA'::order_status
                            else status
                          end
     where id = new.order_id;

  elsif new.status = 'DITOLAK' then
    update orders
       set status_bayar = 'DITOLAK',
           status       = 'DITOLAK'
     where id = new.order_id;

  elsif new.status = 'MENUNGGU_VERIFIKASI' then
    update orders
       set status_bayar = 'MENUNGGU_VERIFIKASI',
           status       = 'MENUNGGU_VERIFIKASI'
     where id = new.order_id;

  else
    update orders set status_bayar = new.status where id = new.order_id;
  end if;

  return new;
end $$;

create trigger trg_payment_sync
  after insert or update of status on payments
  for each row execute function fn_sync_payment_to_order();
```

### 7.6 Audit status order

```sql
create or replace function fn_log_order_status()
returns trigger language plpgsql as $$
begin
  insert into order_status_logs (order_id, status_lama, status_baru, actor, actor_id)
  values (
    new.id,
    old.status,
    new.status,
    coalesce(nullif(current_setting('app.actor', true), ''), 'SYSTEM')::actor_type,
    nullif(current_setting('app.actor_id', true), '')::uuid
  );

  if new.status = 'SELESAI' and new.completed_at is null then
    new.completed_at := now();
  end if;

  return new;
end $$;

create trigger trg_order_status_log
  after update of status on orders
  for each row
  when (old.status is distinct from new.status)
  execute function fn_log_order_status();
```

> Server menetapkan konteks sebelum query:
> ```sql
> select set_config('app.actor', 'ADMIN', true),
>        set_config('app.actor_id', '<uuid-admin>', true);
> ```

---

## 8. View untuk Laporan

Semua view memakai `security_invoker = true` agar mengikuti RLS pemanggil.

### 8.1 `v_daily_sales` — omzet harian

```sql
create view v_daily_sales with (security_invoker = true) as
select
  (o.paid_at at time zone 'Asia/Jakarta')::date as tanggal,
  count(*)                    as jumlah_pesanan,
  sum(o.total)                as omzet,
  round(avg(o.total), 2)      as rata_rata
from orders o
where o.status_bayar = 'LUNAS'
group by 1;
```

### 8.2 `v_top_menu` — menu terlaris

```sql
create view v_top_menu with (security_invoker = true) as
select
  oi.menu_item_id,
  oi.nama_snapshot                 as nama_menu,
  sum(oi.qty)                      as total_qty,
  sum(oi.subtotal)                 as total_omzet
from order_items oi
join orders o on o.id = oi.order_id
where o.status_bayar = 'LUNAS'
group by oi.menu_item_id, oi.nama_snapshot
order by total_qty desc;
```

### 8.3 `v_hourly_orders` — jam sibuk

```sql
create view v_hourly_orders with (security_invoker = true) as
select
  extract(hour from (o.created_at at time zone 'Asia/Jakarta'))::int as jam,
  count(*) as jumlah_pesanan
from orders o
where o.status_bayar = 'LUNAS'
group by 1
order by 1;
```

### 8.4 `v_payment_mix` — QRIS vs Cash

```sql
create view v_payment_mix with (security_invoker = true) as
select
  metode_bayar,
  count(*)       as jumlah,
  sum(total)     as total
from orders
where status_bayar = 'LUNAS'
group by metode_bayar;
```

### 8.5 `v_session_bills` — bill per sesi meja

```sql
create view v_session_bills with (security_invoker = true) as
select
  s.id                as session_id,
  t.nomor_meja,
  s.status            as status_sesi,
  s.opened_at,
  s.closed_at,
  count(o.id)                                        as jumlah_order,
  coalesce(sum(o.total), 0)                          as total_bill,
  coalesce(sum(o.total) filter (where o.status_bayar = 'LUNAS'), 0) as total_terbayar
from table_sessions s
join dining_tables t on t.id = s.table_id
left join orders o on o.session_id = s.id
group by s.id, t.nomor_meja, s.status, s.opened_at, s.closed_at;
```

---

## 9. Keamanan (RLS) & Storage

### 9.1 Helper

```sql
create or replace function fn_is_admin()
returns boolean language sql stable as $$
  select exists (select 1 from admin_users where id = auth.uid());
$$;
```

### 9.2 Aktifkan RLS + policy admin

```sql
-- aktifkan RLS di semua tabel
do $$
declare t text;
begin
  foreach t in array array[
    'restaurant','admin_users','dining_tables','table_sessions',
    'categories','menu_items','variant_groups','variant_options',
    'orders','order_items','order_item_variants','payments',
    'payment_proofs','order_status_logs','print_logs','order_number_counters'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- admin (authenticated) punya akses penuh
create policy admin_all on menu_items
  for all to authenticated
  using (fn_is_admin()) with check (fn_is_admin());
```

Ulangi pola `admin_all` untuk seluruh tabel. Untuk `admin_users`, gunakan:
```sql
create policy admin_self on admin_users
  for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
```

> **Anon tidak diberi policy** → tidak bisa membaca/menulis tabel langsung. Semua akses pelanggan lewat API server (Next.js Route Handlers dengan service key) yang memvalidasi `token_qr` / `guest_token`.

### 9.3 RPC khusus pelanggan (security definer)

| Fungsi | Input | Output | Aturan |
| --- | --- | --- | --- |
| `fn_guest_menu` | `p_table_token uuid` | JSON menu + info meja | Validasi token meja `AKTIF`, hanya item `tersedia` |
| `fn_guest_open_session` | `p_table_token uuid` | `guest_token uuid` | Reuse sesi `OPEN` bila ada, jika tidak buat baru |
| `fn_guest_create_order` | `p_guest_token uuid`, `p_items jsonb`, `p_metode payment_method` | `order_id`, `nomor_pesanan`, `total` | Validasi qty, harga dari DB (bukan dari klien), hitung varian server-side |
| `fn_guest_upload_proof` | `p_guest_token uuid`, `p_order_id uuid`, `p_file_url text` | `proof_id` | Hanya untuk order milik sesi tersebut & status belum LUNAS |
| `fn_guest_order_status` | `p_guest_token uuid`, `p_order_id uuid` | JSON status | Hanya order milik sesi tersebut |

Prinsip: **harga & total selalu dihitung ulang di server**, bukan dipercaya dari payload.

### 9.4 Storage bucket

| Bucket | Publik? | Isi | Policy |
| --- | --- | --- | --- |
| `menu-images` | Ya (read) | Foto menu | Admin: write/update/delete |
| `branding` | Ya (read) | Banner, logo (nanti), QRIS | Admin: write |
| `payment-proofs` | **Tidak** | Bukti bayar | Upload via signed URL (server), read hanya admin |

```sql
-- contoh policy storage (schema storage.objects)
create policy "admin write menu-images"
  on storage.objects for all to authenticated
  using (bucket_id = 'menu-images' and fn_is_admin())
  with check (bucket_id = 'menu-images' and fn_is_admin());
```

> QRIS statis **boleh publik** karena memang harus dilihat pelanggan. Bukti bayar **wajib privat**.

---

## 10. Alur Data Kunci

### 10.1 Scan QR → sesi

```sql
-- 1) cari meja dari token QR (server)
select id, nomor_meja, status from dining_tables
where token_qr = $1 and deleted_at is null;

-- 2) buka / pakai sesi terbuka
insert into table_sessions (table_id)
values ($table_id)
on conflict do nothing
returning id, guest_token;
-- jika sudah ada sesi OPEN, ambil yang ada
```

### 10.2 Kirim pesanan

1. Validasi `guest_token` → `session_id` & `table_id`.
2. Hitung harga tiap item dari `menu_items` + `variant_options` (server-side).
3. Insert `orders` (nomor otomatis, status `MENUNGGU_PEMBAYARAN`).
4. Insert `order_items` + `order_item_variants`.
5. Insert `payments` (`BELUM_BAYAR`, metode sesuai pilihan).
6. Trigger menghitung total.

### 10.3 Upload bukti → verifikasi

1. Upload file → `payment_proofs` (`PENDING`).
2. `payments.status = 'MENUNGGU_VERIFIKASI'` → trigger → `orders.status = 'MENUNGGU_VERIFIKASI'`.
3. Kasir verifikasi:
   - **Lunas** → `payments.status = 'LUNAS'` → trigger set `orders.status_bayar = 'LUNAS'`, `orders.status = 'DITERIMA'`, `paid_at = now()`.
   - **Tolak** → `payments.status = 'DITOLAK'` + `rejection_reason` → order `DITOLAK`.
4. KDS hanya query `orders where status in ('DITERIMA','DIPROSES','SIAP')`.

### 10.4 Query KDS

```sql
select o.id, o.nomor_pesanan, t.nomor_meja, o.status, o.created_at,
       json_agg(json_build_object(
         'nama', oi.nama_snapshot,
         'qty', oi.qty,
         'varian', oi.varian_ringkas,
         'catatan', oi.catatan
       ) order by oi.created_at) as items
from orders o
join dining_tables t on t.id = o.table_id
join order_items oi on oi.order_id = o.id
where o.status_bayar = 'LUNAS'
  and o.status in ('DITERIMA','DIPROSES','SIAP')
group by o.id, t.nomor_meja
order by o.created_at;
```

---

## 11. Seed Data Awal

```sql
-- 1) profil restoran (singleton)
insert into restaurant (id, nama, alamat, jam_buka, jam_tutup, footer_struk)
values (1, 'Lentera Resto', 'Alamat restoran', '10:00', '22:00',
        'Terima kasih • IG @lenteraresto');

-- 2) admin: buat user di Supabase Auth lebih dulu, lalu
insert into admin_users (id, nama, email)
values ('<uuid-dari-auth.users>', 'Gerry', 'admin@lenteraresto.com');

-- 3) kategori
insert into categories (nama, urutan) values
  ('Makanan', 1), ('Minuman', 2), ('Dessert', 3);

-- 4) 8 meja awal
insert into dining_tables (nomor_meja, urutan)
select lpad(g::text, 2, '0'), g from generate_series(1, 8) as g;

-- 5) 5 menu awal
insert into menu_items (category_id, nama, deskripsi, harga, label, urutan, punya_varian)
values
  ((select id from categories where nama='Makanan'),
   'Nasi Goreng Spesial', 'Nasi goreng dengan telur & ayam', 35000,
   '{Best Seller}', 1, true),
  ((select id from categories where nama='Makanan'),
   'Mie Ayam', 'Mie ayam dengan pangsit', 25000, '{}', 2, false),
  ((select id from categories where nama='Makanan'),
   'Ayam Geprek', 'Ayam crispy dengan sambal', 28000, '{Pedas}', 3, true),
  ((select id from categories where nama='Minuman'),
   'Es Teh', 'Teh manis dingin', 8000, '{}', 4, false),
  ((select id from categories where nama='Minuman'),
   'Es Kopi Susu', 'Kopi susu gula aren', 22000, '{}', 5, true);

-- 6) varian contoh
insert into variant_groups (menu_item_id, nama_grup, wajib_pilih, max_pilih, urutan)
select id, 'Level Pedas', true, 1, 1 from menu_items where nama = 'Nasi Goreng Spesial';

insert into variant_options (variant_group_id, nama_opsi, tambahan_harga, urutan)
select g.id, 'Level ' || l, 0, l
from variant_groups g, generate_series(1,5) as l
where g.nama_grup = 'Level Pedas';

insert into variant_groups (menu_item_id, nama_grup, wajib_pilih, max_pilih, urutan)
select id, 'Ukuran', true, 1, 1 from menu_items where nama = 'Es Kopi Susu';

insert into variant_options (variant_group_id, nama_opsi, tambahan_harga, urutan)
select id, 'Regular', 0, 1 from variant_groups where nama_grup = 'Ukuran' limit 1;

insert into variant_options (variant_group_id, nama_opsi, tambahan_harga, urutan)
select id, 'Large', 3000, 2 from variant_groups where nama_grup = 'Ukuran' limit 1;
```

---

## 12. Urutan Migrasi

| # | Isi |
| --- | --- |
| 1 | Extensions: `pgcrypto`, `uuid-ossp` (opsional) |
| 2 | Enum (§4) |
| 3 | Tabel induk: `restaurant`, `admin_users`, `dining_tables`, `categories` |
| 4 | Tabel anak: `table_sessions`, `menu_items`, `variant_groups`, `variant_options` |
| 5 | Tabel transaksi: `orders`, `order_items`, `order_item_variants`, `payments`, `payment_proofs`, log, counter |
| 6 | Function & trigger (§7) |
| 7 | View laporan (§8) |
| 8 | RLS & policy (§9) |
| 9 | Storage bucket |
| 10 | Seed (§11) |

---

## 13. Pemetaan PRD → Tabel

| Kebutuhan PRD | Tabel / View |
| --- | --- |
| MENU-01/02/04/06 | `categories`, `menu_items` |
| MENU-05 varian | `variant_groups`, `variant_options` |
| CART-01..07 | `table_sessions`, `orders`, `order_items`, `order_item_variants` |
| PAY-01..08 | `payments`, `payment_proofs` |
| ORD-01..04 | `orders`, `order_status_logs` |
| KDS-01..06 | `orders`, `order_items`, `order_item_variants` |
| RCP-01..11 | `print_logs`, `restaurant.footer_struk` |
| ADM-01..04 | `categories`, `menu_items`, `variant_groups`, `variant_options` |
| ADM-05/06 meja & QR | `dining_tables` |
| ADM-07/08 pesanan & bayar | `orders`, `payments`, `payment_proofs` |
| ADM-10/11 pengaturan | `restaurant` |
| AUTH-01..05 | `admin_users` + Supabase Auth |
| REP-01..06 | `v_daily_sales`, `v_top_menu`, `v_hourly_orders`, `v_payment_mix` |
| Bill per sesi | `table_sessions`, `v_session_bills` |

---

## 14. Aturan Validasi & Integritas

| Aturan | Implementasi |
| --- | --- |
| Total tanpa pajak | `check (orders.total = orders.subtotal)` |
| Qty positif | `check (qty > 0)` |
| Harga tidak negatif | `check (harga >= 0)`, `check (tambahan_harga >= 0)` |
| 1 sesi OPEN per meja | Unique index parsial |
| 1 pembayaran per order | `unique (order_id)` di `payments` |
| 1 admin | Trigger `fn_enforce_single_admin` |
| Nomor pesanan unik | `unique`, dibuat trigger |
| Order tidak dobel saat retry | Idempotency key di API (tabel opsional `idempotency_keys`) |
| Menu terhapus tetap di riwayat | Soft delete + `on delete set null` di `order_items` |
| Meja terhapus tetap valid | Soft delete + `on delete restrict` |

Opsional — tabel idempotensi:

```sql
create table idempotency_keys (
  key         text primary key,
  order_id    uuid references orders(id) on delete cascade,
  created_at  timestamptz not null default now()
);
```

---

## 15. Catatan Operasional

1. **Timezone**: semua perhitungan laporan memakai `Asia/Jakarta`.
2. **Penutupan sesi**: job harian menutup sesi `OPEN` yang tidak aktif > 6 jam; bisa juga manual oleh kasir.
3. **Regenerate QR**: `update dining_tables set token_qr = gen_random_uuid()` — QR lama otomatis tidak berlaku.
4. **Hapus meja/menu**: gunakan soft delete; jangan `delete` jika sudah pernah dipakai order.
5. **Bukti bayar**: simpan path storage, bukan URL publik permanen; tampilkan via signed URL.
6. **Nomor pesanan** reset tiap hari (counter per tanggal).
7. **Cetak ulang** tetap dicatat di `print_logs` (`is_reprint = true`).
8. **Backup**: harian otomatis, retensi ≥ 7 hari.

---

## 16. Checklist Implementasi Database

- [ ] Buat project Supabase & set timezone `Asia/Jakarta`
- [ ] Jalankan migrasi §12 berurutan
- [ ] Seed profil, 3 kategori, 8 meja, 5 menu, varian contoh
- [ ] Buat 1 user admin di Auth + baris `admin_users`
- [ ] Uji trigger nomor pesanan (2 order bersamaan → nomor berbeda)
- [ ] Uji perhitungan total (varian + qty)
- [ ] Uji alur status: upload bukti → verifikasi → LUNAS → DITERIMA
- [ ] Uji KDS hanya menampilkan order LUNAS
- [ ] Uji RLS: anon ditolak, admin diizinkan
- [ ] Uji storage: menu publik, bukti bayar privat
- [ ] Uji view laporan dengan data contoh
- [ ] Uji soft delete meja/menu

---

*ERD & skema database v1.0 — selaras dengan PRD Lentera Resto v1.4.*
