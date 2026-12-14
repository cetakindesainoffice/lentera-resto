import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { getDb, getOpenSessionForTable } from "@/lib/db";

export async function GET() {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }

    const db = getDb();
    const data = db.tables
      .filter((table) => !table.deletedAt)
      .sort((a, b) => a.order - b.order)
      .map((table) => {
        const session = getOpenSessionForTable(db, table.id);
        const orders = session
          ? db.orders.filter((order) => order.sessionId === session.id)
          : [];
        const activeOrders = orders.filter((order) => order.status !== "DIBATALKAN");
        const unpaid = activeOrders.filter((order) => order.payment.status !== "LUNAS");

        return {
          id: table.id,
          number: table.number,
          active: table.active,
          sesi_aktif: Boolean(session),
          sesi_id: session?.id ?? null,
          dibuka_pada: session?.openedAt ?? null,
          jumlah_pesanan: orders.length,
          pesanan_aktif: activeOrders.length,
          belum_lunas: unpaid.length,
          total_belum_lunas: unpaid.reduce((sum, order) => sum + order.total, 0),
        };
      });

    const activeTables = data.filter((table) => table.sesi_aktif);

    return ok(activeTables, 200, {
      total: data.length,
      sesi_aktif: activeTables.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
