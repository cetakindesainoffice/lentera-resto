import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import {
  getOpenSessionForTable,
  getTableById,
  listTables,
  softDeleteTable,
  updateTable,
} from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<{ number?: string; active?: boolean; order?: number }>(request);
    const table = await getTableById(id);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    if (body.number !== undefined) {
      const number = body.number.trim();
      if (!number || number.length > 12) {
        return fail("VALIDATION_ERROR", "Nomor meja tidak valid", 400);
      }
      const tables = await listTables();
      if (
        tables.some(
          (item) => item.id !== id && item.number.toLowerCase() === number.toLowerCase(),
        )
      ) {
        return fail("CONFLICT", "Nomor meja sudah dipakai", 409);
      }
    }

    return ok(await updateTable(id, body));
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

    const table = await getTableById(id);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const openSession = await getOpenSessionForTable(id);
    if (openSession) {
      return fail("TABLE_IN_USE", "Meja masih memiliki sesi aktif", 409);
    }

    await softDeleteTable(id);
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
