import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getOrderById, nowIso, updateOrder } from "@/lib/db";
import { CASHIER_TRANSITIONS, serializeOrder } from "@/lib/orders";
import type { Order, OrderStatus } from "@/lib/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    return ok(serializeOrder(order));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<{ status?: OrderStatus; reason?: string }>(request);

    if (!body.status) {
      return fail("VALIDATION_ERROR", "Status wajib diisi", 400);
    }

    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);

    const allowed = CASHIER_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(body.status)) {
      return fail("INVALID_TRANSITION", "Perubahan status tidak diizinkan", 422);
    }

    const now = nowIso();
    const patch: Partial<Order> = {
      status: body.status,
      timeline: [...order.timeline, { status: body.status, at: now, actor: "ADMIN" }],
      updatedAt: now,
    };
    if (body.status === "DIBATALKAN") {
      if (!body.reason?.trim()) {
        return fail("VALIDATION_ERROR", "Alasan pembatalan wajib diisi", 400);
      }
      patch.cancelReason = body.reason.trim();
      patch.cancelledAt = now;
    }
    if (body.status === "SELESAI") {
      patch.completedAt = now;
    }

    return ok(serializeOrder(await updateOrder(id, patch)));
  } catch (error) {
    return handleApiError(error);
  }
}
