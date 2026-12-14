import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";
import type { MenuItem } from "@/lib/types";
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
    const db = getDb();
    const item = db.menuItems.find((menu) => menu.id === id && !menu.deletedAt);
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

    if (body.name !== undefined && (!body.name.trim() || body.name.trim().length > 80)) {
      return fail("VALIDATION_ERROR", "Nama menu tidak valid", 400);
    }
    if (
      body.price !== undefined &&
      (!Number.isFinite(body.price) || body.price < 0)
    ) {
      return fail("VALIDATION_ERROR", "Harga tidak valid", 400);
    }

    const result = mutateDb((db) => {
      const item = db.menuItems.find((menu: MenuItem) => menu.id === id && !menu.deletedAt);
      if (!item) return { notFound: true as const };

      if (body.categoryId !== undefined) {
        const category = db.categories.find((entry) => entry.id === body.categoryId);
        if (!category) return { badCategory: true as const };
        item.categoryId = body.categoryId;
      }
      if (body.name !== undefined) item.name = body.name.trim();
      if (body.description !== undefined) item.description = body.description.trim();
      if (body.price !== undefined) item.price = Math.round(body.price);
      if (body.photoUrl !== undefined) item.photoUrl = body.photoUrl;
      if (body.emoji !== undefined) item.emoji = body.emoji || "🍽️";
      if (body.gradient !== undefined) item.gradient = body.gradient;
      if (body.labels !== undefined) item.labels = body.labels.slice(0, 4);
      if (body.available !== undefined) item.available = body.available;
      if (body.order !== undefined) item.order = body.order;

      if (body.hasVariants !== undefined) {
        item.hasVariants = body.hasVariants;
        if (!body.hasVariants) item.variants = [];
      }
      if (body.variants !== undefined) {
        item.variants = normalizeVariants(body.variants);
        if (item.variants.length > 0) item.hasVariants = true;
      }

      return { item };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Menu tidak ditemukan", 404);
    if ("badCategory" in result) return fail("VALIDATION_ERROR", "Kategori tidak ditemukan", 400);
    return ok(result.item);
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
      const item = db.menuItems.find((menu) => menu.id === id && !menu.deletedAt);
      if (!item) return { notFound: true as const };
      item.deletedAt = new Date().toISOString();
      item.available = false;
      return { removed: true as const };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Menu tidak ditemukan", 404);
    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
