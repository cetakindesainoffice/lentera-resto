"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, Check, ImageIcon, Loader2, RefreshCw, X } from "lucide-react";
import { PaymentBadge } from "@/components/status-badge";
import { formatDateTime, rupiah } from "@/lib/format";
import { deserializeOrder } from "@/lib/orders";
import type { Order } from "@/lib/types";

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"MENUNGGU_VERIFIKASI" | "BELUM_BAYAR" | "DITOLAK" | "LUNAS">(
    "MENUNGGU_VERIFIKASI",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/cashier/orders", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setOrders(payload.data.map(deserializeOrder));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = orders.filter((order) => order.payment.status === filter);

  async function verify(order: Order) {
    setBusyId(order.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatan: "Diverifikasi admin" }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal");
      setMessage(`${order.number} berhasil diverifikasi`);
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusyId(null);
    }
  }

  async function reject() {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    try {
      const response = await fetch(`/api/admin/orders/${rejecting.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal");
      setMessage("Bukti ditolak");
      setRejecting(null);
      setReason("");
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusyId(null);
    }
  }

  const counts = {
    MENUNGGU_VERIFIKASI: orders.filter((o) => o.payment.status === "MENUNGGU_VERIFIKASI").length,
    BELUM_BAYAR: orders.filter((o) => o.payment.status === "BELUM_BAYAR").length,
    DITOLAK: orders.filter((o) => o.payment.status === "DITOLAK").length,
    LUNAS: orders.filter((o) => o.payment.status === "LUNAS").length,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Pembayaran</h1>
          <p className="text-sm text-ink-soft">Verifikasi bukti QRIS & konfirmasi tunai.</p>
        </div>
        <button onClick={load} className="btn-ghost">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Muat Ulang
        </button>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: "MENUNGGU_VERIFIKASI", label: "Menunggu Verifikasi" },
            { key: "BELUM_BAYAR", label: "Belum Bayar" },
            { key: "DITOLAK", label: "Ditolak" },
            { key: "LUNAS", label: "Lunas" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`chip ${filter === tab.key ? "chip-active" : ""}`}
          >
            {tab.label}
            <span
              className={`rounded-full px-1.5 text-[10px] font-bold ${
                filter === tab.key ? "bg-white/25" : "bg-black/5"
              }`}
            >
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {message && (
        <p className="rounded-xl border border-sky-200 bg-sky-50 p-2.5 text-[12px] text-sky-800">
          {message}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-28 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink-soft">
          Tidak ada pembayaran pada kategori ini.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <article key={order.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold">{order.number}</p>
                  <p className="text-[11px] text-ink-faint">
                    Meja {order.tableNumber} · {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <PaymentBadge status={order.payment.status} />
                  <span className="text-sm font-extrabold">{rupiah(order.total)}</span>
                  <span className="text-[10px] uppercase tracking-wide text-ink-faint">
                    {order.payment.method === "QRIS" ? "QRIS" : "Tunai"}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex gap-3">
                {order.payment.method === "CASH" ? (
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Banknote size={24} />
                  </div>
                ) : order.payment.proofUrl ? (
                  <a
                    href={order.payment.proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/10"
                  >
                    <img
                      src={order.payment.proofUrl}
                      alt="Bukti"
                      className="h-full w-full object-cover"
                    />
                  </a>
                ) : (
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    <ImageIcon size={22} />
                  </div>
                )}
                <ul className="min-w-0 flex-1 space-y-0.5">
                  {order.items.slice(0, 3).map((item, index) => (
                    <li key={index} className="truncate text-[12px] text-ink-soft">
                      <b className="text-ink">{item.qty}×</b> {item.name}
                    </li>
                  ))}
                  {order.items.length > 3 && (
                    <li className="text-[11px] text-ink-faint">
                      +{order.items.length - 3} item
                    </li>
                  )}
                </ul>
              </div>

              {order.payment.rejectionReason && (
                <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11px] text-red-700">
                  Alasan tolak: {order.payment.rejectionReason}
                </p>
              )}

              {(order.payment.status === "MENUNGGU_VERIFIKASI" ||
                (order.payment.status === "BELUM_BAYAR" &&
                  order.payment.method === "CASH")) && (
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      setRejecting(order);
                      setReason("");
                    }}
                    className="btn-danger flex-1"
                  >
                    <X size={15} /> Tolak
                  </button>
                  <button
                    onClick={() => verify(order)}
                    disabled={busyId === order.id}
                    className="btn-primary flex-[1.4]"
                  >
                    {busyId === order.id ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Check size={15} />
                    )}
                    Verifikasi Lunas
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-float">
            <h2 className="text-base font-extrabold">Tolak bukti</h2>
            <p className="mt-1 text-[12px] text-ink-soft">
              {rejecting.number} · {rupiah(rejecting.total)}
            </p>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
              placeholder="Alasan penolakan"
              className="input mt-3 resize-none"
            />
            <div className="mt-3 flex gap-2">
              <button onClick={() => setRejecting(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={reject}
                disabled={!reason.trim() || busyId === rejecting.id}
                className="btn-danger flex-1"
              >
                Tolak
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
