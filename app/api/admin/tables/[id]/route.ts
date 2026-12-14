import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { mutateDb } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<{ number?: string; active?: boolean; order?: number }>(request);

    const result = mutateDb((db) => {
      const table = db.tables.find((item) => item.id === id && !item.deletedAt);
      if (!table) return { notFound: true as const };

      if (body.number !== undefined) {
        const number = body.number.trim();
        if (!number || number.length > 12) return { invalid: true as const };
        const duplicate = db.tables.some(
          (item) =>
            item.id !== id &&
            !item.deletedAt &&
            item.number.toLowerCase() === number.toLowerCase(),
        );
        if (duplicate) return { duplicate: true as const };
        table.number = number;
      }
      if (body.active !== undefined) table.active = body.active;
      if (body.order !== undefined) table.order = body.order;
      return { table };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    if ("invalid" in result) return fail("VALIDATION_ERROR", "Nomor meja tidak valid", 400);
    if ("duplicate" in result) return fail("CONFLICT", "Nomor meja sudah dipakai", 409);
    return ok(result.table);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;

    const result = mutateDb((db) => {
      const table = db.tables.find((item) => item.id === id && !item.deletedAt);
      if (!table) return { notFound: true as const };

      const openSession = db.sessions.find(
        (session) => session.tableId === id && session.status === "OPEN",
      );
      if (openSession) return { inUse: true as const };

      table.deletedAt = new Date().toISOString();
      table.active = false;
      return { removed: true as const };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    if ("inUse" in result) {
      return fail("TABLE_IN_USE", "Meja masih memiliki sesi aktif", 409);
    }
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
