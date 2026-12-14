import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { formatDateTime, rupiah } from "@/lib/format";
import { PrintToolbar } from "@/components/print-toolbar";

export const dynamic = "force-dynamic";

export default async function PrintOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string; bw?: string }>;
}) {
  const { id } = await params;
  const { mode, bw } = await searchParams;
  const db = getDb();
  const order = db.orders.find((item) => item.id === id);
  if (!order) notFound();

  const restaurant = db.restaurant;
  const isThermal = mode === "80mm";
  const blackWhite = bw === "1";
  const isPaid = order.payment.status === "LUNAS";

  return (
    <div className={`min-h-dvh bg-stone-200 pb-16 ${isThermal ? "" : ""}`}>
      <PrintToolbar
        orderId={order.id}
        initialMode={isThermal ? "80mm" : "a4"}
        initialBw={blackWhite}
        orderNumber={order.number}
        printCount={order.printCount}
        disabled={!isPaid}
      />

      <main className="flex justify-center px-4 py-6">
        <article
          className={`receipt bg-white text-ink shadow-card ${
            isThermal ? "receipt-thermal" : "receipt-a4"
          } ${blackWhite ? "receipt-bw" : ""}`}
        >
          {isThermal ? (
            <div className="receipt-thermal-inner">
              <header className="text-center">
                <h1 className="text-[15px] font-extrabold uppercase tracking-wide">
                  {restaurant.name}
                </h1>
                <p className="text-[9px] leading-snug">{restaurant.address}</p>
                <p className="text-[9px]">Telp {restaurant.phone}</p>
              </header>

              <div className="my-2 border-t border-dashed border-current" />

              <div className="space-y-0.5 text-[10px]">
                <Row label="No." value={order.number} />
                <Row label="Meja" value={order.tableNumber} />
                <Row label="Waktu" value={formatDateTime(order.createdAt)} />
                <Row label="Kasir" value="Admin" />
              </div>

              <div className="my-2 border-t border-dashed border-current" />

              <div className="space-y-1.5 text-[10px]">
                {order.items.map((item) => (
                  <div key={item.id}>
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold">
                        {item.qty}x {item.name}
                      </span>
                      <span className="shrink-0">{rupiah(item.subtotal)}</span>
                    </div>
                    {item.variantText && (
                      <p className="pl-3 text-[9px] opacity-70">- {item.variantText}</p>
                    )}
                    {item.note && (
                      <p className="pl-3 text-[9px] italic opacity-70">catatan: {item.note}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="my-2 border-t border-dashed border-current" />

              <div className="flex justify-between text-[12px] font-extrabold">
                <span>TOTAL</span>
                <span>{rupiah(order.total)}</span>
              </div>
              <div className="mt-1 space-y-0.5 text-[10px]">
                <Row
                  label="Bayar"
                  value={order.payment.method === "QRIS" ? "QRIS" : "Tunai"}
                />
                <Row label="Status" value={isPaid ? "LUNAS" : "BELUM LUNAS"} />
                {order.paidAt && <Row label="Lunas" value={formatDateTime(order.paidAt)} />}
              </div>

              {order.note && (
                <>
                  <div className="my-2 border-t border-dashed border-current" />
                  <p className="text-[9px] italic">Catatan: {order.note}</p>
                </>
              )}

              <div className="my-2 border-t border-dashed border-current" />

              <p className="text-center text-[10px] font-semibold">{restaurant.footerText}</p>
              <p className="mt-1 text-center text-[8px] opacity-60">
                Struk dicetak {formatDateTime(new Date().toISOString())}
              </p>
            </div>
          ) : (
            <div className="receipt-a4-inner">
              <header className="flex items-start justify-between gap-4 border-b-2 border-ink/80 pb-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-ink text-2xl text-white">
                    🏮
                  </span>
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight">{restaurant.name}</h1>
                    <p className="text-[11px] text-ink-soft">{restaurant.address}</p>
                    <p className="text-[11px] text-ink-soft">Telp {restaurant.phone}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-faint">
                    Struk Pesanan
                  </p>
                  <p className="text-base font-extrabold">{order.number}</p>
                  <p className="text-[11px] text-ink-soft">
                    {formatDateTime(order.createdAt)}
                  </p>
                </div>
              </header>

              <section className="grid grid-cols-3 gap-3 border-b border-black/10 py-3 text-[11px]">
                <Info label="Meja" value={order.tableNumber} />
                <Info label="Kasir" value="Admin" />
                <Info
                  label="Pembayaran"
                  value={order.payment.method === "QRIS" ? "QRIS" : "Tunai"}
                />
                <Info label="Status" value={isPaid ? "LUNAS" : "BELUM LUNAS"} />
                <Info label="Jumlah Item" value={String(order.items.reduce((sum, item) => sum + item.qty, 0))} />
                <Info label="Lunas Pada" value={order.paidAt ? formatDateTime(order.paidAt) : "-"} />
              </section>

              <table className="mt-4 w-full text-[12px]">
                <thead>
                  <tr className="border-b border-black/20 text-left text-[10px] uppercase tracking-wide text-ink-faint">
                    <th className="py-2">Item</th>
                    <th className="w-14 py-2 text-center">Qty</th>
                    <th className="w-28 py-2 text-right">Harga</th>
                    <th className="w-28 py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-b border-black/5 align-top">
                      <td className="py-2">
                        <p className="font-semibold">{item.name}</p>
                        {item.variantText && (
                          <p className="text-[10px] text-ink-soft">{item.variantText}</p>
                        )}
                        {item.note && (
                          <p className="text-[10px] italic text-ink-faint">“{item.note}”</p>
                        )}
                      </td>
                      <td className="py-2 text-center">{item.qty}</td>
                      <td className="py-2 text-right">{rupiah(item.unitPrice + item.variantDelta)}</td>
                      <td className="py-2 text-right font-semibold">{rupiah(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 flex justify-end">
                <div className="w-64 space-y-1 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-ink-soft">Subtotal</span>
                    <span>{rupiah(order.subtotal)}</span>
                  </div>
                  <div className="mt-1 flex justify-between border-t border-ink/60 pt-2 text-base font-extrabold">
                    <span>TOTAL</span>
                    <span>{rupiah(order.total)}</span>
                  </div>
                </div>
              </div>

              {order.note && (
                <p className="mt-4 rounded-lg bg-stone-50 p-2.5 text-[11px] text-ink-soft">
                  <b className="text-ink">Catatan pesanan:</b> {order.note}
                </p>
              )}

              <footer className="mt-6 border-t border-dashed border-black/30 pt-4 text-center">
                <p className="text-[13px] font-bold">{restaurant.footerText}</p>
                <p className="mt-1 text-[10px] text-ink-faint">
                  Struk ini dicetak dari sistem Lentera Resto ·{" "}
                  {formatDateTime(new Date().toISOString())}
                </p>
              </footer>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="opacity-70">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
