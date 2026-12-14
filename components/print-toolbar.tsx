"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Printer, RefreshCw } from "lucide-react";

interface PrintToolbarProps {
  orderId: string;
  initialMode: "a4" | "80mm";
  initialBw: boolean;
  orderNumber: string;
  printCount: number;
  disabled?: boolean;
}

export function PrintToolbar({
  orderId,
  initialMode,
  initialBw,
  orderNumber,
  printCount,
  disabled,
}: PrintToolbarProps) {
  const [mode, setMode] = useState(initialMode);
  const [bw, setBw] = useState(initialBw);
  const [logged, setLogged] = useState(false);
  const [logging, setLogging] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (mode === "80mm") url.searchParams.set("mode", "80mm");
    else url.searchParams.delete("mode");
    if (bw) url.searchParams.set("bw", "1");
    else url.searchParams.delete("bw");
    window.history.replaceState(null, "", url.toString());
    document.body.dataset.bw = bw ? "1" : "0";
  }, [mode, bw]);

  async function logPrint() {
    try {
      await fetch(`/api/admin/print/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: mode === "a4" ? "A4" : "THERMAL_80MM",
          bw,
          isReprint: logged || printCount > 0,
        }),
      });
      setLogged(true);
    } catch {
      // abaikan bila log gagal
    }
  }

  async function handlePrint() {
    if (disabled) return;
    setLogging(true);
    await logPrint();
    setLogging(false);
    window.print();
  }

  return (
    <div className="no-print sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
      <style>{`@page { size: ${mode === "a4" ? "A4" : "80mm auto"}; margin: ${
        mode === "a4" ? "10mm" : "2mm"
      }; }`}</style>
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/admin/orders" className="btn-ghost">
          <ArrowLeft size={15} /> Kembali
        </Link>
        <div className="flex-1">
          <p className="text-sm font-bold">{orderNumber}</p>
          <p className="text-[11px] text-ink-faint">
            {disabled ? "Belum lunas — cetak setelah verifikasi" : "Siap dicetak"}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-black/10 p-1">
          <button
            onClick={() => setMode("a4")}
            className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${
              mode === "a4" ? "bg-brand-500 text-white" : "text-ink-soft"
            }`}
          >
            A4
          </button>
          <button
            onClick={() => setMode("80mm")}
            className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${
              mode === "80mm" ? "bg-brand-500 text-white" : "text-ink-soft"
            }`}
          >
            80mm
          </button>
        </div>

        <button
          onClick={() => setBw((value) => !value)}
          className={`chip ${bw ? "chip-active" : ""}`}
          title="Hemat tinta"
        >
          <RefreshCw size={13} /> Hemat tinta
        </button>

        <button onClick={handlePrint} disabled={disabled || logging} className="btn-primary">
          {logging ? <Loader2 size={15} className="animate-spin" /> : <Printer size={15} />}
          Cetak
        </button>
      </div>
    </div>
  );
}
