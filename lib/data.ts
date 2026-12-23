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

export function validateNia(nia: string): string | null {
  if (!nia) return "NIA wajib diisi.";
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

export function ensureCoreFields(fields: FormField[]): FormField[] {
  const result = [...fields];
  for (const core of DEFAULT_FIELDS.filter((f) => f.locked)) {
    const idx = result.findIndex((f) => f.id === core.id);
    if (idx === -1) result.unshift({ ...core });
    else result[idx] = { ...result[idx], type: core.type, required: true, locked: true };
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

function publicSubset(fields: FormField[], data: FieldValues): FieldValues {
  const out: FieldValues = {};
  for (const f of fields) {
    if (f.type === "heading" || !f.showInSearch) continue;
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

  const existing = await getDoc(doc(db(), "publik", nia));
  if (existing.exists()) throw new NiaTerdaftarError();

  const status: StatusSantri = "Menunggu Verifikasi";
  const batch = writeBatch(db());
  batch.set(doc(db(), "santri", nia), {
    nia,
    nama,
    data,
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db(), "publik", nia), {
    nia,
    nama,
    status,
    data: publicSubset(fields, data),
    updatedAt: serverTimestamp(),
  });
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
      nia: v.nia ?? d.id,
      nama: v.nama ?? "",
      data: v.data ?? {},
      status: v.status ?? "Menunggu Verifikasi",
      createdAt: toDate(v.createdAt),
      updatedAt: toDate(v.updatedAt),
    };
  });
}

/**
 * Simpan (tambah / ubah) data santri oleh admin.
 * Jika NIA berubah, dokumen lama dihapus dan dibuat dokumen baru.
 */
export async function adminSaveSantri(
  fields: FormField[],
  values: FieldValues,
  status: StatusSantri,
  originalNia: string | null,
): Promise<void> {
  const nia = normalizeNia(values.nia ?? "");
  const nama = (values.nama ?? "").trim();
  const data: FieldValues = { ...values, nia, nama };

  const ref = doc(db(), "santri", nia);
  const isRename = originalNia !== null && originalNia !== nia;
  let createdAt: unknown = serverTimestamp();

  if (originalNia === null || isRename) {
    const exists = await getDoc(ref);
    if (exists.exists()) throw new NiaTerdaftarError();
  }
  if (originalNia !== null) {
    const old = await getDoc(doc(db(), "santri", originalNia));
    if (old.exists() && old.data().createdAt) createdAt = old.data().createdAt;
  }

  const batch = writeBatch(db());
  batch.set(ref, { nia, nama, data, status, createdAt, updatedAt: serverTimestamp() });
  batch.set(doc(db(), "publik", nia), {
    nia,
    nama,
    status,
    data: publicSubset(fields, data),
    updatedAt: serverTimestamp(),
  });
  if (isRename && originalNia) {
    batch.delete(doc(db(), "santri", originalNia));
    batch.delete(doc(db(), "publik", originalNia));
  }
  await batch.commit();
}

export async function adminSetStatus(nia: string, status: StatusSantri): Promise<void> {
  const batch = writeBatch(db());
  batch.update(doc(db(), "santri", nia), { status, updatedAt: serverTimestamp() });
  batch.update(doc(db(), "publik", nia), { status, updatedAt: serverTimestamp() });
  await batch.commit();
}

export async function adminDeleteSantri(nia: string): Promise<void> {
  const snap = await getDoc(doc(db(), "santri", nia));
  const urls = snap.exists()
    ? Object.values((snap.data().data ?? {}) as Record<string, string>).filter(
        (v) => typeof v === "string" && v.startsWith("https://res.cloudinary.com/"),
      )
    : [];
  await deleteDoc(doc(db(), "santri", nia));
  await deleteDoc(doc(db(), "publik", nia));
  if (urls.length) void deleteFromCloudinary(urls);
}

/** Menulis ulang koleksi publik agar sesuai pengaturan "tampil di pencarian". */
export async function syncPublicData(fields: FormField[]): Promise<number> {
  const all = await listSantri();
  for (let i = 0; i < all.length; i += 400) {
    const batch = writeBatch(db());
    for (const s of all.slice(i, i + 400)) {
      batch.set(doc(db(), "publik", s.nia), {
        nia: s.nia,
        nama: s.nama,
        status: s.status,
        data: publicSubset(fields, s.data),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return all.length;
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
