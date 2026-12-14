import { fail, handleApiError, ok } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);

    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") ?? "menu");

    if (!(file instanceof File)) {
      return fail("VALIDATION_ERROR", "File wajib diunggah", 400);
    }
    if (!ALLOWED.includes(file.type)) {
      return fail("VALIDATION_ERROR", "Format harus JPG, PNG, atau WEBP", 400);
    }
    if (file.size > MAX_SIZE) {
      return fail("VALIDATION_ERROR", "Ukuran file maksimal 5 MB", 400);
    }

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const safeKind = ["menu", "branding", "qris"].includes(kind) ? kind : "menu";
    const bucket = safeKind === "menu" ? "menu" : "branding";
    const filename = `${safeKind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const supabase = getSupabaseAdmin();
    const upload = await supabase.storage.from(bucket).upload(filename, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (upload.error) {
      return fail("UPLOAD_FAILED", `Gagal mengunggah: ${upload.error.message}`, 500);
    }

    const url = supabase.storage.from(bucket).getPublicUrl(filename).data.publicUrl;
    return ok({ url, name: file.name }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
