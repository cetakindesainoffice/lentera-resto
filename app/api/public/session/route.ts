import { NextResponse } from "next/server";
import { fail, handleApiError, readJson } from "@/lib/api";
import { findTableByToken, getOrCreateSession, getDb, mutateDb } from "@/lib/db";
import { publicMenu } from "@/lib/menu";
import { GUEST_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await readJson<{ table_token?: string }>(request);
    if (!body.table_token) {
      return fail("VALIDATION_ERROR", "Token meja wajib diisi", 400);
    }

    const result = mutateDb((db) => {
      const table = findTableByToken(db, body.table_token!);
      if (!table) return { kind: "not_found" as const };
      if (!table.active) return { kind: "inactive" as const };

      const session = getOrCreateSession(db, table.id);
      return {
        kind: "ok" as const,
        table,
        session,
        restaurant: db.restaurant,
        categories: publicMenu(db),
      };
    });

    if (result.kind === "not_found") {
      return fail("NOT_FOUND", "QR meja tidak dikenali", 404);
    }
    if (result.kind === "inactive") {
      return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);
    }

    const response = NextResponse.json({
      data: {
        session: {
          id: result.session.id,
          status: result.session.status,
          opened_at: result.session.openedAt,
        },
        guest_token: result.session.token,
        table: { id: result.table.id, number: result.table.number },
        restaurant: result.restaurant,
        categories: result.categories,
      },
    });

    response.cookies.set(GUEST_COOKIE, result.session.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const match = cookieHeader.match(new RegExp(`${GUEST_COOKIE}=([^;]+)`));
    const token = match?.[1];

    if (!token) {
      return fail("UNAUTHORIZED", "Sesi meja tidak ditemukan", 401);
    }

    const db = getDb();
    const session = db.sessions.find((s) => s.token === token && s.status === "OPEN");
    if (!session) {
      return fail("SESSION_CLOSED", "Sesi meja sudah ditutup", 409);
    }
    const table = db.tables.find((t) => t.id === session.tableId);
    if (!table) {
      return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    }

    const orders = db.orders
      .filter((order) => order.sessionId === session.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const total = orders.reduce((sum, order) => sum + order.total, 0);
    const paid = orders
      .filter((order) => order.payment.status === "LUNAS")
      .reduce((sum, order) => sum + order.total, 0);

    return NextResponse.json({
      data: {
        session: { id: session.id, status: session.status, opened_at: session.openedAt },
        table: { id: table.id, number: table.number },
        restaurant: db.restaurant,
        categories: publicMenu(db),
        orders: orders.map(toGuestOrder),
        bill: { total, paid, unpaid: total - paid },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function toGuestOrder(order: {
  id: string;
  number: string;
  status: string;
  total: number;
  createdAt: string;
  payment: { status: string; method: string };
}) {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    status_bayar: order.payment.status,
    metode_bayar: order.payment.method,
    total: order.total,
    created_at: order.createdAt,
  };
}
