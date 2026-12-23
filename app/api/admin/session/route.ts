import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyFirebaseAdminIdToken,
} from "@/lib/server-admin-auth";

export async function POST(request: Request) {
  let body: { idToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const verified = await verifyFirebaseAdminIdToken(body.idToken?.trim() ?? "");
  if (!verified) {
    const denied = NextResponse.json(
      { error: "Akses ditolak. Akun ini tidak terdaftar sebagai pengurus/admin." },
      { status: 403 },
    );
    denied.cookies.delete(ADMIN_COOKIE_NAME);
    return denied;
  }

  const token = createAdminSessionToken(verified.uid);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
