import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const origin = new URL(request.url).origin;
    const db = getDb();

    const data = db.tables
      .filter((table) => !table.deletedAt)
      .sort((a, b) => a.order - b.order)
      .map((table) => {
        const session = db.sessions.find(
          (item) => item.tableId === table.id && item.status === "OPEN",
        );
        const orders = session
          ? db.orders.filter((order) => order.sessionId === session.id)
          : [];
        const unpaid = orders.filter(
          (order) => order.status !== "DIBATALKAN" && order.payment.status !== "LUNAS",
        );

        return {
          ...table,
          url: `${origin}/m/${table.token}`,
          qr_image_url: `${origin}/api/admin/tables/${table.id}/qr`,
          sesi_aktif: Boolean(session),
          sesi_id: session?.id ?? null,
          dibuka_pada: session?.openedAt ?? null,
          jumlah_pesanan: orders.length,
          belum_lunas: unpaid.length,
          total_belum_lunas: unpaid.reduce((sum, order) => sum + order.total, 0),
        };
      });

    return ok(data, 200, {
      total: data.length,
      aktif: data.filter((table) => table.active).length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const body = await readJson<{ number?: string; order?: number }>(request);
    const number = body.number?.trim();

    if (!number || number.length > 12) {
      return fail("VALIDATION_ERROR", "Nomor meja wajib (maks 12 karakter)", 400);
    }

    const result = mutateDb((db) => {
      const duplicate = db.tables.some(
        (table) => !table.deletedAt && table.number.toLowerCase() === number.toLowerCase(),
      );
      if (duplicate) return { duplicate: true as const };

      const table = {
        id: `table-${crypto.randomUUID()}`,
        number,
        token: crypto.randomUUID(),
        active: true,
        order: body.order ?? db.tables.length + 1,
        deletedAt: null,
      };
      db.tables.push(table);
      return { table };
    });

    if ("duplicate" in result) {
      return fail("CONFLICT", "Nomor meja sudah dipakai", 409);
    }
    return ok(result.table, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
