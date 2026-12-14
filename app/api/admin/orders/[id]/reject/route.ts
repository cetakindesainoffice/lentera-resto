import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { hasRole } from "@/lib/auth";
import { getOrderById, nowIso, updateOrder } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";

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

    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if (order.payment.status === "LUNAS") {
      return fail("ALREADY_PAID", "Pesanan sudah lunas", 409);
    }

    const now = nowIso();
    const updated = await updateOrder(id, {
      payment: {
        ...order.payment,
        status: "DITOLAK",
        rejectionReason: body.reason.trim().slice(0, 200),
      },
      timeline: [...order.timeline, { status: "DITOLAK", at: now, actor: "ADMIN" }],
      updatedAt: now,
    });

    return ok(serializeOrder(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
