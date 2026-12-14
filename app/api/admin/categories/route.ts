import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { createCategory, listCategories, listMenuItems } from "@/lib/db";

export async function GET() {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const [categories, menuItems] = await Promise.all([listCategories(), listMenuItems()]);
    const data = categories.map((category) => ({
      ...category,
      jumlah_item: menuItems.filter((item) => item.categoryId === category.id).length,
    }));
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const body = await readJson<{ name?: string; order?: number; active?: boolean }>(request);
    const name = body.name?.trim();

    if (!name || name.length > 50) {
      return fail("VALIDATION_ERROR", "Nama kategori wajib (maks 50 karakter)", 400);
    }

    const categories = await listCategories();
    if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      return fail("CONFLICT", "Nama kategori sudah dipakai", 409);
    }

    const category = await createCategory({
      name,
      order: body.order ?? categories.length + 1,
      active: body.active ?? true,
    });
    return ok(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
