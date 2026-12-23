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
