"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ImageUp,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Timer,
  Utensils,
} from "lucide-react";
import { useCustomer } from "@/components/customer-provider";
import { PaymentBadge } from "@/components/status-badge";
import { formatDateTime, ORDER_STATUS_LABEL, rupiah } from "@/lib/format";
import { deserializeOrder } from "@/lib/orders";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";

const STEPS: { key: OrderStatus | "PAID"; label: string }[] = [
  { key: "MENUNGGU_PEMBAYARAN", label: "Pesan" },
  { key: "PAID", label: "Bayar" },
  { key: "DITERIMA", label: "Diterima" },
  { key: "DIPROSES", label: "Dimasak" },
  { key: "SIAP", label: "Siap" },
  { key: "SELESAI", label: "Selesai" },
];

function stepIndex(status: OrderStatus, payment: PaymentStatus): number {
  if (payment !== "LUNAS") return status === "MENUNGGU_VERIFIKASI" ? 1 : 0;
  switch (status) {
    case "DITERIMA":
      return 2;
    case "DIPROSES":
      return 3;
    case "SIAP":
      return 4;
    case "DISAJIKAN":
    case "SELESAI":
      return 5;
    default:
      return 2;
  }
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { token, data } = useCustomer();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [qrisFailed, setQrisFailed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const orderId = params.id;
  const qrisUrl = data?.restaurant.qrisImageUrl ?? null;

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/public/orders/${orderId}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal memuat pesanan");
      setOrder(deserializeOrder(payload.data));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!order) return;
    const terminal = ["SELESAI", "DIBATALKAN"].includes(order.status);
    const awaiting = order.payment.status === "BELUM_BAYAR";
    if (terminal || awaiting) return;

    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [order, load]);

  useEffect(() => {
    setQrisFailed(false);
  }, [qrisUrl]);

  async function upload(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`/api/public/orders/${orderId}/proof`, {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal mengunggah bukti");
      setOrder(deserializeOrder(payload.data));
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="skeleton h-40 w-full" />
        <div className="mt-4 skeleton h-24 w-full" />
        <div className="mt-4 skeleton h-48 w-full" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <ShieldAlert size={40} className="text-red-400" />
        <h1 className="text-lg font-extrabold">Pesanan tidak ditemukan</h1>
        <p className="text-sm text-ink-soft">{error}</p>
        <Link href={`/m/${token}`} className="btn-primary">
          Kembali ke Menu
        </Link>
      </div>
    );
  }

  const currentStep = stepIndex(order.status, order.payment.status);
  const cancelled = ["DIBATALKAN"].includes(order.status);
  const rejected = order.payment.status === "DITOLAK";

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-24">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-black/5 bg-cream/90 px-4 py-3 backdrop-blur">
        <Link
          href={`/m/${token}`}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
          aria-label="Kembali"
        >
          <ChevronLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="text-base font-extrabold leading-tight">{order.number}</h1>
          <p className="text-xs text-ink-faint">
            Meja {order.tableNumber} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <button
          onClick={load}
          className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white"
          aria-label="Muat ulang"
        >
          <RefreshCw size={16} />
        </button>
      </header>

      <div className="space-y-3 px-4 pt-4">
        <section className="card overflow-hidden">
          <div
            className={`px-4 py-4 text-white ${
              cancelled || rejected
                ? "bg-gradient-to-br from-red-500 to-rose-400"
                : order.payment.status === "LUNAS"
                  ? "bg-gradient-to-br from-emerald-500 to-teal-400"
                  : "bg-gradient-to-br from-brand-500 to-amber-400"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/80">
                  Status Pesanan
                </p>
                <p className="text-xl font-extrabold leading-tight">
                  {ORDER_STATUS_LABEL[order.status]}
                </p>
              </div>
              <span className="badge border-white/30 bg-white/15 text-white">
                {order.payment.status === "LUNAS" ? "Lunas" : "Belum Lunas"}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 px-3 py-4">
            {STEPS.map((step, index) => {
              const done = index <= currentStep;
              return (
                <div key={step.label} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold ${
                      done ? "bg-brand-500 text-white" : "bg-black/5 text-ink-faint"
                    }`}
                  >
                    {done ? <CheckCircle2 size={15} /> : index + 1}
                  </div>
                  <span
                    className={`text-center text-[10px] font-semibold ${
                      done ? "text-ink" : "text-ink-faint"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {cancelled && (
          <section className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <b>Pesanan dibatalkan.</b> {order.cancelReason}
          </section>
        )}

        {(order.payment.status === "BELUM_BAYAR" || rejected) && (
          <section className={`card p-4 ${rejected ? "border-red-200" : ""}`}>
            <div className="mb-2 flex items-center gap-2">
              {order.payment.method === "QRIS" ? (
                <QrCode size={18} className="text-brand-600" />
              ) : (
                <Banknote size={18} className="text-emerald-600" />
              )}
              <h2 className="text-sm font-bold">
                {order.payment.method === "QRIS" ? "Pembayaran QRIS" : "Bayar ke Kasir"}
              </h2>
            </div>

            {rejected && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-[12px] text-red-700">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldAlert size={16} /> Bukti sebelumnya ditolak
                </div>
                <p className="mt-1">
                  {order.payment.rejectionReason ?? "Silakan unggah ulang bukti yang benar."}
                </p>
              </div>
            )}

            {order.payment.method === "QRIS" ? (
              <>
                <p className="text-[13px] text-ink-soft">
                  Scan QRIS di bawah, transfer tepat{" "}
                  <b className="text-ink">{rupiah(order.total)}</b>, lalu unggah bukti.
                </p>
                <div className="mt-3 flex justify-center rounded-2xl border border-dashed border-black/15 bg-white p-3">
                  {qrisUrl && !qrisFailed ? (
                    <a
                      href={qrisUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full max-w-xs"
                      title="Ketuk untuk memperbesar QRIS"
                    >
                      <img
                        src={qrisUrl}
                        alt="QRIS Lentera Resto"
                        className="h-auto w-full rounded-xl object-contain"
                        onError={() => setQrisFailed(true)}
                      />
                    </a>
                  ) : (
                    <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-xl bg-stone-50 text-center text-xs text-ink-faint">
                      <QrCode size={54} className="text-ink-faint" />
                      {qrisFailed ? "Gambar QRIS gagal dimuat" : "QRIS belum diatur admin"}
                    </div>
                  )}
                </div>
                {qrisUrl && !qrisFailed && (
                  <p className="mt-2 text-center text-[11px] text-ink-faint">
                    Ketuk gambar untuk memperbesar / menyimpan QRIS.
                  </p>
                )}
                {(!qrisUrl || qrisFailed) && (
                  <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                    {qrisFailed
                      ? "Minta kasir menampilkan QRIS atau unggah bukti bila pembayaran dilakukan manual."
                      : "Demo: minta admin mengunggah gambar QRIS di Pengaturan, atau lanjut unggah bukti bila pembayaran dilakukan manual."}
                  </p>
                )}

                <div className="mt-4">
                  <label
                    className={`${
                      rejected ? "btn-primary" : "btn-ghost"
                    } w-full cursor-pointer justify-center py-3`}
                  >
                    {uploading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" /> Mengunggah…
                      </>
                    ) : (
                      <>
                        <ImageUp size={18} />{" "}
                        {rejected ? "Unggah Ulang Bukti" : "Unggah Bukti Bayar"}
                      </>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      disabled={uploading}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) upload(file);
                      }}
                    />
                  </label>
                  <p className="mt-2 text-center text-[11px] text-ink-faint">
                    JPG / PNG / WEBP / PDF · maks 2 MB
                  </p>
                  {uploadError && (
                    <p className="mt-2 rounded-lg bg-red-50 p-2 text-[12px] text-red-700">
                      {uploadError}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="mt-2 rounded-xl bg-emerald-50 p-3 text-[13px] text-emerald-800">
                <p className="font-bold">Tunjukkan pesanan ini ke kasir.</p>
                <p className="mt-1">
                  Bayar tunai <b>{rupiah(order.total)}</b>. Kasir akan mengonfirmasi dan
                  pesanan langsung masuk dapur.
                </p>
              </div>
            )}
          </section>
        )}

        {order.payment.status === "MENUNGGU_VERIFIKASI" && (
          <section className="card p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-700">
              <Timer size={18} /> Menunggu verifikasi kasir
            </div>
            <p className="mt-1 text-[13px] text-ink-soft">
              Bukti bayar sudah diterima. Kasir akan memeriksa dan pesananmu segera masuk
              dapur.
            </p>
            {order.payment.proofUrl && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-black/10 p-2">
                {order.payment.proofUrl.endsWith(".pdf") ? (
                  <a
                    href={order.payment.proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-brand-600 underline"
                  >
                    Lihat bukti (PDF)
                  </a>
                ) : (
                  <img
                    src={order.payment.proofUrl}
                    alt="Bukti bayar"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                )}
                <div className="text-[11px] text-ink-soft">
                  <p className="font-semibold text-ink">
                    {order.payment.proofName ?? "Bukti bayar"}
                  </p>
                  <p>Diunggah {formatDateTime(order.payment.uploadedAt)}</p>
                </div>
              </div>
            )}
          </section>
        )}

        {order.payment.status === "LUNAS" && (
          <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800">
            <b>Pembayaran terverifikasi.</b> Pesanan sedang disiapkan dapur.
          </section>
        )}

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2">
            <Utensils size={16} className="text-brand-600" />
            <h2 className="text-sm font-bold">Detail Pesanan</h2>
            <span className="ml-auto">
              <PaymentBadge status={order.payment.status} />
            </span>
          </div>
          <div className="space-y-2.5">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 text-sm">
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
              </div>
            ))}
          </div>
          {order.note && (
            <p className="mt-3 rounded-lg bg-stone-50 p-2 text-[12px] text-ink-soft">
              Catatan: {order.note}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-black/10 pt-3">
            <span className="text-sm text-ink-soft">
              Total · {order.payment.method === "QRIS" ? "QRIS" : "Tunai"}
            </span>
            <span className="text-lg font-extrabold">{rupiah(order.total)}</span>
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-2 text-sm font-bold">Riwayat Status</h2>
          <ol className="space-y-2">
            {order.timeline.map((entry, index) => (
              <li key={`${entry.status}-${index}`} className="flex items-start gap-2.5 text-[12px]">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                <div className="flex-1">
                  <p className="font-semibold">{ORDER_STATUS_LABEL[entry.status]}</p>
                  <p className="text-ink-faint">
                    {formatDateTime(entry.at)} ·{" "}
                    {entry.actor === "GUEST" ? "Pelanggan" : entry.actor === "ADMIN" ? "Kasir/Admin" : "Sistem"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex gap-2">
          <Link href={`/m/${token}`} className="btn-ghost flex-1">
            Pesan Lagi
          </Link>
          <button onClick={() => router.push(`/m/${token}/orders`)} className="btn-dark flex-1">
            Semua Pesanan
          </button>
        </div>
      </div>
    </div>
  );
}
