import { NextResponse } from "next/server";
import { fail, handleApiError, readJson } from "@/lib/api";
import { GUEST_COOKIE } from "@/lib/auth";
import {
  getOrCreateSession,
  getRestaurant,
  getSessionByToken,
  getTableById,
  getTableByToken,
  listCategories,
  listMenuItems,
  listOrdersBySession,
} from "@/lib/db";
import { publicMenu } from "@/lib/menu";

export async function POST(request: Request) {
  try {
    const body = await readJson<{ table_token?: string }>(request);
    if (!body.table_token) {
      return fail("VALIDATION_ERROR", "Token meja wajib diisi", 400);
    }

    const table = await getTableByToken(body.table_token);
    if (!table) return fail("NOT_FOUND", "QR meja tidak dikenali", 404);
    if (!table.active) return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);

    const session = await getOrCreateSession(table.id);
    const [restaurant, categories, menuItems] = await Promise.all([
      getRestaurant(),
      listCategories(),
      listMenuItems(),
    ]);

    const response = NextResponse.json({
      data: {
        session: {
          id: session.id,
          status: session.status,
          opened_at: session.openedAt,
        },
        guest_token: session.token,
        table: { id: table.id, number: table.number },
        restaurant,
        categories: publicMenu({ categories, menuItems }),
      },
    });

    response.cookies.set(GUEST_COOKIE, session.token, {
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

    const session = await getSessionByToken(token);
    if (!session || session.status !== "OPEN") {
      return fail("SESSION_CLOSED", "Sesi meja sudah ditutup", 409);
    }

    const table = await getTableById(session.tableId);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const [restaurant, categories, menuItems, orders] = await Promise.all([
      getRestaurant(),
      listCategories(),
      listMenuItems(),
      listOrdersBySession(session.id),
    ]);

    const total = orders.reduce((sum, order) => sum + order.total, 0);
    const paid = orders
      .filter((order) => order.payment.status === "LUNAS")
      .reduce((sum, order) => sum + order.total, 0);

    return NextResponse.json({
      data: {
        session: { id: session.id, status: session.status, opened_at: session.openedAt },
        table: { id: table.id, number: table.number },
        restaurant,
        categories: publicMenu({ categories, menuItems }),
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
