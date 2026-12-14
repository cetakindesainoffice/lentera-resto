import Link from "next/link";
import { ChefHat, LayoutDashboard, MonitorPlay, QrCode, Smartphone } from "lucide-react";
import { listTables } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const tables = await listTables();
  const firstTable = tables.find((table) => !table.deletedAt && table.active);

  const entries = [
    {
      href: firstTable ? `/m/${firstTable.token}` : "#",
      title: "Menu Pelanggan",
      desc: `Scan QR meja ${firstTable?.number ?? "01"} — pilih menu, bayar, pantau status.`,
      icon: Smartphone,
      tone: "from-orange-500 to-amber-400",
    },
    {
      href: "/kasir",
      title: "Kasir",
      desc: "Verifikasi bukti bayar QRIS dan konfirmasi pembayaran tunai.",
      icon: MonitorPlay,
      tone: "from-sky-500 to-cyan-400",
    },
    {
      href: "/kds",
      title: "Dapur (KDS)",
      desc: "Layar dapur real-time untuk pesanan yang sudah lunas.",
      icon: ChefHat,
      tone: "from-stone-700 to-stone-500",
    },
    {
      href: "/admin",
      title: "Admin",
      desc: "Kelola menu, meja, QR, laporan, dan pengaturan restoran.",
      icon: LayoutDashboard,
      tone: "from-brand-600 to-brand-400",
    },
  ];

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-amber-200/50 blur-3xl" />

      <div className="relative mx-auto flex max-w-5xl flex-col gap-10 px-5 py-12">
        <header className="flex flex-col items-start gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-2xl shadow-card">
              🏮
            </span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Lentera Resto</h1>
              <p className="text-sm text-ink-soft">QR Menu &amp; Self-Order</p>
            </div>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
            Demo aplikasi restoran: pelanggan memesan dari meja, membayar QRIS statis
            dengan bukti, kasir memverifikasi, lalu pesanan masuk ke dapur.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          {entries.map((entry) => (
            <Link
              key={entry.title}
              href={entry.href}
              className="card group flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-float"
            >
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${entry.tone} text-white shadow-card`}
              >
                <entry.icon size={22} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-base font-bold">{entry.title}</span>
                <span className="text-sm leading-relaxed text-ink-soft">{entry.desc}</span>
              </span>
            </Link>
          ))}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold">
            <QrCode size={18} className="text-brand-600" />
            Meja demo
          </div>
          <div className="flex flex-wrap gap-2">
            {tables
              .filter((t) => !t.deletedAt)
              .map((table) => (
                <Link
                  key={table.id}
                  href={`/m/${table.token}`}
                  className="chip hover:border-brand-400 hover:text-brand-700"
                >
                  Meja {table.number}
                </Link>
              ))}
          </div>
        </section>

        <section className="rounded-2xl border border-brand-200 bg-brand-50/70 p-5 text-sm">
          <p className="font-bold text-brand-800">Akun demo berdasarkan role</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-xl bg-white/80 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
                Admin
              </p>
              <p className="mt-1 text-[12px] text-ink-soft">
                admin@lenteraresto.com
                <br />
                <span className="font-semibold text-ink">lentera123</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-faint">Akses semua halaman.</p>
            </div>
            <div className="rounded-xl bg-white/80 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-sky-700">
                Kasir
              </p>
              <p className="mt-1 text-[12px] text-ink-soft">
                kasir@lenteraresto.com
                <br />
                <span className="font-semibold text-ink">kasir123</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-faint">Hanya halaman kasir.</p>
            </div>
            <div className="rounded-xl bg-white/80 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                Dapur
              </p>
              <p className="mt-1 text-[12px] text-ink-soft">
                dapur@lenteraresto.com
                <br />
                <span className="font-semibold text-ink">dapur123</span>
              </p>
              <p className="mt-1 text-[11px] text-ink-faint">Hanya halaman dapur.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
