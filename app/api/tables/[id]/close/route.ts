import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { mutateDb, nowIso } from "@/lib/db";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const { id } = await params;

    const result = mutateDb((db) => {
      const table = db.tables.find((item) => item.id === id && !item.deletedAt);
      if (!table) return { notFound: true as const };

      const session = db.sessions.find(
        (item) => item.tableId === id && item.status === "OPEN",
      );
      if (!session) return { empty: true as const, table };

      const orders = db.orders.filter((order) => order.sessionId === session.id);
      const unpaid = orders.filter(
        (order) => order.status !== "DIBATALKAN" && order.payment.status !== "LUNAS",
      );

      session.status = "CLOSED";
      session.closedAt = nowIso();

      return {
        closed: true as const,
        table,
        session,
        jumlah_pesanan: orders.length,
        belum_lunas: unpaid.length,
        total_belum_lunas: unpaid.reduce((sum, order) => sum + order.total, 0),
      };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    if ("empty" in result) {
      const { table } = result;
      return ok(
        {
          meja: { id: table.id, number: table.number },
          sesi: null,
          pesan: "Meja ini belum memiliki sesi aktif.",
        },
        200,
      );
    }

    return ok({
      meja: { id: result.table.id, number: result.table.number },
      sesi: {
        id: result.session.id,
        ditutup_pada: result.session.closedAt,
      },
      jumlah_pesanan: result.jumlah_pesanan,
      belum_lunas: result.belum_lunas,
      total_belum_lunas: result.total_belum_lunas,
      pesan: `Meja ${result.table.number} ditutup. Pelanggan berikutnya akan memulai sesi baru.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
