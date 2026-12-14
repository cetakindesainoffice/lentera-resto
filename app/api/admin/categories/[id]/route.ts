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
    const body = await readJson<{ name?: string; order?: number; active?: boolean }>(request);

    const result = mutateDb((db) => {
      const category = db.categories.find((item) => item.id === id);
      if (!category) return { notFound: true as const };

      if (body.name !== undefined) {
        const name = body.name.trim();
        if (!name || name.length > 50) return { invalid: true as const };
        const duplicate = db.categories.some(
          (item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
        );
        if (duplicate) return { duplicate: true as const };
        category.name = name;
      }
      if (body.order !== undefined) category.order = body.order;
      if (body.active !== undefined) category.active = body.active;
      return { category };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Kategori tidak ditemukan", 404);
    if ("invalid" in result) return fail("VALIDATION_ERROR", "Nama kategori tidak valid", 400);
    if ("duplicate" in result) return fail("CONFLICT", "Nama kategori sudah dipakai", 409);
    return ok(result.category);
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
      const index = db.categories.findIndex((item) => item.id === id);
      if (index === -1) return { notFound: true as const };

      const used = db.menuItems.filter((item) => item.categoryId === id && !item.deletedAt);
      if (used.length > 0) return { used: used.length };

      db.categories.splice(index, 1);
      return { removed: true as const };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Kategori tidak ditemukan", 404);
    if ("used" in result) {
      return fail(
        "MENU_IN_USE",
        `Kategori masih memiliki ${result.used} item`,
        409,
      );
    }
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
