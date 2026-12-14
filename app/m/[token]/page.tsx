"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, ReceiptText, Search, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useCustomer } from "@/components/customer-provider";
import { ItemSheet } from "@/components/item-sheet";
import { Logo } from "@/components/logo";
import { OrderStatusBadge } from "@/components/status-badge";
import { formatDateTime, rupiah } from "@/lib/format";
import type { MenuItem, OrderStatus, PaymentStatus } from "@/lib/types";

interface SessionOrderSummary {
  id: string;
  number: string;
  status: OrderStatus;
  status_bayar: PaymentStatus;
  metode_bayar: "QRIS" | "CASH";
  total: number;
  created_at: string;
}

export default function MenuPage() {
  const { token, data, loading, error, cartViews, itemCount, subtotal, addToCart } =
    useCustomer();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [orders, setOrders] = useState<SessionOrderSummary[]>([]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!data) return;
    let active = true;

    async function loadOrders() {
      try {
        const response = await fetch("/api/public/session", { cache: "no-store" });
        const payload = await response.json();
        if (response.ok && active) setOrders(payload.data.orders ?? []);
      } catch {
        // abaikan, coba lagi pada polling berikutnya
      }
    }

    loadOrders();
    const timer = setInterval(loadOrders, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [data]);

  const activeOrders = orders.filter(
    (order) => order.status !== "SELESAI" && order.status !== "DIBATALKAN",
  );
  const latestActiveOrder = activeOrders[activeOrders.length - 1] ?? null;

  const categories = useMemo(() => {
    if (!data) return [];
    const filtered = data.categories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) =>
          item.name.toLowerCase().includes(query.trim().toLowerCase()),
        ),
      }))
      .filter((category) => category.items.length > 0);
    return activeCategory === "all"
      ? filtered
      : filtered.filter((category) => category.id === activeCategory);
  }, [data, query, activeCategory]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <div className="skeleton h-28 w-full" />
        <div className="mt-6 flex gap-2">
          <div className="skeleton h-10 w-20" />
          <div className="skeleton h-10 w-24" />
          <div className="skeleton h-10 w-20" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-56 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-3xl bg-brand-100 text-3xl">
          🏮
        </span>
        <h1 className="text-xl font-extrabold">Meja tidak tersedia</h1>
        <p className="text-sm text-ink-soft">{error ?? "QR tidak dikenali."}</p>
        <Link href="/" className="btn-primary">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-28">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-2">
            <span className="badge border-brand-200 bg-brand-50 text-brand-700">
              Meja {data.table.number}
            </span>
            <Link
              href={`/m/${token}/orders`}
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
              aria-label="Pesanan Saya"
              title="Pesanan Saya"
            >
              <ReceiptText size={18} />
              {activeOrders.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                  {activeOrders.length}
                </span>
              )}
            </Link>
            <Link
              href={`/m/${token}/cart`}
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
              aria-label="Keranjang"
            >
              <ShoppingBag size={18} />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-400 to-amber-300 p-5 text-white shadow-card">
          {data.restaurant.bannerUrl && (
            <img
              src={data.restaurant.bannerUrl}
              alt="Banner"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          )}
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
              {data.restaurant.name}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight">
              {data.restaurant.welcomeText}
            </h1>
            <p className="mt-1 text-sm text-white/85">
              Pilih menu favorit, pesan langsung dari meja.
            </p>
          </div>
          <span className="pointer-events-none absolute -bottom-6 -right-2 text-8xl opacity-25">
            🏮
          </span>
        </div>

        {latestActiveOrder && (
          <Link
            href={`/m/${token}/order/${latestActiveOrder.id}`}
            className="card mt-3 flex items-center gap-3 border-brand-100 bg-brand-50/60 p-3 transition hover:shadow-float"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
              <ReceiptText size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-brand-700">
                Pesanan aktif
              </p>
              <p className="truncate text-sm font-extrabold">{latestActiveOrder.number}</p>
              <p className="text-[11px] text-ink-soft">
                {formatDateTime(latestActiveOrder.created_at)} · {rupiah(latestActiveOrder.total)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <OrderStatusBadge status={latestActiveOrder.status} />
              {activeOrders.length > 1 && (
                <span className="text-[10px] font-semibold text-brand-700">
                  +{activeOrders.length - 1} pesanan lain
                </span>
              )}
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-ink-faint">
                Lihat status <ChevronRight size={11} />
              </span>
            </div>
          </Link>
        )}

        {!latestActiveOrder && orders.length > 0 && (
          <Link
            href={`/m/${token}/orders`}
            className="mt-3 flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-[12px] font-semibold text-ink-soft transition hover:border-black/20"
          >
            <ReceiptText size={16} className="text-brand-600" />
            Lihat {orders.length} pesanan sebelumnya
            <ChevronRight size={15} className="ml-auto" />
          </Link>
        )}

        <div className="relative mt-4">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari menu..."
            className="input pl-10"
          />
        </div>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <button
            onClick={() => setActiveCategory("all")}
            className={`chip ${activeCategory === "all" ? "chip-active" : ""}`}
          >
            Semua
          </button>
          {data.categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={`chip ${activeCategory === category.id ? "chip-active" : ""}`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-7">
          {categories.map((category) => (
            <section key={category.id}>
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
                {category.name}
                <span className="text-xs font-medium text-ink-faint">
                  {category.items.length} menu
                </span>
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {category.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => item.available && setSelectedItem(item)}
                    className={`group overflow-hidden rounded-2xl border border-black/5 bg-white text-left shadow-card transition ${
                      item.available
                        ? "hover:-translate-y-0.5 hover:shadow-float"
                        : "cursor-not-allowed opacity-70"
                    }`}
                  >
                    <div className="relative">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.name}
                          className={`h-28 w-full object-cover ${item.available ? "" : "grayscale"}`}
                        />
                      ) : (
                        <div
                          className={`grid h-28 w-full place-items-center bg-gradient-to-br ${item.gradient} ${
                            item.available ? "" : "grayscale"
                          }`}
                        >
                          <span className="text-5xl drop-shadow-sm">{item.emoji}</span>
                        </div>
                      )}
                      {item.labels.includes("Best Seller") && (
                        <span className="absolute left-2 top-2 rounded-full bg-ink/85 px-2 py-1 text-[10px] font-bold text-white">
                          ★ Best Seller
                        </span>
                      )}
                      {!item.available && (
                        <span className="absolute inset-0 grid place-items-center bg-ink/45 text-sm font-extrabold uppercase tracking-wide text-white">
                          Habis
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5 p-3">
                      <p className="line-clamp-1 text-sm font-bold leading-tight">
                        {item.name}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-ink-faint">
                        {item.description}
                      </p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-brand-600">
                          {rupiah(item.price)}
                        </span>
                        {item.available && (
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-500 text-white transition group-hover:scale-110">
                            +
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}

          {categories.length === 0 && (
            <div className="card flex flex-col items-center gap-2 p-10 text-center">
              <UtensilsCrossed size={30} className="text-ink-faint" />
              <p className="text-sm font-semibold">Menu tidak ditemukan</p>
              <p className="text-xs text-ink-soft">Coba kata kunci lain.</p>
            </div>
          )}
        </div>
      </div>

      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur safe-bottom">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-ink-soft">{itemCount} item</p>
              <p className="text-base font-extrabold">{rupiah(subtotal)}</p>
            </div>
            <Link href={`/m/${token}/cart`} className="btn-primary">
              Lihat Keranjang
            </Link>
          </div>
        </div>
      )}

      <ItemSheet
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAdd={(item, qty, optionIds, note) => {
          addToCart(item, qty, optionIds, note);
          setToast(`${item.name} ditambahkan`);
        }}
      />

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-white shadow-float animate-pop">
          {toast}
        </div>
      )}
    </div>
  );
}
