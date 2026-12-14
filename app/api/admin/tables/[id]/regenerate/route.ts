import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { mutateDb } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;

    const result = mutateDb((db) => {
      const table = db.tables.find((item) => item.id === id && !item.deletedAt);
      if (!table) return { notFound: true as const };
      table.token = crypto.randomUUID();
      return { table };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const origin = new URL(request.url).origin;
    return ok({
      ...result.table,
      url: `${origin}/m/${result.table.token}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
