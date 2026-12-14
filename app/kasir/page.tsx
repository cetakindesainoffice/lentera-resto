"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  Banknote,
  Check,
  ChefHat,
  Clock,
  Image as ImageIcon,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { PaymentBadge } from "@/components/status-badge";
import { USER_ROLE_LABEL, formatTime, minutesSince, rupiah } from "@/lib/format";
import type { UserRole } from "@/lib/types";

interface CashierOrder {
  id: string;
  nomor_pesanan: string;
  table: { nomor_meja: string };
  status: string;
  status_bayar: "BELUM_BAYAR" | "MENUNGGU_VERIFIKASI" | "LUNAS" | "DITOLAK";
  metode_bayar: "QRIS" | "CASH";
  total: number;
  created_at: string;
  jumlah_item: number;
  items: {
    menu_item_id: string;
    nama: string;
    qty: number;
    subtotal: number;
    varian_ringkas: string | null;
    catatan: string | null;
  }[];
  payment: {
    proof: { url: string; name: string | null; uploaded_at: string | null } | null;
    rejection_reason: string | null;
  };
}

interface Meta {
  total: number;
  ringkasan: {
    menunggu_verifikasi: number;
    menunggu_bayar: number;
    omzet_hari_ini: number;
  };
}

interface CashierTable {
  id: string;
  number: string;
  active: boolean;
  sesi_aktif: boolean;
  sesi_id: string | null;
  dibuka_pada: string | null;
  jumlah_pesanan: number;
  pesanan_aktif: number;
  belum_lunas: number;
  total_belum_lunas: number;
}

type Tab = "verifikasi" | "tunai" | "semua";

interface CurrentUser {
  name: string;
  role: UserRole;
}

export default function KasirPage() {
  const router = useRouter();
  const [me, setMe] = useState<CurrentUser | null>(null);
  const [orders, setOrders] = useState<CashierOrder[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tab, setTab] = useState<Tab>("verifikasi");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<CashierOrder | null>(null);
  const [reason, setReason] = useState("");
  const [tables, setTables] = useState<CashierTable[]>([]);
  const [tablesLoading, setTablesLoading] = useState(true);
  const [closing, setClosing] = useState<CashierTable | null>(null);
  const [closingBusy, setClosingBusy] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/cashier/orders", { cache: "no-store" });
      if (response.status === 401) {
        router.push("/admin/login?next=/kasir");
        return;
      }
      const payload = await response.json();
      if (response.ok) {
        setOrders(payload.data);
        setMeta(payload.meta ?? null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [router]);

  const loadTables = useCallback(
    async (silent = false) => {
      if (!silent) setTablesLoading(true);
      try {
        const response = await fetch("/api/cashier/tables", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/admin/login?next=/kasir");
          return;
        }
        const payload = await response.json();
        if (response.ok) setTables(payload.data);
      } finally {
        if (!silent) setTablesLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    load();
    loadTables();
    const timer = setInterval(() => {
      load(true);
      loadTables(true);
    }, 20000);
    return () => clearInterval(timer);
  }, [load, loadTables]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (payload?.data?.user) setMe(payload.data.user);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    if (tab === "verifikasi") {
      return orders.filter((order) => order.status_bayar === "MENUNGGU_VERIFIKASI");
    }
    if (tab === "tunai") {
      return orders.filter(
        (order) => order.metode_bayar === "CASH" && order.status_bayar === "BELUM_BAYAR",
      );
    }
    return orders;
  }, [orders, tab]);

  async function verify(order: CashierOrder) {
    setBusyId(order.id);
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatan: "Diverifikasi kasir" }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal verifikasi");
      setToast({ tone: "ok", text: `${order.nomor_pesanan} lunas — masuk dapur` });
      await load(true);
    } catch (err) {
      setToast({ tone: "err", text: err instanceof Error ? err.message : "Gagal" });
    } finally {
      setBusyId(null);
    }
  }

  async function submitReject() {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    try {
      const response = await fetch(`/api/admin/orders/${rejecting.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menolak");
      setToast({ tone: "ok", text: "Bukti ditolak, pelanggan bisa unggah ulang" });
      setRejecting(null);
      setReason("");
      await load(true);
    } catch (err) {
      setToast({ tone: "err", text: err instanceof Error ? err.message : "Gagal" });
    } finally {
      setBusyId(null);
    }
  }

  async function closeTable(table: CashierTable) {
    setClosingBusy(true);
    try {
      const response = await fetch(`/api/tables/${table.id}/close`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menutup meja");
      setClosing(null);
      setToast({
        tone: "ok",
        text: payload?.data?.pesan ?? `Meja ${table.number} ditutup`,
      });
      await Promise.all([load(true), loadTables(true)]);
    } catch (err) {
      setToast({ tone: "err", text: err instanceof Error ? err.message : "Gagal" });
    } finally {
      setClosingBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-stone-100">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-xl text-white">
            🏮
          </span>
          <div className="flex-1">
            <h1 className="text-sm font-extrabold leading-tight">Kasir · Lentera Resto</h1>
            <p className="text-[11px] text-ink-faint">
              {me ? `${me.name} · ${USER_ROLE_LABEL[me.role]}` : "Verifikasi pembayaran"}
            </p>
          </div>
          {me?.role === "ADMIN" && (
            <>
              <Link href="/kds" className="btn-ghost hidden sm:inline-flex">
                <ChefHat size={16} /> Dapur
              </Link>
              <Link href="/admin" className="btn-ghost">
                <Wallet size={16} /> Admin
              </Link>
            </>
          )}
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/admin/login");
            }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white text-ink-faint"
            aria-label="Keluar"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        <section className="grid grid-cols-3 gap-2.5">
          <div className="card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Menunggu Verifikasi
            </p>
            <p className="text-xl font-extrabold text-sky-600">
              {meta?.ringkasan.menunggu_verifikasi ?? 0}
            </p>
          </div>
          <div className="card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Belum Bayar
            </p>
            <p className="text-xl font-extrabold text-amber-600">
              {meta?.ringkasan.menunggu_bayar ?? 0}
            </p>
          </div>
          <div className="card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Omzet Hari Ini
            </p>
            <p className="text-lg font-extrabold text-emerald-600">
              {rupiah(meta?.ringkasan.omzet_hari_ini ?? 0)}
            </p>
          </div>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Armchair size={15} className="text-brand-600" /> Meja Aktif
              </p>
              <p className="text-[11px] text-ink-faint">
                Tutup meja setelah pelanggan pulang agar pesanan berikutnya dimulai dari awal.
              </p>
            </div>
            <button
              onClick={() => loadTables()}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-black/10 bg-white text-ink-faint"
              aria-label="Muat ulang meja"
            >
              <RefreshCw size={14} className={tablesLoading ? "animate-spin" : ""} />
            </button>
          </div>

          {tables.length === 0 ? (
            <p className="mt-3 rounded-xl bg-stone-50 px-3 py-2.5 text-center text-[12px] text-ink-soft">
              {tablesLoading ? "Memuat meja…" : "Belum ada meja dengan sesi aktif."}
            </p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {tables.map((table) => (
                <div
                  key={table.id}
                  className="flex items-center gap-2 rounded-xl border border-black/10 bg-white px-2.5 py-2"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-[12px] font-extrabold text-brand-700">
                    {table.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold">Meja {table.number}</p>
                    <p className="truncate text-[10px] text-ink-faint">
                      {table.jumlah_pesanan} pesanan
                      {table.belum_lunas > 0
                        ? ` · ${table.belum_lunas} belum lunas`
                        : " · semua lunas"}
                    </p>
                  </div>
                  <button
                    onClick={() => setClosing(table)}
                    className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-100"
                  >
                    <span className="inline-flex items-center gap-1">
                      <LogOut size={12} /> Tutup
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 gap-1.5 rounded-xl bg-white p-1 shadow-card">
            {(
              [
                { key: "verifikasi", label: "Perlu Verifikasi" },
                { key: "tunai", label: "Tunai" },
                { key: "semua", label: "Semua Antrean" },
              ] as { key: Tab; label: string }[]
            ).map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                  tab === item.key ? "bg-brand-500 text-white" : "text-ink-soft hover:bg-black/5"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => load()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-black/10 bg-white"
            aria-label="Muat ulang"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {loading ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="skeleton h-52 w-full" />
            <div className="skeleton h-52 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card mt-4 flex flex-col items-center gap-2 p-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Check size={26} />
            </span>
            <p className="text-base font-bold">Antrean bersih</p>
            <p className="text-sm text-ink-soft">
              {tab === "verifikasi"
                ? "Tidak ada bukti bayar yang menunggu."
                : tab === "tunai"
                  ? "Tidak ada pembayaran tunai tertunda."
                  : "Belum ada pesanan masuk."}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {filtered.map((order) => {
              const minutes = minutesSince(order.created_at);
              const urgent = minutes > 10;
              return (
                <article key={order.id} className="card overflow-hidden">
                  <div className="flex items-start justify-between gap-2 border-b border-black/5 p-3.5">
                    <div>
                      <p className="text-sm font-extrabold">{order.nomor_pesanan}</p>
                      <p className="text-[11px] text-ink-faint">
                        Meja {order.table.nomor_meja} · {order.jumlah_item} item ·{" "}
                        {formatTime(order.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <PaymentBadge status={order.status_bayar} />
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] ${
                          urgent ? "font-semibold text-red-500" : "text-ink-faint"
                        }`}
                      >
                        <Clock size={11} /> {minutes} mnt
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3 p-3.5">
                    {order.metode_bayar === "QRIS" ? (
                      order.payment.proof ? (
                        <button
                          onClick={() => setPreview(order.payment.proof!.url)}
                          className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-black/10"
                        >
                          <img
                            src={order.payment.proof.url}
                            alt="Bukti bayar"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition hover:bg-black/30 hover:opacity-100">
                            <Search size={18} />
                          </span>
                        </button>
                      ) : (
                        <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                          <ImageIcon size={22} />
                        </div>
                      )
                    ) : (
                      <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Banknote size={26} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <ul className="space-y-0.5">
                        {order.items.slice(0, 3).map((item, index) => (
                          <li key={index} className="truncate text-[12px] text-ink-soft">
                            <b className="text-ink">{item.qty}×</b> {item.nama}
                            {item.varian_ringkas ? ` · ${item.varian_ringkas}` : ""}
                          </li>
                        ))}
                        {order.items.length > 3 && (
                          <li className="text-[11px] text-ink-faint">
                            +{order.items.length - 3} item lainnya
                          </li>
                        )}
                      </ul>
                      <p className="mt-1.5 text-lg font-extrabold">{rupiah(order.total)}</p>
                      <p className="text-[11px] text-ink-faint">
                        {order.metode_bayar === "QRIS" ? "Transfer QRIS" : "Tunai di kasir"}
                      </p>
                    </div>
                  </div>

                  {order.status_bayar === "DITOLAK" && order.payment.rejection_reason && (
                    <p className="mx-3.5 mb-2 rounded-lg bg-red-50 p-2 text-[11px] text-red-700">
                      Ditolak: {order.payment.rejection_reason}
                    </p>
                  )}

                  <div className="flex gap-2 border-t border-black/5 bg-stone-50/70 p-3">
                    {order.status_bayar === "LUNAS" ? (
                      <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-700">
                        <Check size={16} /> Sudah lunas
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setRejecting(order);
                            setReason("");
                          }}
                          className="btn-danger flex-1"
                        >
                          <X size={16} /> Tolak
                        </button>
                        <button
                          onClick={() => verify(order)}
                          disabled={busyId === order.id}
                          className="btn-primary flex-[1.4]"
                        >
                          {busyId === order.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Check size={16} />
                          )}
                          {order.metode_bayar === "CASH" ? "Terima Tunai" : "Verifikasi"}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-float animate-pop ${
            toast.tone === "ok" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-6"
          onClick={() => setPreview(null)}
        >
          <div className="max-h-full max-w-lg overflow-auto rounded-2xl bg-white p-2">
            <img src={preview} alt="Bukti bayar" className="max-h-[80dvh] rounded-xl" />
          </div>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-float animate-slideUp">
            <h2 className="text-base font-extrabold">Tolak bukti pembayaran?</h2>
            <p className="mt-1 text-[13px] text-ink-soft">
              {rejecting.nomor_pesanan} · {rupiah(rejecting.total)}. Pelanggan akan diminta
              mengunggah ulang.
            </p>
            <label className="label mt-3" htmlFor="reason">
              Alasan
            </label>
            <textarea
              id="reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
              maxLength={200}
              placeholder="Contoh: nominal tidak sesuai / bukti buram"
              className="input resize-none"
            />
            <div className="mt-4 flex gap-2">
              <button onClick={() => setRejecting(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={submitReject}
                disabled={!reason.trim() || busyId === rejecting.id}
                className="btn-danger flex-1"
              >
                {busyId === rejecting.id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <X size={16} />
                )}
                Tolak Bukti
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
                <Armchair size={20} />
              </span>
              <div>
                <h2 className="text-base font-extrabold">Tutup meja {closing.number}?</h2>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Sesi meja ini akan ditutup. Pelanggan baru yang scan QR akan memulai
                  pesanan dari awal tanpa melihat pesanan sebelumnya.
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-stone-50 p-3 text-[12px] text-ink-soft">
              <p>
                <b className="text-ink">{closing.jumlah_pesanan}</b> pesanan pada sesi ini
                {closing.belum_lunas > 0 ? (
                  <>
                    , <b className="text-amber-700">{closing.belum_lunas}</b> belum lunas (
                    {rupiah(closing.total_belum_lunas)}).
                  </>
                ) : (
                  "."
                )}
              </p>
              {closing.belum_lunas > 0 && (
                <p className="mt-1 text-[11px] text-amber-700">
                  Pesanan yang belum lunas tetap tampil di antrean kasir.
                </p>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={() => setClosing(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={() => closeTable(closing)}
                disabled={closingBusy}
                className="btn-primary flex-1"
              >
                {closingBusy ? (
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
