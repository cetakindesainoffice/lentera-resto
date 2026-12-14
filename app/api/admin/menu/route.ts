import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { createMenuItem, listCategories, listMenuItems, newId } from "@/lib/db";
import type { MenuItem } from "@/lib/types";
import { normalizeVariants, type VariantGroupInput } from "@/lib/menuAdmin";

interface MenuBody {
  categoryId?: string;
  name?: string;
  description?: string;
  price?: number;
  photoUrl?: string | null;
  emoji?: string;
  gradient?: string;
  labels?: string[];
  available?: boolean;
  hasVariants?: boolean;
  variants?: VariantGroupInput[];
  order?: number;
}

function validateMenuBody(body: {
  name?: string;
  price?: number;
  hasVariants?: boolean;
  variants?: VariantGroupInput[];
}): string | null {
  if (!body.name || body.name.trim().length === 0) return "Nama menu wajib diisi";
  if (body.name.trim().length > 80) return "Nama menu maksimal 80 karakter";
  if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0) {
    return "Harga tidak valid";
  }
  if (body.hasVariants) {
    if (!body.variants || body.variants.length === 0) return "Minimal 1 grup varian";
    for (const group of body.variants) {
      if (!group.options || group.options.length === 0) {
        return `Grup ${group.name ?? "varian"} harus punya minimal 1 opsi`;
      }
      if ((group.maxSelect ?? 1) > group.options.length) {
        return `Maks pilih ${group.name ?? "varian"} melebihi jumlah opsi`;
      }
    }
  }
  return null;
}

export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const url = new URL(request.url);
    const categoryId = url.searchParams.get("category_id");
    const query = url.searchParams.get("q")?.toLowerCase();

    const [items, categories] = await Promise.all([listMenuItems(), listCategories()]);
    const data = items
      .filter((item) => (categoryId ? item.categoryId === categoryId : true))
      .filter((item) => (query ? item.name.toLowerCase().includes(query) : true))
      .map((item) => ({
        ...item,
        category: categories.find((category) => category.id === item.categoryId) ?? null,
      }));

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const body = await readJson<MenuBody>(request);

    const validation = validateMenuBody(body);
    if (validation) return fail("VALIDATION_ERROR", validation, 400);
    if (!body.categoryId) return fail("VALIDATION_ERROR", "Kategori wajib dipilih", 400);

    const categories = await listCategories();
    if (!categories.some((category) => category.id === body.categoryId)) {
      return fail("VALIDATION_ERROR", "Kategori tidak ditemukan", 400);
    }

    const items = await listMenuItems();
    const item: MenuItem = {
      id: newId("item"),
      categoryId: body.categoryId,
      name: body.name!.trim(),
      description: body.description?.trim() ?? "",
      price: Math.round(body.price!),
      photoUrl: body.photoUrl ?? null,
      emoji: body.emoji?.trim() || "🍽️",
      gradient: body.gradient?.trim() || "from-orange-400 via-amber-400 to-yellow-300",
      labels: Array.isArray(body.labels) ? body.labels.slice(0, 4) : [],
      available: body.available ?? true,
      hasVariants: Boolean(body.hasVariants),
      variants: body.hasVariants ? normalizeVariants(body.variants) : [],
      order: body.order ?? items.length + 1,
      deletedAt: null,
    };

    return ok(await createMenuItem(item), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
