"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Banknote,
  ChevronLeft,
  Loader2,
  QrCode,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useCustomer } from "@/components/customer-provider";
import { rupiah } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";

export default function CheckoutPage() {
  const { token, data, cart, cartViews, subtotal, clearCart, noteKey } = useCustomer();
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>("QRIS");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!noteKey) return;
    setNote(localStorage.getItem(noteKey) ?? "");
  }, [noteKey]);

  async function submit() {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      const response = await fetch("/api/public/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          items: cart.map((line) => ({
            menuItemId: line.menuItemId,
            qty: line.qty,
            optionIds: line.optionIds,
            note: line.note,
          })),
          metode_bayar: method,
          catatan: note,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal membuat pesanan");
      }

      clearCart();
      if (noteKey) localStorage.removeItem(noteKey);
      router.push(`/m/${token}/order/${payload.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setSubmitting(false);
    }
  }

  if (cartViews.length === 0) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500">
          <ShoppingBag size={26} />
        </span>
        <h1 className="text-lg font-extrabold">Belum ada item</h1>
        <p className="text-sm text-ink-soft">Keranjangmu kosong, yuk pilih menu dulu.</p>
        <Link href={`/m/${token}`} className="btn-primary">
          Lihat Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-32">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-black/5 bg-cream/90 px-4 py-3 backdrop-blur">
        <Link
          href={`/m/${token}/cart`}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
          aria-label="Kembali"
        >
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-base font-extrabold leading-tight">Pembayaran</h1>
          <p className="text-xs text-ink-faint">Meja {data?.table.number ?? "-"}</p>
        </div>
      </header>

      <div className="space-y-3 px-4 pt-4">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold">Ringkasan Pesanan</h2>
          <div className="space-y-2">
            {cartViews.map((view) => (
              <div key={view.key} className="flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {view.qty}× {view.item.name}
                  </p>
                  {view.variantText && (
                    <p className="text-[11px] text-ink-soft">{view.variantText}</p>
                  )}
                </div>
                <span className="shrink-0 font-semibold">{rupiah(view.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-black/10 pt-3">
            <span className="text-sm text-ink-soft">Total</span>
            <span className="text-lg font-extrabold">{rupiah(subtotal)}</span>
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold">Metode Pembayaran</h2>
          <div className="grid gap-2">
            <button
              onClick={() => setMethod("QRIS")}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                method === "QRIS"
                  ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-100"
                  : "border-black/10 hover:border-black/20"
              }`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
                <QrCode size={20} />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-bold">QRIS</span>
                <span className="block text-[11px] text-ink-soft">
                  Scan, transfer, lalu unggah bukti bayar
                </span>
              </span>
              <span
                className={`h-5 w-5 rounded-full border-2 ${
                  method === "QRIS" ? "border-brand-500 bg-brand-500" : "border-black/20"
                }`}
              />
            </button>

            <button
              onClick={() => setMethod("CASH")}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                method === "CASH"
                  ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-100"
                  : "border-black/10 hover:border-black/20"
              }`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <Banknote size={20} />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-bold">Tunai (Cash)</span>
                <span className="block text-[11px] text-ink-soft">
                  Bayar langsung ke kasir
                </span>
              </span>
              <span
                className={`h-5 w-5 rounded-full border-2 ${
                  method === "CASH" ? "border-brand-500 bg-brand-500" : "border-black/20"
                }`}
              />
            </button>
          </div>
        </section>

        <section className="card p-4">
          <label htmlFor="checkout-note" className="label">
            Catatan Pesanan (opsional)
          </label>
          <textarea
            id="checkout-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={240}
            placeholder="Contoh: tanpa es, sambal dipisah"
            className="input resize-none"
          />
        </section>

        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-[12px] text-sky-800">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          <p>
            Pesanan baru diproses dapur setelah pembayaran <b>diverifikasi kasir</b>.
            Pastikan nominal sesuai.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur safe-bottom">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-ink-soft">Total bayar</p>
            <p className="text-base font-extrabold">{rupiah(subtotal)}</p>
          </div>
          <button onClick={submit} disabled={submitting} className="btn-primary px-6 py-3">
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Memproses…
              </>
            ) : (
              "Buat Pesanan"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
