import { fail, handleApiError, ok } from "@/lib/api";
import { findTableByToken, getDb } from "@/lib/db";
import { publicMenu } from "@/lib/menu";

export async function GET(request: Request) {
  try {
    const token = new URL(request.url).searchParams.get("token");
    if (!token) {
      return fail("VALIDATION_ERROR", "Parameter token wajib diisi", 400);
    }

    const db = getDb();
    const table = findTableByToken(db, token);
    if (!table) {
      return fail("NOT_FOUND", "QR meja tidak dikenali", 404);
    }
    if (!table.active) {
      return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);
    }

    return ok({
      restaurant: db.restaurant,
      table: { id: table.id, number: table.number },
      categories: publicMenu(db),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
