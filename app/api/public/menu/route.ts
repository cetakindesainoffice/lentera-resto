import { fail, handleApiError, ok } from "@/lib/api";
import { getRestaurant, getTableByToken, listCategories, listMenuItems } from "@/lib/db";
import { publicMenu } from "@/lib/menu";

export async function GET(request: Request) {
  try {
    const token = new URL(request.url).searchParams.get("token");
    if (!token) {
      return fail("VALIDATION_ERROR", "Parameter token wajib diisi", 400);
    }

    const table = await getTableByToken(token);
    if (!table) return fail("NOT_FOUND", "QR meja tidak dikenali", 404);
    if (!table.active) return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);

    const [restaurant, categories, menuItems] = await Promise.all([
      getRestaurant(),
      listCategories(),
      listMenuItems(),
    ]);

    return ok({
      restaurant,
      table: { id: table.id, number: table.number },
      categories: publicMenu({ categories, menuItems }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
