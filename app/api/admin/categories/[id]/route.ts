import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import {
  countMenuItemsInCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<{ name?: string; order?: number; active?: boolean }>(request);
    const categories = await listCategories();
    const category = categories.find((item) => item.id === id);
    if (!category) return fail("NOT_FOUND", "Kategori tidak ditemukan", 404);

    const patch: { name?: string; order?: number; active?: boolean } = {};
    if (body.name !== undefined) {
      const name = body.name.trim();
      if (!name || name.length > 50) {
        return fail("VALIDATION_ERROR", "Nama kategori tidak valid", 400);
      }
      if (
        categories.some(
          (item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        return fail("CONFLICT", "Nama kategori sudah dipakai", 409);
      }
      patch.name = name;
    }
    if (body.order !== undefined) patch.order = body.order;
    if (body.active !== undefined) patch.active = body.active;

    return ok(await updateCategory(id, patch));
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

    const categories = await listCategories();
    if (!categories.some((item) => item.id === id)) {
      return fail("NOT_FOUND", "Kategori tidak ditemukan", 404);
    }

    const used = await countMenuItemsInCategory(id);
    if (used > 0) {
      return fail("MENU_IN_USE", `Kategori masih memiliki ${used} item`, 409);
    }

    await deleteCategory(id);
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
