import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import {
  createTable,
  listOrders,
  listSessions,
  listTables,
} from "@/lib/db";

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const origin = new URL(request.url).origin;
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
      const unpaid = sessionOrders.filter(
        (order) => order.status !== "DIBATALKAN" && order.payment.status !== "LUNAS",
      );

      return {
        ...table,
        url: `${origin}/m/${table.token}`,
        qr_image_url: `${origin}/api/admin/tables/${table.id}/qr`,
        sesi_aktif: Boolean(session),
        sesi_id: session?.id ?? null,
        dibuka_pada: session?.openedAt ?? null,
        jumlah_pesanan: sessionOrders.length,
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

    const tables = await listTables();
    if (tables.some((table) => table.number.toLowerCase() === number.toLowerCase())) {
      return fail("CONFLICT", "Nomor meja sudah dipakai", 409);
    }

    const table = await createTable({
      number,
      order: body.order ?? tables.length + 1,
    });
    return ok(table, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
