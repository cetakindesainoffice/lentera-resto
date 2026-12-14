import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { getCurrentUser, isAdmin, toPublicUser } from "@/lib/auth";
import { deleteUser, getUserById, listUsers, updateUser } from "@/lib/db";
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

    const user = await getUserById(id);
    if (!user) return fail("NOT_FOUND", "Pengguna tidak ditemukan", 404);

    if (body.name !== undefined && body.name.trim().length < 2) {
      return fail("VALIDATION_ERROR", "Nama minimal 2 karakter", 400);
    }
    if (body.email !== undefined) {
      const email = body.email.trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        return fail("VALIDATION_ERROR", "Format email tidak valid", 400);
      }
      const users = await listUsers();
      if (users.some((item) => item.id !== id && item.email.toLowerCase() === email)) {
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
      activeAdminCount(await listUsers(), id) === 0
    ) {
      return fail("VALIDATION_ERROR", "Minimal harus ada satu administrator aktif", 400);
    }

    const patch: Partial<User> = {};
    if (body.name !== undefined) patch.name = body.name.trim();
    if (body.email !== undefined) patch.email = body.email.trim().toLowerCase();
    if (body.role !== undefined) patch.role = body.role;
    if (body.active !== undefined) patch.active = body.active;
    if (body.password !== undefined) patch.passwordHash = await hashPassword(body.password);

    return ok(toPublicUser(await updateUser(id, patch)));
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

    const user = await getUserById(id);
    if (!user) return fail("NOT_FOUND", "Pengguna tidak ditemukan", 404);

    if (user.role === "ADMIN" && user.active && activeAdminCount(await listUsers(), id) === 0) {
      return fail("VALIDATION_ERROR", "Minimal harus ada satu administrator aktif", 400);
    }

    await deleteUser(id);
    return ok({ id });
  } catch (error) {
    return handleApiError(error);
  }
}
