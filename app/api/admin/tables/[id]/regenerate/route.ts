import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getTableById, regenerateTableToken } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;

    const table = await getTableById(id);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const updated = await regenerateTableToken(id);
    const origin = new URL(request.url).origin;
    return ok({
      ...updated,
      url: `${origin}/m/${updated.token}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
