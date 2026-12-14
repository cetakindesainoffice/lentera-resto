import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { KDS_TRANSITIONS, pushTimeline, serializeOrder } from "@/lib/orders";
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

    const result = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return { notFound: true as const };
      if (order.payment.status !== "LUNAS") return { notPaid: true as const };

      const allowed = KDS_TRANSITIONS[order.status] ?? [];
      if (!allowed.includes(body.status!)) return { invalid: true as const };

      pushTimeline(order, body.status!, "ADMIN");
      return { order };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if ("notPaid" in result) return fail("BUSINESS_RULE", "Pesanan belum lunas", 422);
    if ("invalid" in result) {
      return fail("INVALID_TRANSITION", "Perubahan status tidak diizinkan", 422);
    }

    return ok(serializeOrder(result.order));
  } catch (error) {
    return handleApiError(error);
  }
}
