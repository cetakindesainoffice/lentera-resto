import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { UPLOAD_DIR, uploadMimeType } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Menyajikan file hasil upload yang dibuat saat runtime.
 *
 * Next.js produksi hanya memindai folder `public` sekali saat server start,
 * sehingga file upload baru (QRIS, foto menu, bukti bayar) tidak pernah
 * disajikan lewat static handler. Route ini membaca langsung dari disk.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;

  // Cegah path traversal dan hanya izinkan nama file yang kita buat sendiri.
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const mime = uploadMimeType(name);
  if (!mime) return new NextResponse("Not found", { status: 404 });

  try {
    const file = await readFile(path.join(UPLOAD_DIR, name));
    return new NextResponse(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Length": String(file.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
