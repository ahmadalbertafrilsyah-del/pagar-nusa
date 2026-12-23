import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "pn_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 12; // 12 jam

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.CLOUDINARY_API_SECRET?.trim() ||
    `pn-fallback-${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "dev"}-${process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "local"}`
  );
}

function hmacHex(payload: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
}

export function createAdminSessionToken(uid: string): string {
  const exp = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  const payload = `${uid}.${exp}`;
  const sig = hmacHex(payload);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [uid, expStr, sig] = parts;
  if (!uid || !/^\d+$/.test(expStr) || !/^[0-9a-f]{64}$/.test(sig)) return false;

  const exp = Number(expStr);
  if (exp <= Math.floor(Date.now() / 1000)) return false;

  const expected = hmacHex(`${uid}.${expStr}`);
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export async function verifyFirebaseAdminIdToken(
  idToken: string,
): Promise<{ uid: string; email: string } | null> {
  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!firebaseApiKey || !projectId || !idToken) return null;

  const authRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    },
  );
  if (!authRes.ok) return null;

  const authData = (await authRes.json()) as {
    users?: Array<{ localId?: string; email?: string }>;
  };
  const user = authData.users?.[0];
  if (!user?.localId) return null;

  const adminDocRes = await fetch(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(user.localId)}`,
    {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    },
  );
  if (!adminDocRes.ok) return null;

  return { uid: user.localId, email: user.email ?? "" };
}
