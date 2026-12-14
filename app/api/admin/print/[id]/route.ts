import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getOrderById, insertPrintLog, newId, nowIso, updateOrder } from "@/lib/db";
import type { PrintMode } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const body = await readJson<{ mode?: PrintMode; bw?: boolean; isReprint?: boolean }>(
      request,
    );
    if (body.mode !== "A4" && body.mode !== "THERMAL_80MM") {
      return fail("VALIDATION_ERROR", "Mode cetak tidak valid", 400);
    }

    const order = await getOrderById(id);
    if (!order) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if (order.payment.status !== "LUNAS") {
      return fail("BUSINESS_RULE", "Pesanan belum lunas", 422);
    }

    const now = nowIso();
    const log = await insertPrintLog({
      id: newId("pl"),
      orderId: order.id,
      mode: body.mode,
      bw: Boolean(body.bw),
      isReprint: Boolean(body.isReprint) || order.printCount > 0,
      printedAt: now,
    });
    await updateOrder(id, {
      printCount: order.printCount + 1,
      lastPrintedAt: now,
    });

    return ok(log, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
