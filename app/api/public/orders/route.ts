import { fail, handleApiError, ok, readJson } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import { mutateDb, newId, nextOrderNumber } from "@/lib/db";
import { priceCart } from "@/lib/pricing";
import { serializeOrder } from "@/lib/orders";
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

    const result = mutateDb((db) => {
      const replayedId = db.idempotency[idempotencyKey];
      if (replayedId) {
        const existing = db.orders.find((order) => order.id === replayedId);
        if (existing) return { kind: "replay" as const, order: existing };
      }

      const session = db.sessions.find(
        (item) => item.token === guestToken && item.status === "OPEN",
      );
      if (!session) return { kind: "session" as const };

      const table = db.tables.find((item) => item.id === session.tableId);
      if (!table || table.deletedAt) return { kind: "table" as const };
      if (!table.active) return { kind: "table_inactive" as const };

      const priced = priceCart(db, body.items!);
      const now = new Date().toISOString();

      const order: Order = {
        id: newId("ord"),
        number: nextOrderNumber(db),
        sessionId: session.id,
        tableId: table.id,
        tableNumber: table.number,
        status: "MENUNGGU_PEMBAYARAN",
        subtotal: priced.subtotal,
        total: priced.subtotal,
        note: body.catatan?.trim() ? body.catatan.trim().slice(0, 240) : null,
        items: priced.items,
        payment: {
          method: body.metode_bayar!,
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

      db.orders.push(order);
      db.idempotency[idempotencyKey] = order.id;
      return { kind: "ok" as const, order };
    });

    if (result.kind === "session") {
      return fail("SESSION_CLOSED", "Sesi meja sudah ditutup", 409);
    }
    if (result.kind === "table") {
      return fail("NOT_FOUND", "Meja tidak ditemukan", 404);
    }
    if (result.kind === "table_inactive") {
      return fail("TABLE_INACTIVE", "Meja sedang tidak aktif", 409);
    }

    return ok(serializeOrder(result.order), result.kind === "replay" ? 200 : 201, {
      replayed: result.kind === "replay",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
