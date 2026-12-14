import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { getDb, jakartaDateKey } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";

export async function GET(request: Request) {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const url = new URL(request.url);
    const filter = url.searchParams.get("filter");
    const db = getDb();
    const today = jakartaDateKey();

    const all = db.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const queue = all.filter((order) => {
      if (filter === "verifikasi") return order.payment.status === "MENUNGGU_VERIFIKASI";
      if (filter === "belum-bayar") return order.payment.status === "BELUM_BAYAR";
      return (
        order.payment.status === "MENUNGGU_VERIFIKASI" ||
        order.payment.status === "BELUM_BAYAR" ||
        order.payment.status === "DITOLAK"
      );
    });

    const omzet = db.orders
      .filter((order) => order.payment.status === "LUNAS" && order.paidAt)
      .filter((order) => jakartaDateKey(new Date(order.paidAt!)) === today)
      .reduce((sum, order) => sum + order.total, 0);

    return ok(
      queue.map((order) => ({
        ...serializeOrder(order),
        jumlah_item: order.items.reduce((sum, item) => sum + item.qty, 0),
      })),
      200,
      {
        total: queue.length,
        ringkasan: {
          menunggu_verifikasi: all.filter(
            (order) => order.payment.status === "MENUNGGU_VERIFIKASI",
          ).length,
          menunggu_bayar: all.filter((order) => order.payment.status === "BELUM_BAYAR")
            .length,
          omzet_hari_ini: omzet,
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
