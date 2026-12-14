import type { UserRole } from "./types";

/**
 * Modul ini sengaja tidak mengimpor `next/headers`, `node:*`, atau database
 * agar aman dipakai di Edge Runtime (middleware) sekaligus di server Node.
 */

export interface SessionUser {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

export const SESSION_COOKIE = "lr_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam
export const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 hari

const SECRET =
  process.env.AUTH_SECRET?.trim() || "lentera-resto-dev-secret-please-change";

const VALID_ROLES: UserRole[] = ["ADMIN", "KASIR", "DAPUR"];

/**
 * ID user sekarang UUID di Postgres. Cookie lama (era penyimpanan JSON) bisa
 * berisi id seperti "user-admin"; menolaknya di sini mencegah query database
 * gagal dengan "invalid input syntax for type uuid".
 */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function homeForRole(role: UserRole): string {
  if (role === "KASIR") return "/kasir";
  if (role === "DAPUR") return "/kds";
  return "/admin";
}

export function roleCanAccessPath(role: UserRole, pathname: string): boolean {
  if (pathname.startsWith("/admin")) return role === "ADMIN";
  if (pathname.startsWith("/kasir")) return role === "ADMIN" || role === "KASIR";
  if (pathname.startsWith("/kds")) return role === "ADMIN" || role === "DAPUR";
  if (pathname.startsWith("/print")) return role === "ADMIN";
  return true;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(
  user: Omit<SessionUser, "exp">,
  ttlSeconds = SESSION_TTL_SECONDS,
): Promise<string> {
  const payload: SessionUser = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(),
    new TextEncoder().encode(body),
  );
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySession(
  value: string | undefined | null,
): Promise<SessionUser | null> {
  if (!value) return null;

  const [body, signature] = value.split(".");
  if (!body || !signature) return null;

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(),
      fromBase64Url(signature),
      new TextEncoder().encode(body),
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionUser;
    if (
      typeof payload?.uid !== "string" ||
      !UUID_PATTERN.test(payload.uid) ||
      typeof payload?.exp !== "number" ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      !VALID_ROLES.includes(payload.role)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
