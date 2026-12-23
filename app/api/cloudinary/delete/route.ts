import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
  verifyFirebaseAdminIdToken,
} from "@/lib/server-admin-auth";
import { parseCloudinaryConfig, signCloudinaryParams } from "../sign/route";

function extractCloudinaryAsset(
  url: string,
  cloudName: string,
): { publicId: string; resourceType: "image" | "raw" | "video" } | null {
  try {
    const u = new URL(url);
    if (u.hostname !== "res.cloudinary.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts[0] !== cloudName || parts[2] !== "upload") return null;
    const resourceType = parts[1] as "image" | "raw" | "video";
    if (!["image", "raw", "video"].includes(resourceType)) return null;

    const rest = parts.slice(3);
    const vIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
    const idSegments = vIdx >= 0 ? rest.slice(vIdx + 1) : rest.filter((seg) => !seg.includes(","));
    if (!idSegments.length) return null;

    let publicId = decodeURIComponent(idSegments.join("/"));
    if (resourceType !== "raw") {
      publicId = publicId.replace(/\.[a-zA-Z0-9]+$/, "");
    }
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const { cloudName, apiKey, apiSecret, rootFolder } = parseCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  let authorized = verifyAdminSessionToken(cookieToken);
  if (!authorized) {
    const authHeader = request.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    authorized = Boolean(idToken && (await verifyFirebaseAdminIdToken(idToken)));
  }
  if (!authorized) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  }

  let body: { urls?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const urls = Array.isArray(body.urls) ? body.urls.slice(0, 50) : [];
  let deleted = 0;

  for (const url of urls) {
    if (typeof url !== "string" || !url.startsWith("https://res.cloudinary.com/")) continue;
    const asset = extractCloudinaryAsset(url, cloudName);
    if (!asset || !asset.publicId.startsWith(`${rootFolder}/`)) continue;

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ public_id: asset.publicId, timestamp }, apiSecret);
    const form = new URLSearchParams({
      public_id: asset.publicId,
      api_key: apiKey,
      timestamp: String(timestamp),
      signature,
    });

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${asset.resourceType}/destroy`, {
      method: "POST",
      body: form,
    });
    if (res.ok) deleted++;
  }

  return NextResponse.json({ ok: true, deleted });
}
