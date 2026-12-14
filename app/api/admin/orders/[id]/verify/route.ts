import { fail, handleApiError, ok } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { getOrderById, nowIso, updateOrder } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await hasRole("ADMIN", "KASIR"))) {
      return fail("UNAUTHORIZED", "Belum login", 401);
    }
    const { id } = await params;

    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if (order.payment.status === "LUNAS") {
      return fail("ALREADY_PAID", "Pesanan sudah lunas", 409);
    }
    if (!order.payment.proofUrl && order.payment.method === "QRIS") {
      return fail("PROOF_REQUIRED", "Bukti pembayaran belum diunggah", 422);
    }

    const now = nowIso();
    const updated = await updateOrder(id, {
      payment: {
        ...order.payment,
        status: "LUNAS",
        amount: order.total,
        verifiedAt: now,
        rejectionReason: null,
      },
      status: "DITERIMA",
      paidAt: now,
      timeline: [...order.timeline, { status: "DITERIMA", at: now, actor: "ADMIN" }],
      updatedAt: now,
    });

    return ok(serializeOrder(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
