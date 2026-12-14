import Link from "next/link";
import {
  ArrowUpRight,
  Armchair,
  ChefHat,
  Clock,
  ReceiptText,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { loadDatabase, jakartaDateKey } from "@/lib/db";
import { buildTopMenu } from "@/lib/reports";
import { formatTime, rupiah } from "@/lib/format";
import { OrderStatusBadge, PaymentBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const db = await loadDatabase();
  const today = jakartaDateKey();

  const paidToday = db.orders.filter(
    (order) =>
      order.payment.status === "LUNAS" &&
      order.paidAt &&
      jakartaDateKey(new Date(order.paidAt)) === today,
  );
  const omzet = paidToday.reduce((sum, order) => sum + order.total, 0);
  const waitingVerify = db.orders.filter(
    (order) => order.payment.status === "MENUNGGU_VERIFIKASI",
  ).length;
  const inKitchen = db.orders.filter((order) =>
    ["DITERIMA", "DIPROSES", "SIAP"].includes(order.status),
  ).length;
  const soldOut = db.menuItems.filter((item) => !item.deletedAt && !item.available).length;
  const recent = db.orders
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);
  const topMenu = buildTopMenu(db, today, today, 4);

  const stats = [
    {
      label: "Omzet Hari Ini",
      value: rupiah(omzet),
      hint: `${paidToday.length} pesanan lunas`,
      icon: Wallet,
      tone: "from-emerald-500 to-teal-400",
    },
    {
      label: "Menunggu Verifikasi",
      value: String(waitingVerify),
      hint: "Bukti bayar perlu dicek",
      icon: Clock,
      tone: "from-sky-500 to-cyan-400",
    },
    {
      label: "Di Dapur",
      value: String(inKitchen),
      hint: "Diterima / diproses / siap",
      icon: ChefHat,
      tone: "from-brand-600 to-brand-400",
    },
    {
      label: "Menu Habis",
      value: String(soldOut),
      hint: `${db.menuItems.filter((item) => !item.deletedAt).length} menu aktif`,
      icon: UtensilsCrossed,
      tone: "from-stone-600 to-stone-400",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Dashboard</h1>
          <p className="text-sm text-ink-soft">
            Ringkasan operasional Lentera Resto hari ini.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/kasir" className="btn-ghost">
            <Wallet size={16} /> Kasir
          </Link>
          <Link href="/kds" className="btn-dark">
            <ChefHat size={16} /> Dapur
          </Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-start gap-3 p-4">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${stat.tone} text-white shadow-card`}
            >
              <stat.icon size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                {stat.label}
              </p>
              <p className="truncate text-lg font-extrabold leading-tight">{stat.value}</p>
              <p className="truncate text-[11px] text-ink-faint">{stat.hint}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <ReceiptText size={16} className="text-brand-600" /> Pesanan Terbaru
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600"
            >
              Lihat semua <ArrowUpRight size={13} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-soft">
              Belum ada pesanan. Coba buka menu pelanggan untuk demo.
            </div>
          ) : (
            <div className="divide-y divide-black/5">
              {recent.map((order) => (
                <Link
                  key={order.id}
                  href="/admin/orders"
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-stone-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{order.number}</p>
                    <p className="text-[11px] text-ink-faint">
                      Meja {order.tableNumber} · {formatTime(order.createdAt)} ·{" "}
                      {order.items.reduce((sum, item) => sum + item.qty, 0)} item
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-extrabold">{rupiah(order.total)}</span>
                    <div className="flex gap-1">
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="card">
            <div className="border-b border-black/5 px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <TrendingUp size={16} className="text-emerald-600" /> Terlaris Hari Ini
              </h2>
            </div>
            {topMenu.length === 0 ? (
              <p className="p-5 text-center text-[12px] text-ink-soft">
                Belum ada penjualan lunas hari ini.
              </p>
            ) : (
              <ol className="divide-y divide-black/5">
                {topMenu.map((item, index) => (
                  <li key={item.menuItemId} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-[11px] text-ink-faint">{item.qty} porsi</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card p-4">
            <h2 className="mb-3 text-sm font-bold">Pintasan</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/admin/menu" className="chip justify-center">
                <UtensilsCrossed size={14} /> Menu
              </Link>
              <Link href="/admin/tables" className="chip justify-center">
                <Armchair size={14} /> Meja
              </Link>
              <Link href="/admin/payments" className="chip justify-center">
                <Wallet size={14} /> Pembayaran
              </Link>
              <Link href="/admin/reports" className="chip justify-center">
                <TrendingUp size={14} /> Laporan
              </Link>
            </div>
            <div className="mt-3 rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
              <b>Tips cetak:</b> buka pesanan → Cetak Struk → pilih A4 atau Thermal 80mm.
              Gunakan mode hemat tinta untuk printer inkjet.
            </div>
          </section>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Armchair size={16} className="text-brand-600" /> Status Meja
        </h2>
        <div className="flex flex-wrap gap-2">
          {db.tables
            .filter((table) => !table.deletedAt)
            .sort((a, b) => a.order - b.order)
            .map((table) => {
              const active = db.sessions.some(
                (session) => session.tableId === table.id && session.status === "OPEN",
              );
              return (
                <Link
                  key={table.id}
                  href={`/m/${table.token}`}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition ${
                    active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-black/10 bg-white text-ink-soft"
                  } ${!table.active ? "opacity-50" : ""}`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-500" : "bg-black/20"}`} />
                  Meja {table.number}
                </Link>
              );
            })}
        </div>
      </section>
    </div>
  );
}
