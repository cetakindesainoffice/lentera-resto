import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import {
  closeSession,
  getOpenSessionForTable,
  getTableById,
  listOrdersBySession,
} from "@/lib/db";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const { id } = await params;

    const table = await getTableById(id);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const session = await getOpenSessionForTable(id);
    if (!session) {
      return ok(
        {
          meja: { id: table.id, number: table.number },
          sesi: null,
          pesan: "Meja ini belum memiliki sesi aktif.",
        },
        200,
      );
    }

    const orders = await listOrdersBySession(session.id);
    const unpaid = orders.filter(
      (order) => order.status !== "DIBATALKAN" && order.payment.status !== "LUNAS",
    );
    const closed = await closeSession(session.id);

    return ok({
      meja: { id: table.id, number: table.number },
      sesi: {
        id: closed.id,
        ditutup_pada: closed.closedAt,
      },
      jumlah_pesanan: orders.length,
      belum_lunas: unpaid.length,
      total_belum_lunas: unpaid.reduce((sum, order) => sum + order.total, 0),
      pesan: `Meja ${table.number} ditutup. Pelanggan berikutnya akan memulai sesi baru.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
