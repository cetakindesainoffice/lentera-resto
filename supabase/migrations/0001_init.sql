-- Lentera Resto — Supabase schema
-- Run this once in Supabase Dashboard -> SQL Editor (or via Supabase CLI).
-- Only the service role (server) touches these tables; RLS is enabled with no
-- client policies.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('ADMIN', 'KASIR', 'DAPUR');
exception when duplicate_object then null; end $$;

do $$ begin
  create type session_status as enum ('OPEN', 'CLOSED');
exception when duplicate_object then null; end $$;

do $$ begin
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
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('BELUM_BAYAR', 'MENUNGGU_VERIFIKASI', 'LUNAS', 'DITOLAK');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('QRIS', 'CASH');
exception when duplicate_object then null; end $$;

do $$ begin
  create type print_mode as enum ('A4', 'THERMAL_80MM');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.next_order_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  d date := (now() at time zone 'Asia/Jakarta')::date;
  seq int;
begin
  insert into public.order_number_counters (tanggal, last_seq)
  values (d, 1)
  on conflict (tanggal) do update
    set last_seq = public.order_number_counters.last_seq + 1
  returning last_seq into seq;

  return 'LR-' || to_char(d, 'YYYYMMDD') || '-' || lpad(seq::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Restaurant (singleton)
-- ---------------------------------------------------------------------------
create table if not exists public.restaurant (
  id                 smallint primary key default 1 check (id = 1),
  name               text not null default 'Lentera Resto',
  logo_url           text,
  address            text not null default '',
  phone              text not null default '',
  open_time          text not null default '10:00',
  close_time         text not null default '22:00',
  qris_image_url     text,
  primary_color      text not null default '#F97316',
  banner_url         text,
  welcome_text       text not null default 'Selamat datang di Lentera Resto',
  footer_text        text not null default 'Terima kasih • IG @lenteraresto',
  default_print_mode print_mode not null default 'A4',
  default_bw         boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Staff users
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  role          user_role not null default 'KASIR',
  active        boolean not null default true,
  password_hash text not null,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists uq_users_email on public.users (lower(email));

-- ---------------------------------------------------------------------------
-- Tables & sessions
-- ---------------------------------------------------------------------------
create table if not exists public.dining_tables (
  id         uuid primary key default gen_random_uuid(),
  number     text not null,
  token      uuid not null unique default gen_random_uuid(),
  active     boolean not null default true,
  sort_order int not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_dining_tables_number
  on public.dining_tables (lower(number))
  where deleted_at is null;

create table if not exists public.table_sessions (
  id         uuid primary key default gen_random_uuid(),
  table_id   uuid not null references public.dining_tables(id) on delete restrict,
  token      uuid not null unique default gen_random_uuid(),
  status     session_status not null default 'OPEN',
  opened_at  timestamptz not null default now(),
  closed_at  timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_one_open_session_per_table
  on public.table_sessions (table_id)
  where status = 'OPEN';

-- ---------------------------------------------------------------------------
-- Menu
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  sort_order int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_categories_name on public.categories (lower(name));

create table if not exists public.menu_items (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories(id) on delete restrict,
  name         text not null,
  description  text not null default '',
  price        numeric(12,2) not null default 0 check (price >= 0),
  photo_url    text,
  emoji        text not null default '🍽️',
  gradient     text not null default 'from-orange-400 via-amber-400 to-yellow-300',
  labels       text[] not null default '{}',
  available    boolean not null default true,
  has_variants boolean not null default false,
  variants     jsonb not null default '[]'::jsonb,
  sort_order   int not null default 0,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_menu_items_category on public.menu_items (category_id, sort_order);

-- ---------------------------------------------------------------------------
-- Orders (items/payment/timeline are immutable snapshots stored as JSONB)
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  number         text not null unique,
  session_id     uuid not null references public.table_sessions(id) on delete restrict,
  table_id       uuid not null references public.dining_tables(id) on delete restrict,
  table_number   text not null,
  status         order_status not null default 'MENUNGGU_PEMBAYARAN',
  subtotal       numeric(12,2) not null default 0 check (subtotal >= 0),
  total          numeric(12,2) not null default 0 check (total >= 0),
  note           text,
  items          jsonb not null default '[]'::jsonb,
  payment        jsonb not null,
  timeline       jsonb not null default '[]'::jsonb,
  print_count    int not null default 0,
  last_printed_at timestamptz,
  paid_at        timestamptz,
  completed_at   timestamptz,
  cancelled_at   timestamptz,
  cancel_reason  text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint chk_orders_no_tax check (total = subtotal)
);

create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_session on public.orders (session_id);
create index if not exists idx_orders_table_created on public.orders (table_id, created_at desc);
create index if not exists idx_orders_payment_status on public.orders ((payment->>'status'));

create table if not exists public.order_number_counters (
  tanggal  date primary key,
  last_seq int not null default 0
);

create table if not exists public.idempotency_keys (
  key        text primary key,
  order_id   uuid references public.orders(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.print_logs (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  mode       print_mode not null,
  bw         boolean not null default false,
  is_reprint boolean not null default false,
  printed_at timestamptz not null default now()
);

create index if not exists idx_print_logs_order on public.print_logs (order_id, printed_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_restaurant_updated on public.restaurant;
create trigger trg_restaurant_updated before update on public.restaurant
for each row execute function public.set_updated_at();

drop trigger if exists trg_users_updated on public.users;
create trigger trg_users_updated before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists trg_tables_updated on public.dining_tables;
create trigger trg_tables_updated before update on public.dining_tables
for each row execute function public.set_updated_at();

drop trigger if exists trg_sessions_updated on public.table_sessions;
create trigger trg_sessions_updated before update on public.table_sessions
for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated on public.categories;
create trigger trg_categories_updated before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_items_updated on public.menu_items;
create trigger trg_menu_items_updated before update on public.menu_items
for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Security: enable RLS, no client policies. Service role bypasses RLS.
-- ---------------------------------------------------------------------------
alter table public.restaurant enable row level security;
alter table public.users enable row level security;
alter table public.dining_tables enable row level security;
alter table public.table_sessions enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_number_counters enable row level security;
alter table public.idempotency_keys enable row level security;
alter table public.print_logs enable row level security;

-- ---------------------------------------------------------------------------
-- Storage buckets (public URLs; service role writes)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('menu', 'menu', true),
  ('branding', 'branding', true),
  ('proofs', 'proofs', true)
on conflict (id) do nothing;
