import QRCode from "qrcode";
import { fail, handleApiError } from "@/lib/api";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdmin())) return fail("UNAUTHORIZED", "Belum login", 401);
    const { id } = await params;
    const db = getDb();
    const table = db.tables.find((item) => item.id === id && !item.deletedAt);
    if (!table) return fail("NOT_FOUND", "Meja tidak ditemukan", 404);

    const origin = new URL(request.url).origin;
    const size = Math.min(
      1024,
      Math.max(128, Number(new URL(request.url).searchParams.get("size") ?? 512)),
    );

    const buffer = await QRCode.toBuffer(`${origin}/m/${table.token}`, {
      type: "png",
      width: size,
      margin: 2,
      color: { dark: "#3F2D23", light: "#FFFFFF" },
    });

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
