import { fail, handleApiError, ok } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const token = await getGuestSessionToken();
    if (!token) {
      return fail("UNAUTHORIZED", "Sesi meja tidak ditemukan", 401);
    }

    const db = getDb();
    const session = db.sessions.find((item) => item.token === token);
    if (!session) {
      return fail("UNAUTHORIZED", "Sesi meja tidak valid", 401);
    }

    const order = db.orders.find(
      (item) => item.id === id && item.sessionId === session.id,
    );
    if (!order) {
      return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    }

    return ok(serializeOrder(order));
  } catch (error) {
    return handleApiError(error);
  }
}
