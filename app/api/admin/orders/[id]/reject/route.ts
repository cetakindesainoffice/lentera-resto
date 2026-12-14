import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { pushTimeline, serializeOrder } from "@/lib/orders";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const { id } = await params;
    const body = await readJson<{ reason?: string }>(request);
    if (!body.reason?.trim()) {
      return fail("VALIDATION_ERROR", "Alasan penolakan wajib diisi", 400);
    }

    const result = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return { notFound: true as const };
      if (order.payment.status === "LUNAS") return { alreadyPaid: true as const };

      order.payment.status = "DITOLAK";
      order.payment.rejectionReason = body.reason!.trim().slice(0, 200);
      pushTimeline(order, "DITOLAK", "ADMIN");
      return { order };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if ("alreadyPaid" in result) return fail("ALREADY_PAID", "Pesanan sudah lunas", 409);
    return ok(serializeOrder(result.order));
  } catch (error) {
    return handleApiError(error);
  }
}
