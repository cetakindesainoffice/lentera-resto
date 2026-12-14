"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChefHat,
  CheckCheck,
  Clock,
  Flame,
  Loader2,
  LogOut,
  RefreshCw,
  Utensils,
} from "lucide-react";
import { formatTime, minutesSince, USER_ROLE_LABEL } from "@/lib/format";
import type { UserRole } from "@/lib/types";

interface KdsOrder {
  id: string;
  nomor_pesanan: string;
  table: { nomor_meja: string };
  status: string;
  created_at: string;
  paid_at: string | null;
  menit_berlalu: number;
  items: {
    nama: string;
    qty: number;
    varian_ringkas: string | null;
    catatan: string | null;
  }[];
}

interface Board {
  baru: KdsOrder[];
  diproses: KdsOrder[];
  siap: KdsOrder[];
}

const COLUMNS: { key: keyof Board; title: string; tone: string; next?: string; label?: string }[] =
  [
    {
      key: "baru",
      title: "Pesanan Baru",
      tone: "border-sky-400/40 bg-sky-500/10",
      next: "DIPROSES",
      label: "Mulai Masak",
    },
    {
      key: "diproses",
      title: "Sedang Dimasak",
      tone: "border-amber-400/40 bg-amber-500/10",
      next: "SIAP",
      label: "Tandai Siap",
    },
    { key: "siap", title: "Siap Disajikan", tone: "border-emerald-400/40 bg-emerald-500/10" },
  ];

export default function KdsPage() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; role: UserRole } | null>(null);
  const [board, setBoard] = useState<Board>({ baru: [], diproses: [], siap: [] });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clock, setClock] = useState("");

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await fetch("/api/kds/orders", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/admin/login?next=/kds");
          return;
        }
        const payload = await response.json();
        if (response.ok) setBoard(payload.data);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 15000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (payload?.data?.user) setMe(payload.data.user);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date()),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  async function advance(order: KdsOrder, status: string) {
    setBusyId(order.id);
    try {
      await fetch(`/api/kds/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await load(true);
    } finally {
      setBusyId(null);
    }
  }

  const total = board.baru.length + board.diproses.length + board.siap.length;

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-stone-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500 text-white">
            <ChefHat size={20} />
          </span>
          <div className="flex-1">
            <h1 className="text-sm font-extrabold leading-tight">Dapur · KDS</h1>
            <p className="text-[11px] text-stone-400">
              {me
                ? `${me.name} · ${USER_ROLE_LABEL[me.role]} · ${total} pesanan aktif · ${clock} WIB`
                : `${total} pesanan aktif · ${clock} WIB`}
            </p>
          </div>
          {me?.role === "ADMIN" && (
            <Link
              href="/kasir"
              className="hidden rounded-xl border border-white/10 px-3 py-2 text-[13px] text-stone-300 sm:inline-flex"
            >
              Kasir
            </Link>
          )}
          <button
            onClick={() => load()}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-stone-300"
            aria-label="Muat ulang"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/admin/login");
            }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-stone-400"
            aria-label="Keluar"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4">
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((column) => {
            const list = board[column.key];
            return (
              <section
                key={column.key}
                className={`rounded-2xl border ${column.tone} p-3`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide">
                    {column.key === "baru" && <Flame size={16} />}
                    {column.key === "diproses" && <Utensils size={16} />}
                    {column.key === "siap" && <CheckCheck size={16} />}
                    {column.title}
                  </h2>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {list.length === 0 && (
                    <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-[12px] text-stone-500">
                      Kosong
                    </div>
                  )}

                  {list.map((order) => {
                    const urgent = minutesSince(order.created_at) > 15;
                    return (
                      <article
                        key={order.id}
                        className="overflow-hidden rounded-xl border border-white/10 bg-stone-900"
                      >
                        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
                          <div>
                            <p className="text-xs font-extrabold text-stone-200">
                              {order.nomor_pesanan}
                            </p>
                            <p className="text-[11px] text-stone-400">
                              {formatTime(order.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                urgent ? "text-red-400" : "text-stone-400"
                              }`}
                            >
                              <Clock size={11} /> {order.menit_berlalu}m
                            </span>
                            <span className="rounded-lg bg-brand-500 px-2.5 py-1 text-sm font-extrabold text-white">
                              {order.table.nomor_meja}
                            </span>
                          </div>
                        </div>

                        <ul className="space-y-1.5 px-3 py-2.5">
                          {order.items.map((item, index) => (
                            <li key={index} className="text-[13px] leading-snug">
                              <span className="font-extrabold text-brand-400">{item.qty}×</span>{" "}
                              <span className="font-semibold text-stone-100">{item.nama}</span>
                              {item.varian_ringkas && (
                                <span className="text-stone-400"> · {item.varian_ringkas}</span>
                              )}
                              {item.catatan && (
                                <span className="mt-0.5 block rounded bg-amber-500/10 px-2 py-0.5 text-[11px] italic text-amber-300">
                                  “{item.catatan}”
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>

                        {column.next && (
                          <div className="px-3 pb-3">
                            <button
                              onClick={() => advance(order, column.next!)}
                              disabled={busyId === order.id}
                              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-[13px] font-bold text-white transition hover:bg-brand-600 active:scale-[.99] disabled:opacity-60"
                            >
                              {busyId === order.id ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <CheckCheck size={15} />
                              )}
                              {column.label}
                            </button>
                          </div>
                        )}

                        {column.key === "siap" && (
                          <div className="px-3 pb-3 text-center text-[11px] font-semibold text-emerald-400">
                            Menunggu diantar / diambil
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
