import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { mutateDb, newId } from "@/lib/db";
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

    const result = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return { notFound: true as const };
      if (order.payment.status !== "LUNAS") return { notPaid: true as const };

      const now = new Date().toISOString();
      order.printCount += 1;
      order.lastPrintedAt = now;
      const log = {
        id: newId("pl"),
        orderId: order.id,
        mode: body.mode!,
        bw: Boolean(body.bw),
        isReprint: Boolean(body.isReprint) || order.printCount > 1,
        printedAt: now,
      };
      db.printLogs.push(log);
      return { log };
    });

    if ("notFound" in result) return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    if ("notPaid" in result) return fail("BUSINESS_RULE", "Pesanan belum lunas", 422);
    return ok(result.log, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
