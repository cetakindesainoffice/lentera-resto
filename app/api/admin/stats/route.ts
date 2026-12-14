import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, jakartaDateKey } from "@/lib/db";
import { buildTopMenu } from "@/lib/reports";
import { serializeOrder } from "@/lib/orders";

export async function GET() {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const db = getDb();
    const today = jakartaDateKey();

    const paidToday = db.orders.filter(
      (order) =>
        order.payment.status === "LUNAS" &&
        order.paidAt &&
        jakartaDateKey(new Date(order.paidAt)) === today,
    );

    const omzet = paidToday.reduce((sum, order) => sum + order.total, 0);

    return ok({
      omzet_hari_ini: omzet,
      pesanan_lunas_hari_ini: paidToday.length,
      menunggu_verifikasi: db.orders.filter(
        (order) => order.payment.status === "MENUNGGU_VERIFIKASI",
      ).length,
      menunggu_bayar: db.orders.filter(
        (order) => order.payment.status === "BELUM_BAYAR",
      ).length,
      item_habis: db.menuItems.filter((item) => !item.deletedAt && !item.available).length,
      total_meja: db.tables.filter((table) => !table.deletedAt).length,
      pesanan_terbaru: db.orders
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6)
        .map(serializeOrder),
      menu_terlaris: buildTopMenu(db, today, today, 3),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
