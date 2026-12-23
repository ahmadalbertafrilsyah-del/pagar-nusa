import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "./lib/server-admin-auth";

function withAdminSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const hasValidSession = verifyAdminSessionToken(sessionCookie);

  // Halaman login admin
  if (pathname === "/admin/login") {
    if (hasValidSession && !searchParams.has("reauth")) {
      return withAdminSecurityHeaders(NextResponse.redirect(new URL("/admin", request.url)));
    }
    return withAdminSecurityHeaders(NextResponse.next());
  }

  // Seluruh halaman dashboard /admin lainnya wajib memiliki sesi admin terverifikasi
  if (!hasValidSession) {
    return withAdminSecurityHeaders(NextResponse.redirect(new URL("/admin/login", request.url)));
  }

  return withAdminSecurityHeaders(NextResponse.next());
}

/**
 * Proxy hanya dijalankan pada rute /admin agar seluruh halaman pengunjung
 * (/, /berita, /dokumentasi, /profil, /formulir, /cek-data) bebas diakses umum tanpa hambatan.
 */
export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
