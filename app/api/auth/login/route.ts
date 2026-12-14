import { NextResponse } from "next/server";
import { fail, handleApiError, readJson } from "@/lib/api";
import { ADMIN_COOKIE, authenticateUser, toPublicUser } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import {
  REMEMBER_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  homeForRole,
  roleCanAccessPath,
  signSession,
} from "@/lib/session";

interface LoginBody {
  email?: string;
  password?: string;
  remember?: boolean;
  next?: string;
}

export async function POST(request: Request) {
  try {
    const body = await readJson<LoginBody>(request);

    if (!body.email || !body.password) {
      return fail("VALIDATION_ERROR", "Email dan password wajib diisi", 400);
    }

    const result = authenticateUser(body.email, body.password);
    if ("reason" in result) {
      if (result.reason === "INACTIVE") {
        return fail("FORBIDDEN", "Akun ini sedang dinonaktifkan", 403);
      }
      return fail("UNAUTHORIZED", "Email atau password salah", 401);
    }

    const { user } = result;
    const now = new Date().toISOString();
    mutateDb((db) => {
      const stored = db.users.find((item) => item.id === user.id);
      if (stored) {
        stored.lastLoginAt = now;
        stored.updatedAt = now;
      }
    });

    const ttl = body.remember ? REMEMBER_TTL_SECONDS : SESSION_TTL_SECONDS;
    const token = await signSession(
      {
        uid: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      ttl,
    );

    const requested = body.next && body.next.startsWith("/") ? body.next : null;
    const redirect =
      requested &&
      requested !== "/admin/login" &&
      roleCanAccessPath(user.role, requested)
        ? requested
        : homeForRole(user.role);

    const response = NextResponse.json({
      data: {
        user: toPublicUser(user),
        redirect,
      },
    });

    const requestUrl = new URL(request.url);
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const protocol = forwardedProto?.split(",")[0]?.trim() || requestUrl.protocol.replace(":", "");
    const secure = protocol === "https";

    response.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: body.remember ? REMEMBER_TTL_SECONDS : undefined,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
