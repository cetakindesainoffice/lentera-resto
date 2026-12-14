import { fail, handleApiError, ok } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import { getOrderById, getSessionByToken } from "@/lib/db";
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

    const session = await getSessionByToken(token);
    if (!session) {
      return fail("UNAUTHORIZED", "Sesi meja tidak valid", 401);
    }

    const order = await getOrderById(id);
    if (!order || order.sessionId !== session.id) {
      return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    }

    return ok(serializeOrder(order));
  } catch (error) {
    return handleApiError(error);
  }
}
