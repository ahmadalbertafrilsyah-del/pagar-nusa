import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { db } from "./firebase";
import { DEFAULT_FIELDS, DEFAULT_SETTINGS } from "./defaults";
import { FOTO_FIELD_ID, isKtaField } from "./kta";
import type {
  FieldValues,
  FormField,
  PublicSantri,
  Santri,
  SiteSettings,
  StatusSantri,
} from "./types";

/* ---------------------------------------------------------------- NIA --- */

/** Menyeragamkan NIA: hapus spasi, huruf besar. Karakter "/" tidak diizinkan. */
export function normalizeNia(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

/** Validasi NIA; bila `required` false, NIA kosong dianggap sah. */
export function validateNia(nia: string, required = true): string | null {
  if (!nia) return required ? "NIA wajib diisi." : null;
  if (nia.length < 3) return "NIA terlalu pendek.";
  if (nia.length > 40) return "NIA terlalu panjang.";
  if (!/^[A-Z0-9.\-_]+$/.test(nia))
    return "NIA hanya boleh berisi huruf, angka, titik (.), strip (-), atau garis bawah (_).";
  return null;
}

/* ----------------------------------------------------------- Settings --- */

export async function getSiteSettings(): Promise<SiteSettings> {
  const snap = await getDoc(doc(db(), "config", "site"));
  return { ...DEFAULT_SETTINGS, ...(snap.exists() ? snap.data() : {}) } as SiteSettings;
}

export async function saveSiteSettings(s: SiteSettings): Promise<void> {
  await setDoc(doc(db(), "config", "site"), s);
}

/* --------------------------------------------------------- Form config --- */

/** Apakah kolom NIA diwajibkan menurut susunan formulir. */
export function isNiaRequired(fields: FormField[]): boolean {
  return fields.find((f) => f.id === "nia")?.required !== false;
}

/**
 * ID dokumen anggota: NIA bila diisi. Anggota tanpa NIA memakai ID acak berawalan
 * huruf kecil "a-" sehingga tidak mungkin bentrok dengan NIA (yang selalu huruf besar).
 */
function newAnonId(): string {
  return "a-" + doc(collection(db(), "santri")).id;
}

export const isAnonId = (id: string) => id.startsWith("a-");

export function ensureCoreFields(fields: FormField[]): FormField[] {
  const result = [...fields];
  for (const core of DEFAULT_FIELDS.filter((f) => f.locked)) {
    const idx = result.findIndex((f) => f.id === core.id);
    if (idx === -1) {
      if (core.id === FOTO_FIELD_ID) {
        // Kolom foto ditambahkan tepat setelah NIA / Nama, bukan di paling atas
        const after = Math.max(result.findIndex((f) => f.id === "nia"), result.findIndex((f) => f.id === "nama"));
        result.splice(after + 1, 0, { ...core });
      } else result.unshift({ ...core });
      continue;
    }
    const cur = result[idx];
    result[idx] = {
      ...cur,
      type: core.type,
      // NIA bawaannya wajib & foto bawaannya tidak wajib (keduanya bisa diatur admin); Nama selalu wajib
      required: core.id === "nia" ? cur.required !== false : core.id === FOTO_FIELD_ID ? cur.required === true : true,
      // Foto selalu tampil di Cek Data karena dipakai kartu tanda pengenal
      showInSearch: core.id === FOTO_FIELD_ID ? true : cur.showInSearch,
      locked: true,
    };
  }
  return result;
}

export async function getFormFields(): Promise<FormField[]> {
  const snap = await getDoc(doc(db(), "config", "form"));
  const fields = snap.exists() ? (snap.data().fields as FormField[]) : null;
  return ensureCoreFields(fields && fields.length ? fields : DEFAULT_FIELDS);
}

export async function saveFormFields(fields: FormField[]): Promise<void> {
  await setDoc(doc(db(), "config", "form"), { fields: ensureCoreFields(fields) });
}

/* -------------------------------------------------------------- Santri --- */

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

/**
 * Tanggal verifikasi: dipertahankan bila sudah ada, diisi sekarang saat baru diverifikasi,
 * dikosongkan bila status bukan Terverifikasi.
 */
function verifiedStamp(status: StatusSantri, prev: Date | null | undefined): unknown {
  if (status !== "Terverifikasi") return null;
  return prev ? Timestamp.fromDate(prev) : serverTimestamp();
}

function publicSubset(fields: FormField[], data: FieldValues): FieldValues {
  const out: FieldValues = {};
  for (const f of fields) {
    // Kolom kartu tanda pengenal (foto, angkatan, asal latihan) selalu ikut
    if (f.type === "heading" || !(f.showInSearch || isKtaField(f))) continue;
    if (f.id === "nia" || f.id === "nama") continue;
    if (data[f.id]) out[f.id] = data[f.id];
  }
  return out;
}

export class NiaTerdaftarError extends Error {
  constructor() {
    super("NIA sudah terdaftar.");
  }
}

/** Dipakai oleh formulir publik. */
export async function submitSantri(fields: FormField[], values: FieldValues): Promise<void> {
  const nia = normalizeNia(values.nia ?? "");
  const nama = (values.nama ?? "").trim();
  const data: FieldValues = { ...values, nia, nama };

  if (nia) {
    const existing = await getDoc(doc(db(), "publik", nia));
    if (existing.exists()) throw new NiaTerdaftarError();
  }

  const status: StatusSantri = "Menunggu Verifikasi";
  const batch = writeBatch(db());
  batch.set(doc(db(), "santri", nia || newAnonId()), {
    nia,
    nama,
    data,
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  // Tanpa NIA berarti tidak bisa dicari lewat Cek Data
  if (nia) {
    batch.set(doc(db(), "publik", nia), {
      nia,
      nama,
      status,
      data: publicSubset(fields, data),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

/** Pencarian publik berdasarkan NIA. */
export async function findByNia(raw: string): Promise<PublicSantri | null> {
  const nia = normalizeNia(raw);
  if (validateNia(nia)) return null;
  const snap = await getDoc(doc(db(), "publik", nia));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    nia: d.nia,
    nama: d.nama,
    status: d.status,
    data: d.data ?? {},
    diverifikasi: toDate(d.diverifikasi),
    updatedAt: toDate(d.updatedAt),
  };
}

/* ---------------------------------------------------------- Admin only --- */

export async function isAdmin(uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db(), "admins", uid));
  return snap.exists();
}

export async function listSantri(): Promise<Santri[]> {
  const snap = await getDocs(query(collection(db(), "santri"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      nia: v.nia ?? (isAnonId(d.id) ? "" : d.id),
      nama: v.nama ?? "",
      data: v.data ?? {},
      status: v.status ?? "Menunggu Verifikasi",
      diverifikasi: toDate(v.diverifikasi),
      createdAt: toDate(v.createdAt),
      updatedAt: toDate(v.updatedAt),
    };
  });
}

/**
 * Simpan (tambah / ubah) data anggota oleh admin.
 * ID dokumen mengikuti NIA; jika NIA berubah / dikosongkan, dokumen dipindah ke ID baru.
 */
export async function adminSaveSantri(
  fields: FormField[],
  values: FieldValues,
  status: StatusSantri,
  original: Santri | null,
): Promise<void> {
  const nia = normalizeNia(values.nia ?? "");
  const nama = (values.nama ?? "").trim();
  const data: FieldValues = { ...values, nia, nama };

  const id = nia || (original && isAnonId(original.id) ? original.id : newAnonId());
  const ref = doc(db(), "santri", id);
  const isMove = original !== null && original.id !== id;

  if (nia && (original === null || isMove)) {
    const exists = await getDoc(ref);
    if (exists.exists()) throw new NiaTerdaftarError();
  }
  const createdAt: unknown = original?.createdAt ? Timestamp.fromDate(original.createdAt) : serverTimestamp();
  const diverifikasi = verifiedStamp(status, original?.diverifikasi);

  const batch = writeBatch(db());
  batch.set(ref, { nia, nama, data, status, diverifikasi, createdAt, updatedAt: serverTimestamp() });
  if (nia) {
    batch.set(doc(db(), "publik", nia), {
      nia,
      nama,
      status,
      diverifikasi,
      data: publicSubset(fields, data),
      updatedAt: serverTimestamp(),
    });
  }
  if (isMove && original) batch.delete(doc(db(), "santri", original.id));
  if (original?.nia && original.nia !== nia) batch.delete(doc(db(), "publik", original.nia));
  await batch.commit();
}

/**
 * Impor massal data anggota (dari Excel).
 * NIA yang sudah ada dilewati, atau diperbarui bila `overwrite` aktif
 * (nilai lama seperti foto tetap dipertahankan bila kolomnya kosong di Excel).
 */
export async function adminImportSantri(
  fields: FormField[],
  rows: { values: FieldValues; status: StatusSantri }[],
  existing: Santri[],
  overwrite: boolean,
): Promise<{ added: number; updated: number; skipped: number }> {
  const byNia = new Map(existing.filter((s) => s.nia).map((s) => [s.nia, s]));
  let added = 0;
  let updated = 0;
  let skipped = 0;
  const ops: {
    id: string;
    nia: string;
    nama: string;
    data: FieldValues;
    status: StatusSantri;
    diverifikasi: unknown;
    createdAt: unknown;
  }[] = [];

  for (const r of rows) {
    const nia = normalizeNia(r.values.nia ?? "");
    const nama = (r.values.nama ?? "").trim();
    const old = nia ? byNia.get(nia) : undefined;
    if (old && !overwrite) {
      skipped++;
      continue;
    }
    const merged: FieldValues = { ...(old?.data ?? {}) };
    for (const [k, v] of Object.entries(r.values)) if (v) merged[k] = v;
    ops.push({
      id: old?.id ?? (nia || newAnonId()),
      nia,
      nama,
      data: { ...merged, nia, nama },
      status: r.status,
      diverifikasi: verifiedStamp(r.status, old?.diverifikasi),
      createdAt: old?.createdAt ? Timestamp.fromDate(old.createdAt) : serverTimestamp(),
    });
    if (old) updated++;
    else added++;
  }

  // 2 penulisan per anggota; batas batch Firestore 500
  for (let i = 0; i < ops.length; i += 200) {
    const batch = writeBatch(db());
    for (const o of ops.slice(i, i + 200)) {
      batch.set(doc(db(), "santri", o.id), {
        nia: o.nia,
        nama: o.nama,
        data: o.data,
        status: o.status,
        diverifikasi: o.diverifikasi,
        createdAt: o.createdAt,
        updatedAt: serverTimestamp(),
      });
      if (o.nia) {
        batch.set(doc(db(), "publik", o.nia), {
          nia: o.nia,
          nama: o.nama,
          status: o.status,
          diverifikasi: o.diverifikasi,
          data: publicSubset(fields, o.data),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  }
  return { added, updated, skipped };
}

export async function adminDeleteSantri(s: Santri): Promise<void> {
  const snap = await getDoc(doc(db(), "santri", s.id));
  const urls = snap.exists()
    ? Object.values((snap.data().data ?? {}) as Record<string, string>).filter(
        (v) => typeof v === "string" && v.startsWith("https://res.cloudinary.com/"),
      )
    : [];
  await deleteDoc(doc(db(), "santri", s.id));
  if (s.nia) await deleteDoc(doc(db(), "publik", s.nia));
  if (urls.length) void deleteFromCloudinary(urls);
}

/** Menulis ulang koleksi publik agar sesuai pengaturan "tampil di pencarian". */
export async function syncPublicData(fields: FormField[]): Promise<number> {
  const all = await listSantri();
  for (let i = 0; i < all.length; i += 400) {
    const batch = writeBatch(db());
    for (const s of all.slice(i, i + 400).filter((x) => x.nia)) {
      batch.set(doc(db(), "publik", s.nia), {
        nia: s.nia,
        nama: s.nama,
        status: s.status,
        // Data lama belum punya tanggal verifikasi: pakai waktu perubahan terakhir sebagai perkiraan
        diverifikasi:
          s.status !== "Terverifikasi"
            ? null
            : Timestamp.fromDate(s.diverifikasi ?? s.updatedAt ?? s.createdAt ?? new Date()),
        data: publicSubset(fields, s.data),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return all.length;
}

/**
 * Naikkan angka ini setiap kali daftar kolom yang disalin ke koleksi publik berubah
 * (mis. kolom kartu baru), agar data anggota lama ikut diperbarui otomatis.
 * 2 = tempat/tanggal lahir & alamat ikut kartu.
 */
const PUBLIK_VERSI = 2;

/** Dipanggil dari panel admin: sinkronkan ulang koleksi publik bila masih versi lama. */
export async function ensurePublicDataCurrent(): Promise<void> {
  const ref = doc(db(), "config", "publik");
  const snap = await getDoc(ref);
  if ((snap.data()?.versi ?? 0) >= PUBLIK_VERSI) return;
  await syncPublicData(await getFormFields());
  await setDoc(ref, { versi: PUBLIK_VERSI }, { merge: true });
}

/* ------------------------------------------------------------- Helpers --- */

export function formatValue(field: FormField | undefined, value: string | undefined): string {
  if (!value) return "-";
  if (field?.type === "checkbox") return value.split("\n").filter(Boolean).join(", ");
  if (field?.type === "scale") return `${value} / ${field.scaleMax === 10 ? 10 : 5}`;
  if (field?.type === "date") {
    const d = new Date(value + "T00:00:00");
    if (!isNaN(d.getTime()))
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }
  return value;
}

export function formatDateTime(d: Date | null): string {
  if (!d) return "-";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function firebaseErrorMessage(e: unknown, context?: "submit-santri"): string {
  if (e instanceof NiaTerdaftarError) return "NIA tersebut sudah terdaftar. Gunakan menu Cek Data untuk melihatnya.";
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "permission-denied":
      if (context === "submit-santri") {
        return "Pengiriman ditolak. Kemungkinan NIA sudah terdaftar atau formulir pendataan sedang ditutup.";
      }
      return "Akses database masih terkunci di Firebase. Salin isi file firestore.rules lalu klik Publish di Firebase Console → Firestore Database → Rules.";
    case "unavailable":
      return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Email atau kata sandi salah.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
    case "auth/network-request-failed":
      return "Gagal terhubung. Periksa koneksi internet Anda.";
  }
  return (e as Error)?.message || "Terjadi kesalahan. Silakan coba lagi.";
}
