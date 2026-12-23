import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { slugify } from "./content";
import { db } from "./firebase";
import type {
  BagianFormulir,
  FieldValues,
  Formulir,
  KategoriPeserta,
  MetodeBayar,
  ResponFormulir,
  StatusBayar,
  TipeHarga,
} from "./types";

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

/** Slug yang dipakai halaman tetap dan tidak boleh menjadi ID formulir. */
const SLUG_TERPAKAI = new Set(["anggota", "baru"]);

/** ID unik untuk halaman / pertanyaan baru (panggil hanya dari event handler). */
export function idBaru(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
}

const KATEGORI_KOSONG = (label: string, tipe: TipeHarga): KategoriPeserta => ({ label, tipe, harga: 0 });

/** Formulir baru benar-benar kosong: satu halaman tanpa pertanyaan. */
export function formulirKosong(): Omit<Formulir, "id" | "createdAt" | "updatedAt"> {
  return {
    judul: "",
    deskripsi: "",
    cover: "",
    waktu: "",
    lokasi: "",
    tampil: false,
    buka: true,
    bagian: [{ id: "hal_1", judul: "", deskripsi: "", linkGrup: "", fields: [] }],
    grup: { aktif: false, judul: "Gabung Grup Peserta", url: "", deskripsi: "", wajibKonfirmasi: true },
    biaya: {
      tipe: "gratis",
      harga: 0,
      internal: KATEGORI_KOSONG("Anggota / Santri Darul Ma'arif", "gratis"),
      eksternal: KATEGORI_KOSONG("Peserta Umum", "tetap"),
    },
    metode: { tunai: true, transfer: false, qris: false },
    bank: { nama: "", rekening: "", atasNama: "" },
    qrisGambar: "",
    pesanSukses: "Terima kasih, pendaftaran Anda sudah kami terima.",
  };
}

function mapKategori(raw: unknown, fallback: KategoriPeserta): KategoriPeserta {
  const r = (raw ?? {}) as Partial<KategoriPeserta>;
  return {
    label: typeof r.label === "string" ? r.label : fallback.label,
    tipe: r.tipe === "ikhlas" || r.tipe === "tetap" || r.tipe === "gratis" ? r.tipe : fallback.tipe,
    harga: Number(r.harga) || 0,
  };
}

function mapFormulir(id: string, d: DocumentData): Formulir {
  const k = formulirKosong();
  const bagian: BagianFormulir[] = Array.isArray(d.bagian)
    ? d.bagian.map((b: Partial<BagianFormulir>, i: number) => ({
        id: b.id || `hal_${i + 1}`,
        judul: b.judul ?? "",
        deskripsi: b.deskripsi ?? "",
        linkGrup: b.linkGrup ?? "",
        fields: Array.isArray(b.fields) ? b.fields : [],
      }))
    : k.bagian;
  return {
    id,
    judul: d.judul ?? "",
    deskripsi: d.deskripsi ?? "",
    cover: d.cover ?? "",
    waktu: d.waktu ?? "",
    lokasi: d.lokasi ?? "",
    tampil: !!d.tampil,
    buka: d.buka !== false,
    bagian: bagian.length ? bagian : k.bagian,
    grup: { ...k.grup, ...(d.grup ?? {}) },
    biaya: {
      tipe: d.biaya?.tipe ?? "gratis",
      harga: Number(d.biaya?.harga) || 0,
      internal: mapKategori(d.biaya?.internal, k.biaya.internal),
      eksternal: mapKategori(d.biaya?.eksternal, k.biaya.eksternal),
    },
    metode: { ...k.metode, ...(d.metode ?? {}) },
    bank: { ...k.bank, ...(d.bank ?? {}) },
    qrisGambar: d.qrisGambar ?? "",
    pesanSukses: d.pesanSukses ?? k.pesanSukses,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

const terbaruDulu = (a: Formulir, b: Formulir) =>
  (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);

/* -------------------------------------------------------------- Publik --- */

/** Formulir yang ditampilkan di situs (tanpa indeks gabungan: urut di browser). */
export async function listFormulirPublik(): Promise<Formulir[]> {
  const snap = await getDocs(query(collection(db(), "formulir"), where("tampil", "==", true)));
  return snap.docs.map((d) => mapFormulir(d.id, d.data())).sort(terbaruDulu);
}

export async function getFormulir(id: string): Promise<Formulir | null> {
  try {
    const snap = await getDoc(doc(db(), "formulir", id));
    return snap.exists() ? mapFormulir(snap.id, snap.data()) : null;
  } catch (e) {
    if ((e as { code?: string }).code === "permission-denied") return null;
    throw e;
  }
}

/** Semua pertanyaan (tanpa judul bagian) dari seluruh halaman. */
export function semuaPertanyaan(f: Pick<Formulir, "bagian">) {
  return f.bagian.flatMap((b) => b.fields).filter((x) => x.type !== "heading");
}

export type Tagihan = { tipe: TipeHarga; harga: number; label: string };

/** Skema biaya yang berlaku untuk peserta (berdasarkan kategori bila berjenjang). */
export function tagihanUntuk(f: Formulir, kategori: "" | "internal" | "eksternal"): Tagihan {
  const b = f.biaya;
  if (b.tipe === "berjenjang") {
    const k = kategori === "internal" ? b.internal : b.eksternal;
    return { tipe: k.tipe, harga: k.tipe === "tetap" ? k.harga : 0, label: k.label };
  }
  return { tipe: b.tipe, harga: b.tipe === "tetap" ? b.harga : 0, label: "" };
}

export function ringkasBiaya(f: Formulir): string {
  const b = f.biaya;
  const teks = (t: TipeHarga, h: number) => (t === "gratis" ? "Gratis" : t === "ikhlas" ? "Seikhlasnya" : rupiah(h));
  if (b.tipe === "berjenjang") return `${teks(b.internal.tipe, b.internal.harga)} / ${teks(b.eksternal.tipe, b.eksternal.harga)}`;
  return teks(b.tipe, b.harga);
}

export const rupiah = (n: number) => `Rp ${Math.round(n || 0).toLocaleString("id-ID")}`;

export type KirimRespon = {
  data: FieldValues;
  kategori: "" | "internal" | "eksternal";
  nominal: number;
  metode: "" | MetodeBayar;
  bukti: string;
};

export async function kirimRespon(formId: string, r: KirimRespon): Promise<void> {
  const statusBayar: StatusBayar = r.metode && r.nominal > 0 ? "Menunggu Konfirmasi" : "Gratis";
  await addDoc(collection(db(), "formulir", formId, "respon"), {
    data: r.data,
    kategori: r.kategori,
    nominal: Math.max(0, Math.round(r.nominal || 0)),
    metode: r.metode,
    bukti: r.bukti,
    statusBayar,
    createdAt: serverTimestamp(),
  });
}

/* --------------------------------------------------------------- Admin --- */

export async function adminListFormulir(): Promise<Formulir[]> {
  const snap = await getDocs(collection(db(), "formulir"));
  return snap.docs.map((d) => mapFormulir(d.id, d.data())).sort(terbaruDulu);
}

export async function adminHitungRespon(formId: string): Promise<number> {
  const snap = await getCountFromServer(collection(db(), "formulir", formId, "respon"));
  return snap.data().count;
}

export type FormulirInput = Omit<Formulir, "id" | "createdAt" | "updatedAt">;

export async function adminSaveFormulir(id: string | null, input: FormulirInput): Promise<string> {
  let docId = id;
  const payload: Record<string, unknown> = { ...input, updatedAt: serverTimestamp() };
  if (!docId) {
    const base = slugify(input.judul) || "formulir";
    docId = SLUG_TERPAKAI.has(base) ? `${base}-1` : base;
    let n = 2;
    while ((await getDoc(doc(db(), "formulir", docId))).exists()) docId = `${base}-${n++}`;
    payload.createdAt = serverTimestamp();
  }
  await setDoc(doc(db(), "formulir", docId), payload, { merge: true });
  return docId;
}

export async function adminSetFormulir(id: string, patch: Partial<Pick<Formulir, "tampil" | "buka">>) {
  await updateDoc(doc(db(), "formulir", id), { ...patch, updatedAt: serverTimestamp() });
}

/** Hapus formulir beserta seluruh responnya. */
export async function adminDeleteFormulir(id: string): Promise<void> {
  const snap = await getDocs(collection(db(), "formulir", id, "respon"));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db());
    for (const d of snap.docs.slice(i, i + 400)) batch.delete(d.ref);
    await batch.commit();
  }
  await deleteDoc(doc(db(), "formulir", id));
}

export async function adminListRespon(formId: string): Promise<ResponFormulir[]> {
  const snap = await getDocs(
    query(collection(db(), "formulir", formId, "respon"), orderBy("createdAt", "desc")),
  );
  return snap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      data: v.data ?? {},
      kategori: v.kategori ?? "",
      nominal: Number(v.nominal) || 0,
      metode: v.metode ?? "",
      bukti: v.bukti ?? "",
      statusBayar: v.statusBayar ?? "Gratis",
      createdAt: toDate(v.createdAt),
    };
  });
}

export async function adminSetStatusBayar(formId: string, responId: string, statusBayar: StatusBayar) {
  await updateDoc(doc(db(), "formulir", formId, "respon", responId), { statusBayar });
}

export async function adminDeleteRespon(formId: string, responId: string) {
  await deleteDoc(doc(db(), "formulir", formId, "respon", responId));
}
