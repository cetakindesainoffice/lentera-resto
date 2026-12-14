import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import {
  findIdempotentOrder,
  getSessionByToken,
  getTableById,
  insertOrder,
  listMenuItems,
  newId,
  nextOrderNumber,
  nowIso,
  saveIdempotency,
} from "@/lib/db";
import { serializeOrder } from "@/lib/orders";
import { priceCart } from "@/lib/pricing";
import type { CartLine, Order, PaymentMethod } from "@/lib/types";

interface CreateOrderBody {
  items?: CartLine[];
  metode_bayar?: PaymentMethod;
  catatan?: string;
}

export async function POST(request: Request) {
  try {
    const guestToken = await getGuestSessionToken();
    if (!guestToken) {
      return fail("UNAUTHORIZED", "Sesi meja tidak ditemukan. Scan ulang QR.", 401);
    }

    const body = await readJson<CreateOrderBody>(request);
    if (!body.items || !Array.isArray(body.items)) {
      return fail("VALIDATION_ERROR", "Daftar item wajib diisi", 400);
    }
    if (body.metode_bayar !== "QRIS" && body.metode_bayar !== "CASH") {
      return fail("VALIDATION_ERROR", "Metode pembayaran tidak valid", 400);
    }

    const idempotencyKey = request.headers.get("idempotency-key");
    if (!idempotencyKey) {
      return fail("VALIDATION_ERROR", "Header Idempotency-Key wajib diisi", 400);
    }

    const replay = await findIdempotentOrder(idempotencyKey);
    if (replay) {
      return ok(serializeOrder(replay), 200, { replayed: true });
    }

    const session = await getSessionByToken(guestToken);
    if (!session || session.status !== "OPEN") {
      return fail("SESSION_CLOSED", "Sesi meja sudah ditutup", 409);
    }

    const table = await getTableById(session.tableId);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    if (!table.active) return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);

    const menuItems = await listMenuItems();
    const priced = priceCart({ menuItems }, body.items);
    const number = await nextOrderNumber();
    const now = nowIso();

    const order: Order = {
      id: newId("ord"),
      number,
      sessionId: session.id,
      tableId: table.id,
      tableNumber: table.number,
      status: "MENUNGGU_PEMBAYARAN",
      subtotal: priced.subtotal,
      total: priced.subtotal,
      note: body.catatan?.trim() ? body.catatan.trim().slice(0, 240) : null,
      items: priced.items,
      payment: {
        method: body.metode_bayar,
        status: "BELUM_BAYAR",
        amount: priced.subtotal,
        proofUrl: null,
        proofName: null,
        uploadedAt: null,
        verifiedAt: null,
        rejectionReason: null,
      },
      createdAt: now,
      updatedAt: now,
      paidAt: null,
      completedAt: null,
      cancelledAt: null,
      cancelReason: null,
      timeline: [{ status: "MENUNGGU_PEMBAYARAN", at: now, actor: "GUEST" }],
      printCount: 0,
      lastPrintedAt: null,
    };

    const created = await insertOrder(order);
    await saveIdempotency(idempotencyKey, created.id);

    return ok(serializeOrder(created), 201, { replayed: false });
  } catch (error) {
    return handleApiError(error);
  }
}
