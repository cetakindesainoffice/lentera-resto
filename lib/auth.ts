import { cookies } from "next/headers";
import { getDb } from "./db";
import { verifyPassword } from "./password";
import { SESSION_COOKIE, verifySession } from "./session";
import type { User, UserRole } from "./types";

export const ADMIN_COOKIE = SESSION_COOKIE;
export const GUEST_COOKIE = "lr_guest";

export type PublicUser = Omit<User, "passwordHash">;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  const user = getDb().users.find((item) => item.id === session.uid);
  if (!user || !user.active) return null;

  return toPublicUser(user);
}

export async function hasRole(...roles: UserRole[]): Promise<boolean> {
  const user = await getCurrentUser();
  return Boolean(user && roles.includes(user.role));
}

export async function isAdmin(): Promise<boolean> {
  return hasRole("ADMIN");
}

export function authenticateUser(
  email: string,
  password: string,
): { user: User } | { reason: "INVALID" | "INACTIVE" } {
  const normalized = email.trim().toLowerCase();
  const user = getDb().users.find((item) => item.email.toLowerCase() === normalized);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { reason: "INVALID" };
  }
  if (!user.active) {
    return { reason: "INACTIVE" };
  }
  return { user };
}

export async function getGuestSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_COOKIE)?.value ?? null;
}
