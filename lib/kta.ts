import type { FieldValues, FormField } from "./types";

/**
 * Kartu Tanda Pengenal Anggota (halaman Cek Data).
 *
 * Kolom formulir disusun sendiri oleh admin, sehingga ID kolom "Angkatan" dan
 * "Asal Latihan" bisa berbeda-beda. Kolom tersebut dikenali dari labelnya.
 */

/** ID kolom inti pas foto 3x4. */
export const FOTO_FIELD_ID = "foto";

const KTA_LABELS = {
  angkatan: /angkatan/i,
  asalLatihan: /asal\s*latihan/i,
} as const;

export type KtaKey = keyof typeof KTA_LABELS;

/** Kolom formulir yang dipakai untuk isian kartu (berdasarkan labelnya). */
export function findKtaField(fields: FormField[], key: KtaKey): FormField | undefined {
  return fields.find((f) => f.type !== "heading" && KTA_LABELS[key].test(f.label));
}

/** Apakah kolom ini dibutuhkan kartu, sehingga selalu disalin ke data publik. */
export function isKtaField(f: FormField): boolean {
  if (f.type === "heading") return false;
  return f.id === FOTO_FIELD_ID || Object.values(KTA_LABELS).some((re) => re.test(f.label));
}

/** Nilai kolom kartu dari data publik; awalan "Lainnya:" dihapus. */
export function ktaValue(fields: FormField[], data: FieldValues, key: KtaKey): string {
  const f = findKtaField(fields, key);
  const raw = (f && data[f.id]) || "";
  return raw.replace(/^Lainnya:\s*/i, "").trim();
}

/** Potong pas foto menjadi 3x4 dengan wajah di tengah (transformasi Cloudinary). */
export function pasFotoUrl(url: string, width = 300): string {
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,c_fill,ar_3:4,g_face,w_${width}/`,
  );
}
