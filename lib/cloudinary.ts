import { auth, isFirebaseConfigured } from "./firebase";
import { compressImageToFile } from "./image";

export type UploadScope =
  | "berita"
  | "dokumentasi"
  | "testimoni"
  | "pengaturan"
  | "formulir"
  | "lampiran"
  | "pengurus";

export type UploadedFile = {
  url: string;
  nama: string;
  ukuran: number;
  tipe: string;
};

type SignResponse =
  | {
      mode: "signed";
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
      publicId: string;
      resourceType: "image" | "raw";
    }
  | {
      mode: "unsigned";
      cloudName: string;
      uploadPreset: string;
      folder: string;
      publicId: string;
      resourceType: "image" | "raw";
    };

const MAX_IMAGE_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB sebelum dikompres
const DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB untuk PDF / dokumen

async function requestSignature(params: {
  scope: UploadScope;
  filename: string;
  resourceType: "image" | "raw";
}): Promise<SignResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (isFirebaseConfigured) {
    const user = auth().currentUser;
    if (user) {
      const token = await user.getIdToken().catch(() => "");
      if (token) headers.Authorization = `Bearer ${token}`;
    }
  }
  const res = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as SignResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Gagal menyiapkan unggahan ke Sistem.");
  }
  return data;
}

async function uploadToCloudinaryEndpoint(file: File, sign: SignResponse): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", sign.folder);
  form.append("public_id", sign.publicId);

  if (sign.mode === "signed") {
    form.append("api_key", sign.apiKey);
    form.append("timestamp", String(sign.timestamp));
    form.append("signature", sign.signature);
  } else {
    form.append("upload_preset", sign.uploadPreset);
  }

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(sign.cloudName)}/${sign.resourceType}/upload`,
    { method: "POST", body: form },
  );
  const data = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Gagal mengunggah berkas ke Sistem.");
  }
  return data.secure_url;
}

/**
 * Mengompres gambar besar di browser agar cepat diunggah, lalu menyimpannya ke Cloudinary.
 * Mengembalikan URL HTTPS dari CDN Cloudinary.
 */
export async function uploadImageToCloudinary(
  file: File,
  opts: { scope?: UploadScope; maxDim?: number; quality?: number } = {},
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Berkas harus berupa gambar (JPG, PNG, WebP).");
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error("Ukuran gambar terlalu besar (maksimal 15 MB).");
  }

  const scope = opts.scope ?? "pengaturan";
  const prepared = await compressImageToFile(file, opts.maxDim ?? 1600, opts.quality ?? 0.82);
  const sign = await requestSignature({
    scope,
    filename: prepared.name,
    resourceType: "image",
  });
  return uploadToCloudinaryEndpoint(prepared, sign);
}

/**
 * Mengunggah dokumen / file (PDF, Word, Excel, ZIP, atau gambar) ke Cloudinary.
 */
export async function uploadFileToCloudinary(
  file: File,
  opts: { scope?: UploadScope; maxBytes?: number } = {},
): Promise<UploadedFile> {
  const maxBytes = opts.maxBytes ?? DEFAULT_MAX_FILE_BYTES;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Ukuran berkas melebihi batas maksimal ${mb} MB.`);
  }

  const scope = opts.scope ?? "lampiran";
  if (file.type.startsWith("image/") && file.type !== "image/svg+xml") {
    const url = await uploadImageToCloudinary(file, { scope, maxDim: 1800, quality: 0.85 });
    return { url, nama: file.name, ukuran: file.size, tipe: file.type };
  }

  const sign = await requestSignature({
    scope,
    filename: file.name,
    resourceType: "raw",
  });
  const url = await uploadToCloudinaryEndpoint(file, sign);
  return {
    url,
    nama: file.name,
    ukuran: file.size,
    tipe: file.type || guessMimeFromName(file.name),
  };
}

/**
 * Menghasilkan URL thumbnail teroptimasi dari URL gambar Cloudinary (`f_auto,q_auto,c_limit,w_...`).
 * Bila bukan URL gambar Cloudinary, dikembalikan apa adanya.
 */
export function cloudinaryThumb(url: string, width = 720): string {
  if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) {
    return url;
  }
  // Hindari menggandakan transformasi bila sudah ada
  if (/\/image\/upload\/[^/]*w_\d+/.test(url)) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

/**
 * Versi kualitas cetak (tanpa kompresi q_auto), dipakai saat kartu diekspor ke PDF.
 * `png` untuk gambar transparan (TTD, stempel).
 */
export function cloudinaryHd(url: string, width: number, png = false): string {
  if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  if (/\/image\/upload\/[^/]*w_\d+/.test(url)) return url;
  return url.replace("/image/upload/", `/image/upload/${png ? "f_png" : "f_jpg"},q_100,c_limit,w_${width}/`);
}

/**
 * Menghapus aset dari Cloudinary di latar belakang (hanya berjalan jika admin sedang login).
 */
export async function deleteFromCloudinary(urls: string | string[]): Promise<void> {
  const list = (Array.isArray(urls) ? urls : [urls]).filter(
    (u) => typeof u === "string" && u.startsWith("https://res.cloudinary.com/"),
  );
  if (!list.length || !isFirebaseConfigured) return;

  try {
    const user = auth().currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ urls: list }),
    });
  } catch {
    // Pembersihan best-effort; jangan gagalkan aksi utama pengguna
  }
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function extractFileName(url: string): string {
  if (!url) return "Berkas";
  if (url.startsWith("data:")) return "Gambar";
  try {
    const pathname = new URL(url).pathname;
    const last = decodeURIComponent(pathname.split("/").pop() || "Berkas");
    // Rapikan akhiran acak 8 karakter hex sebelum ekstensi jika berasal dari upload kita
    return last.replace(/-[0-9a-f]{8}(\.[a-z0-9]+)$/i, "$1");
  } catch {
    return "Berkas";
  }
}

function guessMimeFromName(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    zip: "application/zip",
    rar: "application/vnd.rar",
    csv: "text/csv",
    txt: "text/plain",
  };
  return map[ext] ?? "application/octet-stream";
}
