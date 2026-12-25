import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Blanko (latar) Kartu Tanda Pengenal per rentang angkatan.
 *
 * Tanda tangan / desain kartu bisa berganti tiap ketua, sehingga admin mengunggah
 * gambar blanko untuk tiap rentang angkatan (mis. 2019–2022 dan 2023–…) lalu
 * menggeser posisi tiap isian (foto, NIA, nama, TTD, barcode, dst.) di atasnya.
 * Disimpan di dokumen `config/blanko` (dibaca publik, diubah admin).
 */

/** Elemen yang diposisikan di atas gambar blanko. */
export const ELEMEN_KEYS = [
  "foto",
  "nia",
  "nama",
  "ttl",
  "alamat",
  "angkatan",
  "tanggal",
  "stempel",
  "ttd",
  "namaKetua",
  "niaKetua",
  "barcode",
] as const;

export type ElemenKey = (typeof ELEMEN_KEYS)[number];

export type ElemenTipe = "teks" | "foto" | "ttd" | "stempel" | "barcode";

export const ELEMEN_INFO: Record<ElemenKey, { label: string; tipe: ElemenTipe; ket: string }> = {
  foto: { label: "Pas Foto", tipe: "foto", ket: "Pas foto 3x4 anggota" },
  nia: { label: "No. Anggota", tipe: "teks", ket: "NIA" },
  nama: { label: "Nama", tipe: "teks", ket: "Nama lengkap" },
  ttl: { label: "Tempat/Tgl Lahir", tipe: "teks", ket: "Tempat lahir + tanggal lahir" },
  alamat: { label: "Alamat", tipe: "teks", ket: "Alamat lengkap" },
  angkatan: { label: "Angkatan", tipe: "teks", ket: "Angkatan" },
  tanggal: { label: "Tanggal Terbit", tipe: "teks", ket: "Tanggal terverifikasi, mis. 20 April 2026" },
  stempel: { label: "Stempel", tipe: "stempel", ket: "Gambar stempel persegi 1:1 (PNG transparan)" },
  ttd: { label: "TTD Ketua", tipe: "ttd", ket: "Gambar tanda tangan (PNG transparan)" },
  namaKetua: { label: "Nama Ketua", tipe: "teks", ket: "Nama ketua penanda tangan" },
  niaKetua: { label: "NIA Ketua", tipe: "teks", ket: "Nomor NIA ketua, di bawah garis nama" },
  barcode: { label: "Barcode", tipe: "barcode", ket: "Barcode garis menuju Cek Data" },
};

export type RataTeks = "left" | "center" | "right";

export type ElemenKartu = {
  /** Posisi & ukuran dalam persen terhadap lebar / tinggi kartu */
  x: number;
  y: number;
  w: number;
  h: number;
  tampil: boolean;
  /** Ukuran huruf dalam persen lebar kartu (cqw) */
  ukuran: number;
  tebal: boolean;
  kapital: boolean;
  rata: RataTeks;
  warna: string;
};

export type IsiBarcode = "tautan" | "nia";

export type BlankoKartu = {
  id: string;
  nama: string;
  /** URL gambar blanko (Cloudinary), rasio KTA 85,6 x 54 mm (landscape) */
  gambar: string;
  /** Angkatan pertama yang memakai blanko ini; null = tanpa batas bawah */
  mulai: number | null;
  /** Angkatan terakhir; null = sampai sekarang */
  sampai: number | null;
  /** Gambar tanda tangan ketua (PNG transparan) */
  ttd: string;
  /** Gambar stempel (persegi 1:1, PNG transparan) */
  stempel: string;
  namaKetua: string;
  niaKetua: string;
  isiBarcode: IsiBarcode;
  elemen: Record<ElemenKey, ElemenKartu>;
};

export type DaftarBlanko = { daftar: BlankoKartu[] };

export const DEFAULT_BLANKO: DaftarBlanko = { daftar: [] };

/** Rasio kartu (lebar / tinggi); kotak persegi fisik: tinggi% = lebar% x RASIO_KARTU. */
export const RASIO_KARTU = 85.6 / 53.98;

/** Elemen yang kotaknya selalu persegi secara fisik (1:1). */
export const ELEMEN_PERSEGI: readonly ElemenKey[] = ["stempel"];

const teks = (x: number, y: number, w: number, h = 5.6): ElemenKartu => ({
  x,
  y,
  w,
  h,
  tampil: true,
  ukuran: 2.5,
  tebal: false,
  kapital: false,
  rata: "left",
  warna: "#1c1f1d",
});

/** Tata letak awal (mengikuti contoh blanko standar); admin tinggal menggeser sesuai desainnya. */
export function defaultElemen(): Record<ElemenKey, ElemenKartu> {
  return {
    foto: { ...teks(4.2, 39.2, 17.4, 36.6), rata: "center" },
    nia: { ...teks(48.5, 38.9, 48), tebal: true },
    nama: { ...teks(48.5, 45.7, 48), tebal: true, kapital: true },
    ttl: teks(48.5, 52.5, 48),
    alamat: { ...teks(48.5, 59.3, 48), ukuran: 2.2 },
    angkatan: teks(48.5, 66.1, 48),
    tanggal: teks(80.2, 73.4, 19),
    stempel: { ...teks(63.5, 76.5, 12.5, 12.5 * RASIO_KARTU), rata: "center" },
    ttd: { ...teks(68.5, 82.6, 28, 11), rata: "center" },
    namaKetua: { ...teks(68, 88.4, 29.5), tebal: true, rata: "center" },
    niaKetua: { ...teks(71.5, 94.2, 26, 5), ukuran: 2.2 },
    barcode: { ...teks(4.2, 80.5, 40, 12), rata: "center" },
  };
}

export function newBlanko(id: string, nama: string, mulai: number | null): BlankoKartu {
  return {
    id,
    nama,
    gambar: "",
    mulai,
    sampai: null,
    ttd: "",
    stempel: "",
    namaKetua: "",
    niaKetua: "",
    isiBarcode: "tautan",
    elemen: defaultElemen(),
  };
}

function toYear(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n >= 1900 && n <= 2999 ? Math.trunc(n) : null;
}

const clamp = (v: unknown, min: number, max: number, fb: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;

function sanitizeElemen(raw: unknown): Record<ElemenKey, ElemenKartu> {
  const base = defaultElemen();
  const src = raw && typeof raw === "object" ? (raw as Record<string, Record<string, unknown>>) : {};
  for (const k of ELEMEN_KEYS) {
    const e = src[k];
    if (!e || typeof e !== "object") continue;
    const d = base[k];
    base[k] = {
      x: clamp(e.x, 0, 100, d.x),
      y: clamp(e.y, 0, 100, d.y),
      w: clamp(e.w, 1, 100, d.w),
      h: clamp(e.h, 1, 100, d.h),
      tampil: e.tampil !== false,
      ukuran: clamp(e.ukuran, 0.8, 12, d.ukuran),
      tebal: e.tebal === true,
      kapital: e.kapital === true,
      rata: e.rata === "center" || e.rata === "right" ? e.rata : "left",
      warna: typeof e.warna === "string" && /^#[0-9a-f]{6}$/i.test(e.warna) ? e.warna : d.warna,
    };
  }
  return base;
}

function sanitize(raw: unknown): DaftarBlanko {
  if (!raw || typeof raw !== "object") return DEFAULT_BLANKO;
  const list = (raw as Record<string, unknown>).daftar;
  if (!Array.isArray(list)) return DEFAULT_BLANKO;
  return {
    daftar: list
      .filter((b): b is Record<string, unknown> => !!b && typeof b === "object")
      .map((b, i) => ({
        id: typeof b.id === "string" && b.id ? b.id : `blanko_${i}`,
        nama: typeof b.nama === "string" ? b.nama : "",
        gambar: typeof b.gambar === "string" ? b.gambar : "",
        mulai: toYear(b.mulai),
        sampai: toYear(b.sampai),
        ttd: typeof b.ttd === "string" ? b.ttd : "",
        stempel: typeof b.stempel === "string" ? b.stempel : "",
        namaKetua: typeof b.namaKetua === "string" ? b.namaKetua : "",
        niaKetua: typeof b.niaKetua === "string" ? b.niaKetua : "",
        isiBarcode: b.isiBarcode === "nia" ? "nia" : "tautan",
        elemen: sanitizeElemen(b.elemen),
      })),
  };
}

export async function getDaftarBlanko(): Promise<DaftarBlanko> {
  const snap = await getDoc(doc(db(), "config", "blanko"));
  return snap.exists() ? sanitize(snap.data()) : DEFAULT_BLANKO;
}

export async function saveDaftarBlanko(data: DaftarBlanko): Promise<void> {
  const r = (n: number) => Math.round(n * 100) / 100;
  await setDoc(doc(db(), "config", "blanko"), {
    daftar: data.daftar.map((b) => ({
      id: b.id,
      nama: b.nama.trim(),
      gambar: b.gambar,
      mulai: b.mulai,
      sampai: b.sampai,
      ttd: b.ttd,
      stempel: b.stempel,
      namaKetua: b.namaKetua.trim(),
      niaKetua: b.niaKetua.trim(),
      isiBarcode: b.isiBarcode,
      elemen: Object.fromEntries(
        ELEMEN_KEYS.map((k) => {
          const e = b.elemen[k];
          return [k, { ...e, x: r(e.x), y: r(e.y), w: r(e.w), h: r(e.h), ukuran: r(e.ukuran) }];
        }),
      ),
    })),
  });
}

/** Tahun angkatan dari isian bebas, mis. "2021", "Angkatan 2021", "2021/2022" → 2021. */
export function tahunAngkatan(angkatan: string): number | null {
  const m = angkatan.match(/(19|20)\d{2}/);
  return m ? parseInt(m[0], 10) : null;
}

/** Blanko yang berlaku untuk angkatan tertentu (rentang paling spesifik / terbaru menang). */
export function pilihBlanko(daftar: BlankoKartu[], angkatan: string): BlankoKartu | null {
  const tahun = tahunAngkatan(angkatan);
  if (tahun === null) return null;
  const cocok = daftar.filter(
    (b) => b.gambar && (b.mulai === null || tahun >= b.mulai) && (b.sampai === null || tahun <= b.sampai),
  );
  if (!cocok.length) return null;
  return cocok.sort((a, b) => (b.mulai ?? -Infinity) - (a.mulai ?? -Infinity))[0];
}

export function labelRentang(b: Pick<BlankoKartu, "mulai" | "sampai">): string {
  if (b.mulai === null && b.sampai === null) return "Semua angkatan";
  if (b.mulai === null) return `s.d. ${b.sampai}`;
  if (b.sampai === null) return `${b.mulai} – sekarang`;
  return b.mulai === b.sampai ? `${b.mulai}` : `${b.mulai} – ${b.sampai}`;
}
