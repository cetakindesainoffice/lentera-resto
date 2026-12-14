import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import {
  getMenuItem,
  listCategories,
  softDeleteMenuItem,
  updateMenuItem,
} from "@/lib/db";
import { normalizeVariants, type VariantGroupInput } from "@/lib/menuAdmin";

interface MenuPatchBody {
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const item = await getMenuItem(id);
    if (!item) return fail("NOT_FOUND", "Menu tidak ditemukan", 404);
    return ok(item);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<MenuPatchBody>(request);
    const item = await getMenuItem(id);
    if (!item) return fail("NOT_FOUND", "Menu tidak ditemukan", 404);

    if (body.name !== undefined && (!body.name.trim() || body.name.trim().length > 80)) {
      return fail("VALIDATION_ERROR", "Nama menu tidak valid", 400);
    }
    if (
      body.price !== undefined &&
      (!Number.isFinite(body.price) || body.price < 0)
    ) {
      return fail("VALIDATION_ERROR", "Harga tidak valid", 400);
    }
    if (body.categoryId !== undefined) {
      const categories = await listCategories();
      if (!categories.some((category) => category.id === body.categoryId)) {
        return fail("VALIDATION_ERROR", "Kategori tidak ditemukan", 400);
      }
    }

    const patch: Partial<typeof item> = {};
    if (body.categoryId !== undefined) patch.categoryId = body.categoryId;
    if (body.name !== undefined) patch.name = body.name.trim();
    if (body.description !== undefined) patch.description = body.description.trim();
    if (body.price !== undefined) patch.price = Math.round(body.price);
    if (body.photoUrl !== undefined) patch.photoUrl = body.photoUrl;
    if (body.emoji !== undefined) patch.emoji = body.emoji || "🍽️";
    if (body.gradient !== undefined) patch.gradient = body.gradient;
    if (body.labels !== undefined) patch.labels = body.labels.slice(0, 4);
    if (body.available !== undefined) patch.available = body.available;
    if (body.order !== undefined) patch.order = body.order;

    if (body.hasVariants !== undefined) {
      patch.hasVariants = body.hasVariants;
      if (!body.hasVariants) patch.variants = [];
    }
    if (body.variants !== undefined) {
      patch.variants = normalizeVariants(body.variants);
      if (patch.variants.length > 0) patch.hasVariants = true;
    }

    return ok(await updateMenuItem(id, patch));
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

    const item = await getMenuItem(id);
    if (!item) return fail("NOT_FOUND", "Menu tidak ditemukan", 404);

    await softDeleteMenuItem(id);
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
