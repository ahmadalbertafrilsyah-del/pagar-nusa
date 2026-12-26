import type { FieldValues, FormField } from "./types";

/**
 * Kartu Tanda Pengenal Anggota (halaman Cek Data).
 *
 * Kolom formulir disusun sendiri oleh admin, sehingga ID kolom seperti "Angkatan",
 * "Tempat Lahir" atau "Alamat" bisa berbeda-beda. Kolom tersebut dikenali dari labelnya.
 */

/** ID kolom inti pas foto 3x4. */
export const FOTO_FIELD_ID = "foto";

const isTanggal = (l: string) => /(tanggal|tgl)/i.test(l);
const isTempat = (l: string) => /tempat/i.test(l);

const KTA_MATCHERS = {
  angkatan: (f: FormField) => /angkatan/i.test(f.label),
  asalLatihan: (f: FormField) => /asal\s*latihan/i.test(f.label),
  /** Satu kolom gabungan, mis. "Tempat, Tanggal Lahir" */
  ttl: (f: FormField) => /lahir/i.test(f.label) && isTempat(f.label) && isTanggal(f.label),
  tempatLahir: (f: FormField) => /tempat\s*lahir/i.test(f.label) && !isTanggal(f.label),
  tanggalLahir: (f: FormField) => /(tanggal|tgl)\.?\s*lahir/i.test(f.label) && !isTempat(f.label),
  alamat: (f: FormField) => /alamat/i.test(f.label) && f.type !== "email",
} as const;

export type KtaKey = keyof typeof KTA_MATCHERS;

/** Kolom formulir yang dipakai untuk isian kartu (berdasarkan labelnya). */
export function findKtaField(fields: FormField[], key: KtaKey): FormField | undefined {
  return fields.find((f) => f.type !== "heading" && KTA_MATCHERS[key](f));
}

/** Apakah kolom ini dibutuhkan kartu, sehingga selalu disalin ke data publik. */
export function isKtaField(f: FormField): boolean {
  if (f.type === "heading") return false;
  return f.id === FOTO_FIELD_ID || Object.values(KTA_MATCHERS).some((m) => m(f));
}

/** Nilai kolom kartu dari data publik; awalan "Lainnya:" dihapus. */
export function ktaValue(fields: FormField[], data: FieldValues, key: KtaKey): string {
  const f = findKtaField(fields, key);
  const raw = (f && data[f.id]) || "";
  return raw.replace(/^Lainnya:\s*/i, "").trim();
}

/** "2004-04-20" → "20 April 2004"; teks lain dikembalikan apa adanya. */
export function formatTanggalIndo(v: string | Date | null | undefined): string {
  if (!v) return "";
  const d = v instanceof Date ? v : /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : null;
  if (!d) return String(v);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

/** Isian teks kartu yang dapat diposisikan pada blanko. */
export type IsiKartu = {
  nia: string;
  nama: string;
  /** Tempat, tanggal lahir — mis. "Lamongan, 20 April 2004" */
  ttl: string;
  alamat: string;
  angkatan: string;
  asalLatihan: string;
  /** Tanggal terverifikasi (tanggal penerbitan kartu) */
  tanggal: string;
};

export function isiKartu(
  fields: FormField[],
  s: { nia: string; nama: string; data: FieldValues; status: string; diverifikasi?: Date | null; updatedAt?: Date | null },
): IsiKartu {
  const gabung = ktaValue(fields, s.data, "ttl");
  const tempat = ktaValue(fields, s.data, "tempatLahir");
  const tgl = formatTanggalIndo(ktaValue(fields, s.data, "tanggalLahir"));
  const verified = s.status === "Terverifikasi";
  return {
    nia: s.nia,
    nama: s.nama,
    ttl: gabung || [tempat, tgl].filter(Boolean).join(", "),
    alamat: ktaValue(fields, s.data, "alamat"),
    angkatan: ktaValue(fields, s.data, "angkatan"),
    asalLatihan: ktaValue(fields, s.data, "asalLatihan"),
    tanggal: verified ? formatTanggalIndo(s.diverifikasi ?? s.updatedAt ?? null) : "",
  };
}

/** Potong pas foto menjadi 3x4 dengan wajah di tengah (transformasi Cloudinary). */
export function pasFotoUrl(url: string, width = 300, hd = false): string {
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  const fmt = hd ? "f_jpg,q_100" : "f_auto,q_auto";
  return url.replace("/image/upload/", `/image/upload/${fmt},c_fill,ar_3:4,g_face,w_${width}/`);
}

/** Isi barcode kartu: tautan pendek ke Cek Data, atau NIA saja. */
export function isiBarcode(nia: string, mode: "tautan" | "nia", origin: string): string {
  return mode === "nia" ? nia : `${origin.replace(/\/+$/, "")}/k/${encodeURIComponent(nia)}`;
}
