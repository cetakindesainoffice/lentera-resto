import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";
import type { PrintMode, Restaurant } from "@/lib/types";

export async function GET() {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    return ok(getDb().restaurant);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const body = await readJson<Partial<Restaurant> & { defaultPrintMode?: PrintMode }>(
      request,
    );

    if (body.name !== undefined && !body.name.trim()) {
      return fail("VALIDATION_ERROR", "Nama restoran wajib diisi", 400);
    }

    const restaurant = mutateDb((db) => {
      const allowed: (keyof Restaurant)[] = [
        "name",
        "logoUrl",
        "address",
        "phone",
        "openTime",
        "closeTime",
        "qrisImageUrl",
        "primaryColor",
        "bannerUrl",
        "welcomeText",
        "footerText",
        "defaultPrintMode",
        "defaultBw",
      ];
      for (const key of allowed) {
        if (body[key] !== undefined) {
          (db.restaurant as unknown as Record<string, unknown>)[key] = body[key];
        }
      }
      return db.restaurant;
    });

    return ok(restaurant);
  } catch (error) {
    return handleApiError(error);
  }
}
