import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { PrintQrButton } from "./print-button";

export const dynamic = "force-dynamic";

export default async function PrintQrPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();
  const table = db.tables.find((item) => item.id === id && !item.deletedAt);
  if (!table) notFound();

  const restaurant = db.restaurant;

  return (
    <div className="min-h-dvh bg-stone-200 pb-16">
      <div className="no-print sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          <Link href="/admin/tables" className="btn-ghost">
            ← Kembali
          </Link>
          <p className="flex-1 text-sm font-bold">Kartu QR Meja {table.number}</p>
          <PrintQrButton />
        </div>
      </div>

      <main className="flex justify-center px-4 py-8">
        <article className="qr-card w-[420px] overflow-hidden rounded-3xl bg-white shadow-card">
          <div className="bg-gradient-to-br from-brand-500 via-brand-400 to-amber-300 px-8 pb-6 pt-8 text-center text-white">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/20 text-2xl">
              🏮
            </span>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight">{restaurant.name}</h1>
            <p className="text-[11px] text-white/85">{restaurant.address}</p>
          </div>

          <div className="px-8 py-6 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-ink-faint">
              Scan untuk memesan
            </p>
            <p className="mt-1 text-3xl font-extrabold text-ink">Meja {table.number}</p>
            <div className="mx-auto mt-4 w-56 rounded-2xl border-2 border-dashed border-black/10 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/admin/tables/${table.id}/qr?size=640`}
                alt={`QR Meja ${table.number}`}
                className="h-full w-full"
              />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
              Buka kamera HP → arahkan ke QR → pilih menu, pesan, dan bayar langsung dari meja.
            </p>
          </div>

          <div className="border-t border-dashed border-black/10 px-8 py-4 text-center">
            <p className="text-[11px] font-semibold text-ink-soft">{restaurant.footerText}</p>
          </div>
        </article>
      </main>
    </div>
  );
}
