import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type QueryConstraint,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { db } from "./firebase";
import type { Berita, Foto, Kegiatan, LampiranBerita } from "./types";

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

/* -------------------------------------------------------------- Berita --- */

function mapLampiran(raw: unknown): LampiranBerita[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && typeof (x as { url?: unknown }).url === "string")
    .map((x) => ({
      nama: typeof x.nama === "string" && x.nama.trim() ? x.nama.trim() : "Lampiran",
      url: String(x.url),
      ukuran: typeof x.ukuran === "number" ? x.ukuran : undefined,
      tipe: typeof x.tipe === "string" ? x.tipe : undefined,
    }));
}

function mapBerita(id: string, d: DocumentData): Berita {
  return {
    id,
    judul: d.judul ?? "",
    ringkasan: d.ringkasan ?? "",
    isi: d.isi ?? "",
    kategori: d.kategori ?? "",
    cover: d.cover ?? "",
    lampiran: mapLampiran(d.lampiran),
    penulis: d.penulis ?? "",
    published: !!d.published,
    tanggal: toDate(d.tanggal),
    updatedAt: toDate(d.updatedAt),
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export type BeritaPage = {
  items: Berita[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
};

/** Berita yang sudah terbit, terbaru lebih dulu. */
export async function listPublishedBerita(opts: {
  pageSize?: number;
  kategori?: string;
  after?: QueryDocumentSnapshot<DocumentData> | null;
} = {}): Promise<BeritaPage> {
  const size = opts.pageSize ?? 9;
  const base: QueryConstraint[] = [where("published", "==", true)];
  if (opts.kategori) base.push(where("kategori", "==", opts.kategori));
  try {
    const q = [...base, orderBy("tanggal", "desc")];
    if (opts.after) q.push(startAfter(opts.after));
    q.push(limit(size));
    const snap = await getDocs(query(collection(db(), "berita"), ...q));
    return {
      items: snap.docs.map((d) => mapBerita(d.id, d.data())),
      cursor: snap.docs.length === size ? snap.docs[snap.docs.length - 1] : null,
    };
  } catch (e) {
    // Indeks gabungan belum dibuat: ambil tanpa urutan lalu urutkan di browser.
    if ((e as { code?: string }).code !== "failed-precondition") throw e;
    console.warn("[berita] Indeks Firestore belum dibuat. Lihat README.", e);
    const snap = await getDocs(query(collection(db(), "berita"), ...base));
    const items = snap.docs
      .map((d) => mapBerita(d.id, d.data()))
      .sort((a, b) => (b.tanggal?.getTime() ?? 0) - (a.tanggal?.getTime() ?? 0));
    return { items, cursor: null };
  }
}

export async function getBerita(id: string): Promise<Berita | null> {
  try {
    const snap = await getDoc(doc(db(), "berita", id));
    return snap.exists() ? mapBerita(snap.id, snap.data()) : null;
  } catch (e) {
    if ((e as { code?: string }).code === "permission-denied") return null;
    throw e;
  }
}

export async function adminListBerita(): Promise<Berita[]> {
  const snap = await getDocs(query(collection(db(), "berita"), orderBy("tanggal", "desc")));
  return snap.docs.map((d) => mapBerita(d.id, d.data()));
}

export type BeritaInput = Omit<Berita, "id" | "updatedAt" | "tanggal"> & { tanggal: Date };

/** Simpan berita. Berita baru mendapat ID dari judul (slug) agar URL-nya rapi. */
export async function adminSaveBerita(id: string | null, input: BeritaInput): Promise<string> {
  let docId = id;
  if (!docId) {
    const base = slugify(input.judul) || "berita";
    docId = base;
    let n = 2;
    while ((await getDoc(doc(db(), "berita", docId))).exists()) docId = `${base}-${n++}`;
  }
  await setDoc(doc(db(), "berita", docId), {
    ...input,
    tanggal: Timestamp.fromDate(input.tanggal),
    updatedAt: serverTimestamp(),
  });
  return docId;
}

export async function adminDeleteBerita(id: string): Promise<void> {
  const snap = await getDoc(doc(db(), "berita", id));
  const data = snap.exists() ? mapBerita(snap.id, snap.data()) : null;
  await deleteDoc(doc(db(), "berita", id));
  if (data) {
    void deleteFromCloudinary([data.cover, ...data.lampiran.map((l) => l.url)]);
  }
}

/* ------------------------------------------------- Dokumentasi kegiatan --- */

function mapKegiatan(id: string, d: DocumentData): Kegiatan {
  return {
    id,
    judul: d.judul ?? "",
    tanggal: d.tanggal ?? "",
    lokasi: d.lokasi ?? "",
    deskripsi: d.deskripsi ?? "",
    cover: d.cover ?? "",
    jumlahFoto: d.jumlahFoto ?? 0,
  };
}

export async function listKegiatan(max?: number): Promise<Kegiatan[]> {
  const c: QueryConstraint[] = [orderBy("tanggal", "desc")];
  if (max) c.push(limit(max));
  const snap = await getDocs(query(collection(db(), "kegiatan"), ...c));
  return snap.docs.map((d) => mapKegiatan(d.id, d.data()));
}

export async function getKegiatan(id: string): Promise<Kegiatan | null> {
  const snap = await getDoc(doc(db(), "kegiatan", id));
  return snap.exists() ? mapKegiatan(snap.id, snap.data()) : null;
}

export async function listFoto(kegiatanId: string): Promise<Foto[]> {
  const snap = await getDocs(
    query(collection(db(), "kegiatan", kegiatanId, "foto"), orderBy("order", "asc")),
  );
  return snap.docs.map((d) => ({
    id: d.id,
    src: d.data().src ?? "",
    caption: d.data().caption ?? "",
    order: d.data().order ?? 0,
  }));
}

export type KegiatanInput = Pick<Kegiatan, "judul" | "tanggal" | "lokasi" | "deskripsi">;

export async function adminSaveKegiatan(id: string | null, input: KegiatanInput): Promise<string> {
  if (id) {
    await updateDoc(doc(db(), "kegiatan", id), { ...input, updatedAt: serverTimestamp() });
    return id;
  }
  const ref = await addDoc(collection(db(), "kegiatan"), {
    ...input,
    cover: "",
    jumlahFoto: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function adminAddFoto(
  kegiatanId: string,
  foto: { src: string; thumb: string; caption: string; order: number },
  setAsCover: boolean,
): Promise<Foto> {
  const ref = await addDoc(collection(db(), "kegiatan", kegiatanId, "foto"), {
    src: foto.src,
    caption: foto.caption,
    order: foto.order,
  });
  await updateDoc(doc(db(), "kegiatan", kegiatanId), {
    jumlahFoto: increment(1),
    ...(setAsCover ? { cover: foto.thumb } : {}),
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id, src: foto.src, caption: foto.caption, order: foto.order };
}

export async function adminUpdateFoto(kegiatanId: string, fotoId: string, patch: Partial<Omit<Foto, "id">>) {
  await updateDoc(doc(db(), "kegiatan", kegiatanId, "foto", fotoId), patch);
}

export async function adminSetCover(kegiatanId: string, thumb: string) {
  await updateDoc(doc(db(), "kegiatan", kegiatanId), { cover: thumb, updatedAt: serverTimestamp() });
}

export async function adminDeleteFoto(kegiatanId: string, fotoId: string, src?: string) {
  await deleteDoc(doc(db(), "kegiatan", kegiatanId, "foto", fotoId));
  await updateDoc(doc(db(), "kegiatan", kegiatanId), {
    jumlahFoto: increment(-1),
    updatedAt: serverTimestamp(),
  });
  if (src) void deleteFromCloudinary(src);
}

export async function adminDeleteKegiatan(id: string) {
  const fotos = await getDocs(collection(db(), "kegiatan", id, "foto"));
  const urls = fotos.docs.map((d) => String(d.data().src ?? "")).filter(Boolean);
  for (let i = 0; i < fotos.docs.length; i += 400) {
    const batch = writeBatch(db());
    fotos.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(doc(db(), "kegiatan", id));
  if (urls.length) void deleteFromCloudinary(urls);
}

/* ------------------------------------------------------------- Format --- */

export function formatTanggal(d: Date | string | null, opts?: { short?: boolean }): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d + "T00:00:00") : d;
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: opts?.short ? "short" : "long",
    year: "numeric",
  });
}

export function toInputDate(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Perkiraan lama baca (menit), ±200 kata per menit. */
export function lamaBaca(b: { isi: string; ringkasan?: string }): number {
  const kata = `${b.ringkasan ?? ""} ${b.isi}`
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(kata / 200));
}

/** Cuplikan teks polos dari isi berita (untuk kartu). */
export function cuplikan(b: { isi: string; ringkasan?: string }, max = 150): string {
  const src = (b.ringkasan?.trim() || b.isi)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, "")
    .replace(/^\s*[-\d.]+\s/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return src.length > max ? src.slice(0, max).replace(/\s+\S*$/, "") + "…" : src;
}
