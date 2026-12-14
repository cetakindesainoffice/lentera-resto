import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { getCurrentUser, isAdmin, toPublicUser } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { User, UserRole } from "@/lib/types";

const ROLES: UserRole[] = ["ADMIN", "KASIR", "DAPUR"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface UpdateUserBody {
  name?: string;
  email?: string;
  role?: UserRole;
  password?: string;
  active?: boolean;
}

function activeAdminCount(users: User[], excludeId?: string): number {
  return users.filter(
    (item) => item.id !== excludeId && item.role === "ADMIN" && item.active,
  ).length;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);

    const current = await getCurrentUser();
    const { id } = await params;
    const body = await readJson<UpdateUserBody>(request);

    const db = getDb();
    const user = db.users.find((item) => item.id === id);
    if (!user) return fail("NOT_FOUND", "Pengguna tidak ditemukan", 404);

    if (body.name !== undefined && body.name.trim().length < 2) {
      return fail("VALIDATION_ERROR", "Nama minimal 2 karakter", 400);
    }
    if (body.email !== undefined) {
      const email = body.email.trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        return fail("VALIDATION_ERROR", "Format email tidak valid", 400);
      }
      if (db.users.some((item) => item.id !== id && item.email.toLowerCase() === email)) {
        return fail("EMAIL_TAKEN", "Email sudah dipakai pengguna lain", 409);
      }
    }
    if (body.role !== undefined && !ROLES.includes(body.role)) {
      return fail("VALIDATION_ERROR", "Role tidak valid", 400);
    }
    if (body.password !== undefined && body.password.length < 6) {
      return fail("VALIDATION_ERROR", "Password minimal 6 karakter", 400);
    }

    if (current && current.id === id) {
      if (body.active === false) {
        return fail("VALIDATION_ERROR", "Tidak bisa menonaktifkan akun sendiri", 400);
      }
      if (body.role !== undefined && body.role !== "ADMIN") {
        return fail("VALIDATION_ERROR", "Tidak bisa mengubah role akun sendiri", 400);
      }
    }

    const nextRole = body.role ?? user.role;
    const nextActive = body.active ?? user.active;
    if (
      user.role === "ADMIN" &&
      user.active &&
      (nextRole !== "ADMIN" || !nextActive) &&
      activeAdminCount(db.users, id) === 0
    ) {
      return fail("VALIDATION_ERROR", "Minimal harus ada satu administrator aktif", 400);
    }

    const updated = mutateDb((database) => {
      const stored = database.users.find((item) => item.id === id);
      if (!stored) return null;

      if (body.name !== undefined) stored.name = body.name.trim();
      if (body.email !== undefined) stored.email = body.email.trim().toLowerCase();
      if (body.role !== undefined) stored.role = body.role;
      if (body.active !== undefined) stored.active = body.active;
      if (body.password !== undefined) stored.passwordHash = hashPassword(body.password);
      stored.updatedAt = new Date().toISOString();

      return stored;
    });

    if (!updated) return fail("NOT_FOUND", "Pengguna tidak ditemukan", 404);
    return ok(toPublicUser(updated));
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

    const current = await getCurrentUser();
    const { id } = await params;
    if (current?.id === id) {
      return fail("VALIDATION_ERROR", "Tidak bisa menghapus akun sendiri", 400);
    }

    const db = getDb();
    const user = db.users.find((item) => item.id === id);
    if (!user) return fail("NOT_FOUND", "Pengguna tidak ditemukan", 404);

    if (user.role === "ADMIN" && user.active && activeAdminCount(db.users, id) === 0) {
      return fail("VALIDATION_ERROR", "Minimal harus ada satu administrator aktif", 400);
    }

    mutateDb((database) => {
      database.users = database.users.filter((item) => item.id !== id);
    });

    return ok({ id });
  } catch (error) {
    return handleApiError(error);
  }
}
