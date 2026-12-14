import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Pengecekan role dilakukan di server layout masing-masing halaman
  // menggunakan data user terbaru dari database, agar perubahan role
  // langsung berlaku tanpa redirect loop.
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/kasir/:path*", "/kds/:path*", "/print/:path*"],
};
