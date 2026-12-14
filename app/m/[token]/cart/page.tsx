"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCustomer } from "@/components/customer-provider";
import { rupiah } from "@/lib/format";

export default function CartPage() {
  const { token, data, cartViews, subtotal, updateQty, removeLine, clearCart, noteKey } =
    useCustomer();
  const [note, setNote] = useState("");
  const [noteHydratedKey, setNoteHydratedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!noteKey) {
      setNote("");
      setNoteHydratedKey(null);
      return;
    }
    setNote(localStorage.getItem(noteKey) ?? "");
    setNoteHydratedKey(noteKey);
  }, [noteKey]);

  useEffect(() => {
    if (!noteKey || noteHydratedKey !== noteKey) return;
    localStorage.setItem(noteKey, note);
  }, [note, noteKey, noteHydratedKey]);

  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-32">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-black/5 bg-cream/90 px-4 py-3 backdrop-blur">
        <Link
          href={`/m/${token}`}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
          aria-label="Kembali"
        >
          <ChevronLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="text-base font-extrabold leading-tight">Keranjang</h1>
          <p className="text-xs text-ink-faint">Meja {data?.table.number ?? "-"}</p>
        </div>
        {cartViews.length > 0 && (
          <button onClick={clearCart} className="text-xs font-semibold text-red-500">
            Kosongkan
          </button>
        )}
      </header>

      <div className="space-y-3 px-4 pt-4">
        {cartViews.length === 0 && (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500">
              <ShoppingBag size={26} />
            </span>
            <p className="text-base font-bold">Keranjang masih kosong</p>
            <p className="text-sm text-ink-soft">Yuk pilih menu favoritmu dulu.</p>
            <Link href={`/m/${token}`} className="btn-primary mt-1">
              Lihat Menu
            </Link>
          </div>
        )}

        {cartViews.map((view) => (
          <div key={view.key} className="card flex gap-3 p-3">
            {view.item.photoUrl ? (
              <img
                src={view.item.photoUrl}
                alt={view.item.name}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div
                className={`grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${view.item.gradient}`}
              >
                <span className="text-3xl">{view.item.emoji}</span>
              </div>
            )}
            <div className="flex flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold leading-tight">{view.item.name}</p>
                  {view.variantText && (
                    <p className="text-[11px] text-ink-soft">{view.variantText}</p>
                  )}
                  {view.note && (
                    <p className="text-[11px] italic text-ink-faint">“{view.note}”</p>
                  )}
                </div>
                <button
                  onClick={() => removeLine(Number(view.key))}
                  className="text-ink-faint hover:text-red-500"
                  aria-label="Hapus"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center gap-1 rounded-lg border border-black/10 p-0.5">
                  <button
                    onClick={() => updateQty(Number(view.key), view.qty - 1)}
                    className="grid h-8 w-8 place-items-center rounded-md hover:bg-black/5"
                    aria-label="Kurangi"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-7 text-center text-sm font-bold">{view.qty}</span>
                  <button
                    onClick={() => updateQty(Number(view.key), view.qty + 1)}
                    className="grid h-8 w-8 place-items-center rounded-md hover:bg-black/5"
                    aria-label="Tambah"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <p className="text-sm font-extrabold">{rupiah(view.subtotal)}</p>
              </div>
            </div>
          </div>
        ))}

        {cartViews.length > 0 && (
          <div className="card p-4">
            <label className="label" htmlFor="order-note">
              Catatan Pesanan (opsional)
            </label>
            <textarea
              id="order-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={240}
              placeholder="Contoh: pisah sambal, tanpa es"
              className="input resize-none"
            />
          </div>
        )}
      </div>

      {cartViews.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur safe-bottom">
          <div className="mx-auto max-w-3xl">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-ink-soft">Total (tanpa pajak)</span>
              <span className="text-lg font-extrabold">{rupiah(subtotal)}</span>
            </div>
            <Link href={`/m/${token}/checkout`} className="btn-primary w-full py-3">
              Lanjut ke Pembayaran
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
