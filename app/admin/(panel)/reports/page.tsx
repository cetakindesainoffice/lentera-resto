"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, FileSpreadsheet, FileText, Loader2, TrendingUp } from "lucide-react";
import { rupiah } from "@/lib/format";

interface Summary {
  omzet: number;
  jumlah_pesanan: number;
  rata_rata: number;
  metode: {
    QRIS: { jumlah: number; total: number };
    CASH: { jumlah: number; total: number };
  };
}

interface ReportData {
  periode: { from: string; to: string };
  summary: Summary;
  top_menu: { menuItemId: string; name: string; qty: number; omzet: number }[];
  hourly: { jam: number; jumlah_pesanan: number }[];
  daily: { tanggal: string; omzet: number; pesanan: number }[];
}

function todayJakarta() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default function AdminReportsPage() {
  const [from, setFrom] = useState(daysAgo(6));
  const [to, setTo] = useState(todayJakarta());
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (fromDate: string, toDate: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/reports?from=${fromDate}&to=${toDate}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (response.ok) setData(payload.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(from, to);
  }, [load, from, to]);

  const maxDaily = Math.max(1, ...(data?.daily.map((entry) => entry.omzet) ?? [1]));
  const maxHourly = Math.max(1, ...(data?.hourly.map((entry) => entry.jumlah_pesanan) ?? [1]));

  const exportBase = `/api/admin/reports/export?from=${from}&to=${to}`;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Laporan</h1>
          <p className="text-sm text-ink-soft">Hanya menghitung pesanan lunas (Asia/Jakarta).</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <span className="label">Dari</span>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="input py-2"
            />
          </div>
          <div>
            <span className="label">Sampai</span>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="input py-2"
            />
          </div>
          <a
            href={`${exportBase}&format=xlsx`}
            className="btn-ghost"
            download
            aria-label="Unduh laporan Excel"
          >
            <FileSpreadsheet size={15} /> Excel
          </a>
          <a
            href={`${exportBase}&format=pdf`}
            className="btn-ghost"
            download
            aria-label="Unduh laporan PDF"
          >
            <FileText size={15} /> PDF
          </a>
        </div>
      </header>

      {loading || !data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-24 w-full" />
          ))}
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                Omzet
              </p>
              <p className="text-xl font-extrabold text-emerald-600">
                {rupiah(data.summary.omzet)}
              </p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                Pesanan Lunas
              </p>
              <p className="text-xl font-extrabold">{data.summary.jumlah_pesanan}</p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                Rata-rata / Pesanan
              </p>
              <p className="text-xl font-extrabold">{rupiah(data.summary.rata_rata)}</p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                Metode
              </p>
              <p className="text-[13px] font-semibold">
                QRIS {rupiah(data.summary.metode.QRIS.total)}
              </p>
              <p className="text-[13px] font-semibold">
                Tunai {rupiah(data.summary.metode.CASH.total)}
              </p>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card p-4">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
                <BarChart3 size={16} className="text-brand-600" /> Omzet Harian
              </h2>
              {data.daily.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-ink-soft">Belum ada data.</p>
              ) : (
                <div className="flex h-40 items-end gap-2">
                  {data.daily.map((entry) => (
                    <div key={entry.tanggal} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[9px] font-semibold text-ink-soft">
                        {Math.round(entry.omzet / 1000)}k
                      </span>
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-brand-500 to-amber-300"
                        style={{
                          height: `${Math.max(4, (entry.omzet / maxDaily) * 100)}%`,
                        }}
                      />
                      <span className="text-[9px] text-ink-faint">
                        {entry.tanggal.slice(8, 10)}/{entry.tanggal.slice(5, 7)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-4">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
                <TrendingUp size={16} className="text-sky-600" /> Jam Ramai
              </h2>
              {data.hourly.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-ink-soft">Belum ada data.</p>
              ) : (
                <div className="flex h-40 items-end gap-1.5">
                  {data.hourly.map((entry) => (
                    <div key={entry.jam} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[9px] font-semibold text-ink-soft">
                        {entry.jumlah_pesanan}
                      </span>
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-sky-500 to-cyan-300"
                        style={{
                          height: `${Math.max(4, (entry.jumlah_pesanan / maxHourly) * 100)}%`,
                        }}
                      />
                      <span className="text-[9px] text-ink-faint">{entry.jam}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="card">
            <div className="border-b border-black/5 px-4 py-3">
              <h2 className="text-sm font-bold">Menu Terlaris</h2>
            </div>
            {data.top_menu.length === 0 ? (
              <p className="p-6 text-center text-[12px] text-ink-soft">Belum ada penjualan.</p>
            ) : (
              <div className="divide-y divide-black/5">
                {data.top_menu.map((item, index) => (
                  <div key={item.menuItemId} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                      {item.name}
                    </span>
                    <span className="text-[11px] text-ink-faint">{item.qty} porsi</span>
                    <span className="w-24 text-right text-[13px] font-bold">
                      {rupiah(item.omzet)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-[12px] text-ink-faint">
          <Loader2 size={13} className="animate-spin" /> Memuat laporan…
        </div>
      )}
    </div>
  );
}
