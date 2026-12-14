import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { listOrders } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";
import type { Order } from "@/lib/types";

export async function GET() {
  try {
    if (!(await hasRole("ADMIN", "DAPUR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }

    const paid = (await listOrders()).filter(
      (order) => order.payment.status === "LUNAS",
    );
    const group = (status: Order["status"]) =>
      paid
        .filter((order) => order.status === status)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((order) => ({
          ...serializeOrder(order),
          menit_berlalu: Math.max(
            0,
            Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000),
          ),
        }));

    return ok({
      baru: group("DITERIMA"),
      diproses: group("DIPROSES"),
      siap: group("SIAP"),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
