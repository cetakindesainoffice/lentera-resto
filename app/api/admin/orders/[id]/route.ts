import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";
import {
  CASHIER_TRANSITIONS,
  pushTimeline,
  serializeOrder,
} from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const order = getDb().orders.find((item) => item.id === id);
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

    const result = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return { notFound: true as const };

      const allowed = CASHIER_TRANSITIONS[order.status] ?? [];
      if (!allowed.includes(body.status!)) {
        return { invalid: true as const };
      }

      if (body.status === "DIBATALKAN") {
        if (!body.reason?.trim()) return { reasonRequired: true as const };
        order.cancelReason = body.reason.trim();
        order.cancelledAt = new Date().toISOString();
      }
      if (body.status === "SELESAI") {
        order.completedAt = new Date().toISOString();
      }

      pushTimeline(order, body.status!, "ADMIN");
      return { order };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if ("invalid" in result) {
      return fail("INVALID_TRANSITION", "Perubahan status tidak diizinkan", 422);
    }
    if ("reasonRequired" in result) {
      return fail("VALIDATION_ERROR", "Alasan pembatalan wajib diisi", 400);
    }
    return ok(serializeOrder(result.order));
  } catch (error) {
    return handleApiError(error);
  }
}
