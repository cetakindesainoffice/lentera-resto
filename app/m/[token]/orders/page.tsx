"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ReceiptText, RefreshCw } from "lucide-react";
import { useCustomer } from "@/components/customer-provider";
import { OrderStatusBadge, PaymentBadge } from "@/components/status-badge";
import { formatDateTime, rupiah } from "@/lib/format";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";

interface SessionOrder {
  id: string;
  number: string;
  status: OrderStatus;
  status_bayar: PaymentStatus;
  metode_bayar: "QRIS" | "CASH";
  total: number;
  created_at: string;
}

export default function OrdersPage() {
  const { token, data } = useCustomer();
  const [orders, setOrders] = useState<SessionOrder[]>([]);
  const [bill, setBill] = useState<{ total: number; paid: number; unpaid: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/public/session", { cache: "no-store" });
        const payload = await response.json();
        if (response.ok && active) {
          setOrders(payload.data.orders ?? []);
          setBill(payload.data.bill ?? null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    const timer = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-black/5 bg-cream/90 px-4 py-3 backdrop-blur">
        <Link
          href={`/m/${token}`}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
          aria-label="Kembali"
        >
          <ChevronLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="text-base font-extrabold leading-tight">Pesanan Saya</h1>
          <p className="text-xs text-ink-faint">Meja {data?.table.number ?? "-"}</p>
        </div>
      </header>

      <div className="space-y-3 px-4 pt-4">
        {bill && orders.length > 0 && (
          <section className="card bg-ink p-4 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
              Total Tagihan Meja
            </p>
            <p className="mt-1 text-2xl font-extrabold">{rupiah(bill.total)}</p>
            <div className="mt-2 flex gap-4 text-[12px]">
              <span className="text-emerald-300">Lunas {rupiah(bill.paid)}</span>
              {bill.unpaid > 0 && (
                <span className="text-amber-300">Belum {rupiah(bill.unpaid)}</span>
              )}
            </div>
          </section>
        )}

        {loading && (
          <>
            <div className="skeleton h-24 w-full" />
            <div className="skeleton h-24 w-full" />
          </>
        )}

        {!loading && orders.length === 0 && (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500">
              <ReceiptText size={26} />
            </span>
            <p className="text-base font-bold">Belum ada pesanan</p>
            <p className="text-sm text-ink-soft">Pesananmu di meja ini akan muncul di sini.</p>
            <Link href={`/m/${token}`} className="btn-primary mt-1">
              Lihat Menu
            </Link>
          </div>
        )}

        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/m/${token}/order/${order.id}`}
            className="card block p-4 transition hover:shadow-float"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold">{order.number}</p>
                <p className="text-[11px] text-ink-faint">{formatDateTime(order.created_at)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <OrderStatusBadge status={order.status} />
                <PaymentBadge status={order.status_bayar} />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-dashed border-black/10 pt-2.5">
              <span className="text-[12px] text-ink-soft">
                {order.metode_bayar === "QRIS" ? "QRIS" : "Tunai"}
              </span>
              <span className="text-sm font-extrabold">{rupiah(order.total)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
