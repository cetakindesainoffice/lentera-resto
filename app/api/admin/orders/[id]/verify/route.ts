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
    const body = await readJson<{ catatan?: string }>(request).catch(
      () => ({}) as { catatan?: string },
    );

    const result = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return { notFound: true as const };
      if (order.payment.status === "LUNAS") return { alreadyPaid: true as const };
      if (!order.payment.proofUrl && order.payment.method === "QRIS") {
        return { proofRequired: true as const };
      }

      const now = new Date().toISOString();
      order.payment.status = "LUNAS";
      order.payment.amount = order.total;
      order.payment.verifiedAt = now;
      order.payment.rejectionReason = null;
      order.paidAt = now;
      pushTimeline(order, "DITERIMA", "ADMIN");

      return { order, catatan: body.catatan ?? null };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if ("alreadyPaid" in result) return fail("ALREADY_PAID", "Pesanan sudah lunas", 409);
    if ("proofRequired" in result) {
      return fail("PROOF_REQUIRED", "Bukti pembayaran belum diunggah", 422);
    }

    return ok(serializeOrder(result.order));
  } catch (error) {
    return handleApiError(error);
  }
}
