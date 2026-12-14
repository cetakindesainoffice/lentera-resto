import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { getOrderById, nowIso, updateOrder } from "@/lib/db";
import { KDS_TRANSITIONS, serializeOrder } from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await hasRole("ADMIN", "DAPUR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const { id } = await params;
    const body = await readJson<{ status?: OrderStatus }>(request);

    if (!body.status) {
      return fail("VALIDATION_ERROR", "Status wajib diisi", 400);
    }

    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if (order.payment.status !== "LUNAS") {
      return fail("BUSINESS_RULE", "Pesanan belum lunas", 422);
    }

    const allowed = KDS_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(body.status)) {
      return fail("INVALID_TRANSITION", "Perubahan status tidak diizinkan", 422);
    }

    const now = nowIso();
    const updated = await updateOrder(id, {
      status: body.status,
      timeline: [...order.timeline, { status: body.status, at: now, actor: "ADMIN" }],
      updatedAt: now,
    });

    return ok(serializeOrder(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
