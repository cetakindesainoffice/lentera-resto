"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Armchair,
  Check,
  Loader2,
  LogOut,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

interface TableRow {
  id: string;
  number: string;
  token: string;
  active: boolean;
  order: number;
  deletedAt: string | null;
  url: string;
  qr_image_url: string;
  sesi_aktif: boolean;
  sesi_id: string | null;
  dibuka_pada: string | null;
  jumlah_pesanan: number;
  belum_lunas: number;
  total_belum_lunas: number;
}

export default function AdminTablesPage() {
  const [tables, setTables] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [number, setNumber] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TableRow | null>(null);
  const [closing, setClosing] = useState<TableRow | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/tables", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setTables(payload.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    if (!number.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menambah meja");
      setNumber("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah meja");
    } finally {
      setCreating(false);
    }
  }

  async function toggle(table: TableRow) {
    setBusyId(table.id);
    try {
      await fetch(`/api/admin/tables/${table.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !table.active }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function regenerate(table: TableRow) {
    setBusyId(table.id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/tables/${table.id}/regenerate`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal membuat QR baru");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat QR baru");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(table: TableRow) {
    setBusyId(table.id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/tables/${table.id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menghapus meja");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus meja");
    } finally {
      setBusyId(null);
    }
  }

  async function closeTable(table: TableRow) {
    setBusyId(table.id);
    setError(null);
    try {
      const response = await fetch(`/api/tables/${table.id}/close`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menutup meja");
      setClosing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menutup meja");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight">Meja &amp; QR</h1>
        <p className="text-sm text-ink-soft">
          {tables.length} meja · setiap QR membuka menu meja terkait.
        </p>
      </header>

      <section className="card p-4">
        <label className="label" htmlFor="table-number">
          Tambah Meja
        </label>
        <div className="flex gap-2">
          <input
            id="table-number"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") create();
            }}
            placeholder="Nomor meja, mis. 09"
            className="input"
            maxLength={12}
          />
          <button
            onClick={create}
            disabled={creating || !number.trim()}
            className="btn-primary shrink-0"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Tambah
          </button>
        </div>
        {error && (
          <p className="mt-2 rounded-lg bg-red-50 p-2 text-[12px] text-red-700">{error}</p>
        )}
      </section>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-56 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <article key={table.id} className="card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-black/5 px-3 py-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-100 text-sm font-extrabold text-brand-700">
                  {table.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold">Meja {table.number}</p>
                  <p className="text-[10px] text-ink-faint">
                    {table.sesi_aktif
                      ? `Sesi aktif · ${table.jumlah_pesanan} pesanan${
                          table.belum_lunas ? ` · ${table.belum_lunas} belum lunas` : ""
                        }`
                      : "Kosong"}
                  </p>
                </div>
                <span
                  className={`h-2 w-2 rounded-full ${
                    table.active ? "bg-emerald-500" : "bg-black/20"
                  }`}
                />
              </div>

              <button
                onClick={() => setPreview(table)}
                className="group flex items-center justify-center bg-white p-3"
                aria-label={`Lihat QR meja ${table.number}`}
              >
                <img
                  src={`${table.qr_image_url}?size=256`}
                  alt={`QR Meja ${table.number}`}
                  className="h-32 w-32 rounded-lg border border-black/5"
                />
              </button>

              {table.sesi_aktif && (
                <div className="border-t border-black/5 bg-amber-50/60 px-2 py-1.5">
                  <button
                    onClick={() => setClosing(table)}
                    disabled={busyId === table.id}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    {busyId === table.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <LogOut size={13} />
                    )}
                    Tutup Meja
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1 border-t border-black/5 bg-stone-50/60 px-2 py-1.5">
                <button
                  onClick={() => toggle(table)}
                  disabled={busyId === table.id}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                    table.active ? "text-emerald-600" : "text-ink-faint"
                  }`}
                >
                  {busyId === table.id ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : table.active ? (
                    "Aktif"
                  ) : (
                    "Nonaktif"
                  )}
                </button>
                <span className="flex-1" />
                <a
                  href={`/m/${table.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-white"
                  aria-label="Buka menu"
                >
                  <QrCode size={14} />
                </a>
                <button
                  onClick={() => regenerate(table)}
                  disabled={busyId === table.id}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-white"
                  aria-label="Regenerate QR"
                  title="Buat token QR baru"
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  onClick={() => remove(table)}
                  disabled={busyId === table.id}
                  className="grid h-8 w-8 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                  aria-label="Hapus meja"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}

          {tables.length === 0 && (
            <div className="card col-span-full flex flex-col items-center gap-2 p-10 text-center">
              <Armchair size={28} className="text-ink-faint" />
              <p className="text-sm font-bold">Belum ada meja</p>
            </div>
          )}
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-float"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-faint">
              Lentera Resto
            </p>
            <p className="text-lg font-extrabold">Meja {preview.number}</p>
            <img
              src={`${preview.qr_image_url}?size=640`}
              alt={`QR Meja ${preview.number}`}
              className="mx-auto mt-3 h-56 w-56"
            />
            <p className="mt-2 text-[11px] text-ink-soft">Scan untuk melihat menu &amp; memesan</p>
            <div className="mt-3 flex gap-2">
              <a
                href={`/print/qr/${preview.id}`}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost flex-1"
              >
                <Printer size={15} /> Cetak
              </a>
              <button onClick={() => setPreview(null)} className="btn-dark flex-1">
                <X size={15} /> Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {closing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-float animate-slideUp">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                <LogOut size={20} />
              </span>
              <div>
                <h2 className="text-base font-extrabold">Tutup meja {closing.number}?</h2>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Sesi yang sedang berjalan akan ditutup. Pelanggan berikutnya yang scan QR
                  akan memulai pesanan dari awal tanpa melihat pesanan sebelumnya.
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-stone-50 p-3 text-[12px] text-ink-soft">
              <p>
                <b className="text-ink">{closing.jumlah_pesanan}</b> pesanan pada sesi ini
                {closing.belum_lunas > 0 ? (
                  <>
                    , <b className="text-amber-700">{closing.belum_lunas}</b> belum lunas
                    (Rp {closing.total_belum_lunas.toLocaleString("id-ID")}).
                  </>
                ) : (
                  "."
                )}
              </p>
              {closing.belum_lunas > 0 && (
                <p className="mt-1 text-[11px] text-amber-700">
                  Pesanan yang belum lunas tetap tercatat di antrean kasir.
                </p>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={() => setClosing(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={() => closeTable(closing)}
                disabled={busyId === closing.id}
                className="btn-primary flex-1"
              >
                {busyId === closing.id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <LogOut size={16} />
                )}
                Tutup Meja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
