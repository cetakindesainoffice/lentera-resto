import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { listOrders, listSessions, listTables } from "@/lib/db";

export async function GET() {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }

    const [tables, sessions, orders] = await Promise.all([
      listTables(),
      listSessions(),
      listOrders(),
    ]);

    const data = tables.map((table) => {
      const session = sessions.find(
        (item) => item.tableId === table.id && item.status === "OPEN",
      );
      const sessionOrders = session
        ? orders.filter((order) => order.sessionId === session.id)
        : [];
      const activeOrders = sessionOrders.filter((order) => order.status !== "DIBATALKAN");
      const unpaid = activeOrders.filter((order) => order.payment.status !== "LUNAS");

      return {
        id: table.id,
        number: table.number,
        active: table.active,
        sesi_aktif: Boolean(session),
        sesi_id: session?.id ?? null,
        dibuka_pada: session?.openedAt ?? null,
        jumlah_pesanan: sessionOrders.length,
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
