import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, mutateDb, newId } from "@/lib/db";

export async function GET() {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const db = getDb();
    const data = db.categories
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((category) => ({
        ...category,
        jumlah_item: db.menuItems.filter(
          (item) => item.categoryId === category.id && !item.deletedAt,
        ).length,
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

    const result = mutateDb((db) => {
      if (db.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
        return { duplicate: true as const };
      }
      const category = {
        id: newId("cat"),
        name,
        order: body.order ?? db.categories.length + 1,
        active: body.active ?? true,
      };
      db.categories.push(category);
      return { category };
    });

    if ("duplicate" in result) {
      return fail("CONFLICT", "Nama kategori sudah dipakai", 409);
    }
    return ok(result.category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
