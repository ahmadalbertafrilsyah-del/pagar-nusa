import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
  verifyFirebaseAdminIdToken,
} from "@/lib/server-admin-auth";

const PUBLIC_SCOPES = new Set(["formulir", "testimoni"]);

const ALLOWED_SCOPES = new Set([
  "berita",
  "dokumentasi",
  "testimoni",
  "pengaturan",
  "formulir",
  "lampiran",
  "pengurus",
]);

const ALLOWED_IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"]);
const ALLOWED_RAW_EXT = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "zip",
  "rar",
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

export function parseCloudinaryConfig() {
  let cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    "";
  let apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  let apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";

  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl && cloudinaryUrl.startsWith("cloudinary://")) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (!apiKey) apiKey = decodeURIComponent(parsed.username);
      if (!apiSecret) apiSecret = decodeURIComponent(parsed.password);
      if (!cloudName) cloudName = parsed.hostname;
    } catch {
      // Abaikan format CLOUDINARY_URL yang tidak valid
    }
  }

  const rootFolder = (process.env.CLOUDINARY_FOLDER?.trim() || "pagar-nusa")
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-zA-Z0-9/_-]/g, "-");
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() || "";

  return { cloudName, apiKey, apiSecret, rootFolder: rootFolder || "pagar-nusa", uploadPreset };
}

export function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}

function sanitizePublicId(filename: string, resourceType: "image" | "raw"): { publicId: string; ext: string } | null {
  const clean = filename.trim();
  const dot = clean.lastIndexOf(".");
  const rawBase = dot > 0 ? clean.slice(0, dot) : clean;
  const ext = dot > 0 ? clean.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";

  if (resourceType === "image") {
    if (ext && !ALLOWED_IMAGE_EXT.has(ext)) return null;
  } else {
    if (!ext || !ALLOWED_RAW_EXT.has(ext)) return null;
  }

  const base =
    rawBase
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "berkas";

  const rand = crypto.randomBytes(4).toString("hex");
  const publicId = resourceType === "raw" ? `${base}-${rand}.${ext}` : `${base}-${rand}`;
  return { publicId, ext };
}

export async function POST(request: NextRequest) {
  const { cloudName, apiKey, apiSecret, rootFolder, uploadPreset } = parseCloudinaryConfig();

  if (!cloudName || ((!apiKey || !apiSecret) && !uploadPreset)) {
    return NextResponse.json(
      {
        error:
          "Cloudinary belum dikonfigurasi. Isi NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET pada file .env.local (atau Environment Variables di Vercel).",
      },
      { status: 503 },
    );
  }

  let body: { scope?: string; filename?: string; resourceType?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const scope = ALLOWED_SCOPES.has(body.scope ?? "") ? (body.scope as string) : "lampiran";

  // Folder admin wajib memiliki sesi/token pengurus; folder publik (formulir & testimoni) terbuka untuk semua pengunjung
  if (!PUBLIC_SCOPES.has(scope)) {
    const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    let authorized = verifyAdminSessionToken(cookieToken);
    if (!authorized) {
      const authHeader = request.headers.get("authorization") ?? "";
      const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      authorized = Boolean(idToken && (await verifyFirebaseAdminIdToken(idToken)));
    }
    if (!authorized) {
      return NextResponse.json({ error: "Akses unggahan khusus pengurus ditolak." }, { status: 403 });
    }
  }
  const resourceType: "image" | "raw" = body.resourceType === "raw" ? "raw" : "image";
  const parsed = sanitizePublicId(body.filename || (resourceType === "image" ? "foto.webp" : ""), resourceType);

  if (!parsed) {
    return NextResponse.json(
      {
        error:
          resourceType === "image"
            ? "Format gambar tidak didukung. Gunakan JPG, PNG, WebP, GIF, atau AVIF."
            : "Format berkas tidak diizinkan. Gunakan PDF, Word, Excel, PowerPoint, ZIP, TXT, CSV, atau Gambar.",
      },
      { status: 400 },
    );
  }

  const folder = `${rootFolder}/${scope}`;

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        folder,
        public_id: parsed.publicId,
        timestamp,
      },
      apiSecret,
    );
    return NextResponse.json({
      mode: "signed",
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      publicId: parsed.publicId,
      resourceType,
    });
  }

  return NextResponse.json({
    mode: "unsigned",
    cloudName,
    uploadPreset,
    folder,
    publicId: parsed.publicId,
    resourceType,
  });
}
