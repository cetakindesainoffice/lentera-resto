"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Printer, ReceiptText, RefreshCw, Search, X } from "lucide-react";
import { OrderStatusBadge, PaymentBadge } from "@/components/status-badge";
import { formatDateTime, ORDER_STATUS_LABEL, rupiah } from "@/lib/format";
import { deserializeOrder } from "@/lib/orders";
import type { Order, OrderStatus } from "@/lib/types";

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "MENUNGGU_PEMBAYARAN", label: "Menunggu Pembayaran" },
  { value: "MENUNGGU_VERIFIKASI", label: "Menunggu Verifikasi" },
  { value: "DITERIMA", label: "Diterima" },
  { value: "DIPROSES", label: "Diproses" },
  { value: "SIAP", label: "Siap" },
  { value: "DISAJIKAN", label: "Disajikan" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DIBATALKAN", label: "Dibatalkan" },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setOrders(payload.data.map(deserializeOrder));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      orders
        .filter((order) => (status === "all" ? true : order.status === status))
        .filter((order) =>
          query
            ? order.number.toLowerCase().includes(query.toLowerCase()) ||
              order.tableNumber.toLowerCase().includes(query.toLowerCase())
            : true,
        ),
    [orders, status, query],
  );

  async function refreshDetail(id: string) {
    const response = await fetch(`/api/admin/orders/${id}`, { cache: "no-store" });
    const payload = await response.json();
    if (response.ok) setDetail(deserializeOrder(payload.data));
  }

  async function advance(order: Order, next: OrderStatus, reason?: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal mengubah status");
      setDetail(deserializeOrder(payload.data));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status");
    } finally {
      setBusy(false);
    }
  }

  const nextActions = (order: Order) => {
    switch (order.status) {
      case "SIAP":
        return [{ to: "DISAJIKAN" as OrderStatus, label: "Tandai Disajikan" }];
      case "DISAJIKAN":
        return [{ to: "SELESAI" as OrderStatus, label: "Selesaikan Pesanan" }];
      case "DITERIMA":
        return [
          { to: "DIPROSES" as OrderStatus, label: "Mulai Proses" },
          { to: "DIBATALKAN" as OrderStatus, label: "Batalkan" },
        ];
      case "DIPROSES":
        return [
          { to: "SIAP" as OrderStatus, label: "Tandai Siap" },
          { to: "DIBATALKAN" as OrderStatus, label: "Batalkan" },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Pesanan</h1>
          <p className="text-sm text-ink-soft">{orders.length} pesanan tercatat</p>
        </div>
        <button onClick={load} className="btn-ghost">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Muat Ulang
        </button>
      </header>

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[180px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nomor / meja…"
            className="input py-2 pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="input w-auto py-2"
        >
          {STATUS_FILTERS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="skeleton h-16 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-12 text-center">
          <ReceiptText size={28} className="text-ink-faint" />
          <p className="text-sm font-bold">Tidak ada pesanan</p>
          <p className="text-[13px] text-ink-soft">Coba ubah filter atau buat pesanan demo.</p>
        </div>
      ) : (
        <div className="card divide-y divide-black/5">
          {filtered.map((order) => (
            <button
              key={order.id}
              onClick={() => setDetail(order)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-stone-50"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{order.number}</p>
                <p className="text-[11px] text-ink-faint">
                  Meja {order.tableNumber} · {formatDateTime(order.createdAt)} ·{" "}
                  {order.items.reduce((sum, item) => sum + item.qty, 0)} item
                </p>
              </div>
              <div className="hidden sm:flex sm:flex-col sm:items-end sm:gap-1">
                <OrderStatusBadge status={order.status} />
                <PaymentBadge status={order.payment.status} />
              </div>
              <p className="text-sm font-extrabold">{rupiah(order.total)}</p>
            </button>
          ))}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={() => setDetail(null)}>
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-float"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between border-b border-black/5 px-5 py-4">
              <div>
                <p className="text-base font-extrabold">{detail.number}</p>
                <p className="text-[11px] text-ink-faint">
                  Meja {detail.tableNumber} · {formatDateTime(detail.createdAt)}
                </p>
                <div className="mt-1.5 flex gap-1">
                  <OrderStatusBadge status={detail.status} />
                  <PaymentBadge status={detail.payment.status} />
                </div>
              </div>
              <button
                onClick={() => setDetail(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-ink-soft"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>
            </header>

            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <section>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">
                  Item
                </h3>
                <ul className="space-y-2">
                  {detail.items.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-2 text-[13px]">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {item.qty}× {item.name}
                        </p>
                        {item.variantText && (
                          <p className="text-[11px] text-ink-soft">{item.variantText}</p>
                        )}
                        {item.note && (
                          <p className="text-[11px] italic text-ink-faint">“{item.note}”</p>
                        )}
                      </div>
                      <span className="shrink-0 font-semibold">{rupiah(item.subtotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex items-center justify-between border-t border-dashed border-black/10 pt-2">
                  <span className="text-[12px] text-ink-soft">
                    {detail.payment.method === "QRIS" ? "QRIS" : "Tunai"}
                  </span>
                  <span className="text-base font-extrabold">{rupiah(detail.total)}</span>
                </div>
              </section>

              {detail.payment.proofUrl && (
                <section>
                  <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">
                    Bukti Bayar
                  </h3>
                  <a href={detail.payment.proofUrl} target="_blank" rel="noreferrer">
                    <img
                      src={detail.payment.proofUrl}
                      alt="Bukti"
                      className="max-h-48 rounded-xl border border-black/10 object-contain"
                    />
                  </a>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">
                  Riwayat
                </h3>
                <ol className="space-y-1.5">
                  {detail.timeline.map((entry, index) => (
                    <li key={index} className="flex items-center gap-2 text-[12px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                      <span className="font-semibold">{ORDER_STATUS_LABEL[entry.status]}</span>
                      <span className="text-ink-faint">{formatDateTime(entry.at)}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {error && (
                <p className="rounded-lg bg-red-50 p-2 text-[12px] text-red-700">{error}</p>
              )}
            </div>

            <footer className="space-y-2 border-t border-black/5 bg-white px-5 py-3 safe-bottom">
              <div className="flex gap-2">
                <Link
                  href={`/print/${detail.id}?mode=a4`}
                  target="_blank"
                  className="btn-ghost flex-1"
                >
                  <Printer size={15} /> Struk A4
                </Link>
                <Link
                  href={`/print/${detail.id}?mode=80mm`}
                  target="_blank"
                  className="btn-dark flex-1"
                >
                  <Printer size={15} /> Thermal 80mm
                </Link>
              </div>
              {nextActions(detail).length > 0 && (
                <div className="flex gap-2">
                  {nextActions(detail).map((action) => (
                    <button
                      key={action.to}
                      onClick={() => {
                        const reason =
                          action.to === "DIBATALKAN"
                            ? window.prompt("Alasan pembatalan:", "Dibatalkan oleh admin")
                            : undefined;
                        if (action.to === "DIBATALKAN" && !reason?.trim()) return;
                        advance(detail, action.to, reason ?? undefined);
                      }}
                      disabled={busy}
                      className={
                        action.to === "DIBATALKAN" ? "btn-danger flex-1" : "btn-primary flex-1"
                      }
                    >
                      {busy && <Loader2 size={15} className="animate-spin" />}
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
