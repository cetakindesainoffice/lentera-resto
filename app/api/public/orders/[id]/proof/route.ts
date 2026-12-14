import { fail, handleApiError, ok } from "@/lib/api";
import { getGuestSessionToken } from "@/lib/auth";
import { getOrderById, getSessionByToken, nowIso, updateOrder } from "@/lib/db";
import { serializeOrder } from "@/lib/orders";
import { getSupabaseAdmin } from "@/lib/supabase";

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

    const session = await getSessionByToken(token);
    const order = await getOrderById(id);
    if (!session || !order || order.sessionId !== session.id) {
      return fail("NOT_FOUND", "Pesanan tidak ditemukan", 404);
    }
    if (order.payment.status === "LUNAS") {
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
    const path = `${order.number}-${Date.now()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const supabase = getSupabaseAdmin();
    const upload = await supabase.storage.from("proofs").upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (upload.error) {
      return fail("UPLOAD_FAILED", `Gagal mengunggah bukti: ${upload.error.message}`, 500);
    }
    const publicUrl = supabase.storage.from("proofs").getPublicUrl(path).data.publicUrl;

    const now = nowIso();
    const updated = await updateOrder(order.id, {
      payment: {
        ...order.payment,
        status: "MENUNGGU_VERIFIKASI",
        proofUrl: publicUrl,
        proofName: file.name,
        uploadedAt: now,
        rejectionReason: null,
      },
      timeline: [...order.timeline, { status: "MENUNGGU_VERIFIKASI", at: now, actor: "GUEST" }],
      updatedAt: now,
    });

    return ok(serializeOrder(updated), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
