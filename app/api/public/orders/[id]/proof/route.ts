import fs from "node:fs";
import path from "node:path";
import { fail, handleApiError, ok } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db";
import { pushTimeline, serializeOrder } from "@/lib/orders";
import { UPLOAD_DIR, uploadUrl } from "@/lib/uploads";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_SIZE = 2 * 1024 * 1024;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const token = await getGuestSessionToken();
    if (!token) {
      return fail("UNAUTHORIZED", "Sesi meja tidak ditemukan", 401);
    }

    const orderCheck = getDb().orders.find((order) => order.id === id);
    if (!orderCheck) {
      return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    }
    if (orderCheck.payment.status === "LUNAS") {
      return fail("ALREADY_PAID", "Pesanan sudah lunas", 409);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail("VALIDATION_ERROR", "File bukti wajib diunggah", 400);
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return fail("VALIDATION_ERROR", "Format harus JPG, PNG, WEBP, atau PDF", 400);
    }
    if (file.size > MAX_SIZE) {
      return fail("VALIDATION_ERROR", "Ukuran file maksimal 2 MB", 400);
    }

    const ext =
      file.type === "application/pdf"
        ? "pdf"
        : file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
    const filename = `${orderCheck.number}-${Date.now()}.${ext}`;
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(UPLOAD_DIR, filename),
      Buffer.from(await file.arrayBuffer()),
    );

    const updated = mutateDb((db) => {
      const order = db.orders.find((item) => item.id === id);
      if (!order) return null;

      const session = db.sessions.find((item) => item.token === token);
      if (!session || session.id !== order.sessionId) return null;

      order.payment.proofUrl = uploadUrl(filename);
      order.payment.proofName = file.name;
      order.payment.uploadedAt = new Date().toISOString();
      order.payment.status = "MENUNGGU_VERIFIKASI";
      order.payment.rejectionReason = null;
      pushTimeline(order, "MENUNGGU_VERIFIKASI", "GUEST");
      return order;
    });

    if (!updated) {
      return fail("FORBIDDEN", "Pesanan bukan milik sesi ini", 403);
    }

    return ok(serializeOrder(updated), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
