import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { DEFAULT_SETTINGS } from "./defaults";
import type { SiteSettings } from "./types";

const ORG_NAME = "PR. Pagar Nusa PP. Darul Ma'arif";

export type ServerBeritaSEO = {
  id: string;
  judul: string;
  ringkasan: string;
  isi: string;
  kategori: string;
  cover: string;
  penulis: string;
  published: boolean;
  tanggalIso: string | null;
  updatedIso: string | null;
};

export type ServerKegiatanSEO = {
  id: string;
  judul: string;
  tanggal: string;
  lokasi: string;
  deskripsi: string;
  cover: string;
  jumlahFoto: number;
  updatedIso: string | null;
};

type FirestoreValue = {
  nullValue?: null;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  stringValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

function parseValue(v: FirestoreValue | undefined): unknown {
  if (!v) return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue?.values ?? []).map(parseValue);
  if ("mapValue" in v) return parseFields(v.mapValue?.fields);
  return undefined;
}

function parseFields(fields?: Record<string, FirestoreValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, val] of Object.entries(fields)) {
    out[k] = parseValue(val);
  }
  return out;
}

function firestoreBaseUrl(): string | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return null;
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
}

export function resolveBaseUrl(settings?: Partial<SiteSettings> | null): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    settings?.siteUrl,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "",
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
  ];

  for (const raw of candidates) {
    const cleaned = raw?.trim().replace(/\/+$/, "");
    if (!cleaned) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`);
      return url.origin;
    } catch {
      continue;
    }
  }
  return "http://localhost:3000";
}

export function resolveGoogleVerification(settings?: Partial<SiteSettings> | null): string | undefined {
  const raw =
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
    settings?.googleSiteVerification?.trim() ||
    "";
  if (!raw) return undefined;
  const match = raw.match(/content=["']([^"']+)["']/i);
  return (match ? match[1] : raw).trim() || undefined;
}

export function stripRichText(raw: string, maxLen = 160): string {
  const plain = raw
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLen) return plain;
  return plain.slice(0, maxLen - 1).trimEnd() + "…";
}

export async function getServerSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");

  const base = firestoreBaseUrl();
  if (!base) return DEFAULT_SETTINGS;

  try {
    const res = await fetch(`${base}/config/site`);
    if (!res.ok) return DEFAULT_SETTINGS;
    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    return { ...DEFAULT_SETTINGS, ...parseFields(json.fields) } as SiteSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getServerBerita(slug: string): Promise<ServerBeritaSEO | null> {
  "use cache";
  cacheLife("minutes");

  const base = firestoreBaseUrl();
  if (!base || !slug) return null;

  try {
    const res = await fetch(`${base}/berita/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> };
    const d = parseFields(json.fields);
    if (!d.published) return null;
    return {
      id: slug,
      judul: String(d.judul ?? ""),
      ringkasan: String(d.ringkasan ?? ""),
      isi: String(d.isi ?? ""),
      kategori: String(d.kategori ?? ""),
      cover: String(d.cover ?? ""),
      penulis: String(d.penulis ?? ORG_NAME),
      published: true,
      tanggalIso: typeof d.tanggal === "string" ? d.tanggal : null,
      updatedIso: typeof d.updatedAt === "string" ? d.updatedAt : null,
    };
  } catch {
    return null;
  }
}

export async function getServerKegiatan(id: string): Promise<ServerKegiatanSEO | null> {
  "use cache";
  cacheLife("minutes");

  const base = firestoreBaseUrl();
  if (!base || !id) return null;

  try {
    const res = await fetch(`${base}/kegiatan/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    const d = parseFields(json.fields);
    return {
      id,
      judul: String(d.judul ?? ""),
      tanggal: String(d.tanggal ?? ""),
      lokasi: String(d.lokasi ?? ""),
      deskripsi: String(d.deskripsi ?? ""),
      cover: String(d.cover ?? ""),
      jumlahFoto: typeof d.jumlahFoto === "number" ? d.jumlahFoto : 0,
      updatedIso: typeof d.updatedAt === "string" ? d.updatedAt : null,
    };
  } catch {
    return null;
  }
}

export async function getServerSitemapEntries(): Promise<{
  berita: ServerBeritaSEO[];
  kegiatan: ServerKegiatanSEO[];
}> {
  "use cache";
  cacheLife("minutes");

  const base = firestoreBaseUrl();
  if (!base) return { berita: [], kegiatan: [] };

  const [berita, kegiatan] = await Promise.all([
    fetchPublishedBeritaList(base),
    fetchKegiatanList(base),
  ]);
  return { berita, kegiatan };
}

async function fetchPublishedBeritaList(base: string): Promise<ServerBeritaSEO[]> {
  try {
    const res = await fetch(`${base}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "berita" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "published" },
              op: "EQUAL",
              value: { booleanValue: true },
            },
          },
          limit: 500,
        },
      }),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, FirestoreValue> };
    }>;

    const items: ServerBeritaSEO[] = [];
    for (const row of rows) {
      const doc = row.document;
      if (!doc?.name) continue;
      const id = decodeURIComponent(doc.name.split("/").pop() ?? "");
      if (!id) continue;
      const d = parseFields(doc.fields);
      if (!d.published) continue;
      items.push({
        id,
        judul: String(d.judul ?? ""),
        ringkasan: String(d.ringkasan ?? ""),
        isi: String(d.isi ?? ""),
        kategori: String(d.kategori ?? ""),
        cover: String(d.cover ?? ""),
        penulis: String(d.penulis ?? ORG_NAME),
        published: true,
        tanggalIso: typeof d.tanggal === "string" ? d.tanggal : null,
        updatedIso: typeof d.updatedAt === "string" ? d.updatedAt : null,
      });
    }
    return items.sort((a, b) => (b.tanggalIso ?? "").localeCompare(a.tanggalIso ?? ""));
  } catch {
    return [];
  }
}

async function fetchKegiatanList(base: string): Promise<ServerKegiatanSEO[]> {
  try {
    const res = await fetch(`${base}/kegiatan?pageSize=300`);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }>;
    };
    const items: ServerKegiatanSEO[] = [];
    for (const doc of json.documents ?? []) {
      if (!doc.name) continue;
      const id = decodeURIComponent(doc.name.split("/").pop() ?? "");
      if (!id) continue;
      const d = parseFields(doc.fields);
      items.push({
        id,
        judul: String(d.judul ?? ""),
        tanggal: String(d.tanggal ?? ""),
        lokasi: String(d.lokasi ?? ""),
        deskripsi: String(d.deskripsi ?? ""),
        cover: String(d.cover ?? ""),
        jumlahFoto: typeof d.jumlahFoto === "number" ? d.jumlahFoto : 0,
        updatedIso: typeof d.updatedAt === "string" ? d.updatedAt : null,
      });
    }
    return items.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Preview tautan (Open Graph) untuk WhatsApp, Facebook, Telegram, X   */
/* ------------------------------------------------------------------ */

export const SITE_NAME = ORG_NAME;
export const DEFAULT_OG_IMAGE = "/og-default.jpg";
const OG_W = 1200;
const OG_H = 630;

export type OgImage = {
  url: string;
  width: number;
  height: number;
  alt: string;
  type?: string;
};

/**
 * Mengubah URL gambar menjadi thumbnail preview tautan.
 * Gambar Cloudinary diubah ke JPG 1200×630 berkualitas sedang, karena WhatsApp/Facebook
 * kerap gagal menampilkan WebP atau file berukuran besar (hasil unggahan admin berformat WebP).
 * Mengembalikan null bila URL tidak dapat dipakai (kosong / bukan https).
 */
export function ogImageUrl(url: string | null | undefined): string | null {
  const raw = url?.trim();
  if (!raw || !raw.startsWith("https://")) return null;
  const m = raw.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/);
  if (!m) return raw;
  const rest = m[2].replace(/\.(webp|png|gif|avif|heic|heif|jpe?g|bmp|tiff?)$/i, ".jpg");
  return `${m[1]}c_fill,g_auto,w_${OG_W},h_${OG_H},q_auto:good,f_jpg/${rest}`;
}

/** Gambar pertama di isi berita (format markdown `![alt](url)`). */
export function firstImageInRichText(raw: string): string | null {
  const re = /!\[[^\]]*\]\((\S+?)(?:\s+"[^"]*")?\)/g;
  for (const match of raw.matchAll(re)) {
    if (match[1].startsWith("https://")) return match[1];
  }
  return null;
}

/**
 * Daftar gambar Open Graph: kandidat pertama yang valid, lalu gambar hero situs,
 * lalu gambar bawaan berlogo (selalu ada sehingga preview tidak pernah kosong).
 */
export function buildOgImages(
  alt: string,
  candidates: Array<string | null | undefined>,
  settings?: Partial<SiteSettings> | null,
): OgImage[] {
  for (const c of [...candidates, settings?.heroGambar]) {
    const url = ogImageUrl(c);
    if (url) {
      const isCloudinary = url.includes("res.cloudinary.com/");
      return [
        {
          url,
          width: OG_W,
          height: OG_H,
          alt,
          ...(isCloudinary ? { type: "image/jpeg" } : {}),
        },
      ];
    }
  }
  return [{ url: DEFAULT_OG_IMAGE, width: OG_W, height: OG_H, alt: SITE_NAME, type: "image/jpeg" }];
}

/**
 * Metadata lengkap untuk halaman statis: judul, deskripsi, canonical, Open Graph & Twitter
 * khusus halaman tersebut, agar preview tautan sesuai halaman yang dibagikan (bukan beranda).
 */
export async function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  index?: boolean;
}): Promise<Metadata> {
  const settings = await getServerSiteSettings();
  const images = buildOgImages(opts.title, [opts.image], settings);
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: SITE_NAME,
      url: opts.path,
      title: opts.title,
      description: opts.description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: images.map((i) => i.url),
    },
    ...(opts.index === false ? { robots: { index: false, follow: true } } : {}),
  };
}

export type ServerFormulirSEO = {
  id: string;
  judul: string;
  deskripsi: string;
  cover: string;
  waktu: string;
  lokasi: string;
};

export async function getServerFormulir(id: string): Promise<ServerFormulirSEO | null> {
  "use cache";
  cacheLife("minutes");

  const base = firestoreBaseUrl();
  if (!base || !id) return null;

  try {
    const res = await fetch(`${base}/formulir/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    const d = parseFields(json.fields);
    if (!d.tampil) return null;
    return {
      id,
      judul: String(d.judul ?? ""),
      deskripsi: String(d.deskripsi ?? ""),
      cover: String(d.cover ?? ""),
      waktu: String(d.waktu ?? ""),
      lokasi: String(d.lokasi ?? ""),
    };
  } catch {
    return null;
  }
}
