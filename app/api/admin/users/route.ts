import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin, toPublicUser } from "@/lib/auth";
import { getDb, mutateDb, newId } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { UserRole } from "@/lib/types";

const ROLES: UserRole[] = ["ADMIN", "KASIR", "DAPUR"];
const ROLE_ORDER: Record<UserRole, number> = { ADMIN: 0, KASIR: 1, DAPUR: 2 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface CreateUserBody {
  name?: string;
  email?: string;
  role?: UserRole;
  password?: string;
  active?: boolean;
}

export async function GET() {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const users = getDb()
      .users.slice()
      .sort(
        (a, b) =>
          ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name),
      )
      .map(toPublicUser);
    return ok(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);

    const body = await readJson<CreateUserBody>(request);
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const role = body.role;

    if (name.length < 2) {
      return fail("VALIDATION_ERROR", "Nama minimal 2 karakter", 400);
    }
    if (!EMAIL_PATTERN.test(email)) {
      return fail("VALIDATION_ERROR", "Format email tidak valid", 400);
    }
    if (!role || !ROLES.includes(role)) {
      return fail("VALIDATION_ERROR", "Role tidak valid", 400);
    }
    if (password.length < 6) {
      return fail("VALIDATION_ERROR", "Password minimal 6 karakter", 400);
    }
    if (getDb().users.some((item) => item.email.toLowerCase() === email)) {
      return fail("EMAIL_TAKEN", "Email sudah dipakai pengguna lain", 409);
    }

    const now = new Date().toISOString();
    const user = mutateDb((db) => {
      const created = {
        id: newId("user"),
        name,
        email,
        role,
        active: body.active ?? true,
        passwordHash: hashPassword(password),
        createdAt: now,
        updatedAt: now,
        lastLoginAt: null,
      };
      db.users.push(created);
      return created;
    });

    return ok(toPublicUser(user), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
