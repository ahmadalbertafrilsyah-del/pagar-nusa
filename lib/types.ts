export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "tel"
  | "email"
  | "date"
  | "select"
  | "radio"
  | "checkbox"
  | "scale"
  | "image"
  | "file"
  | "heading";

export type FormField = {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
  /** Ditampilkan pada hasil pencarian NIA di halaman publik */
  showInSearch?: boolean;
  /** Field inti (NIA & Nama) tidak dapat dihapus */
  locked?: boolean;
  /** Pilihan ganda / kotak centang: tambahkan opsi "Lainnya" berisi teks bebas */
  allowOther?: boolean;
  /** Skala linier: nilai maksimum (5 atau 10) beserta label ujung kiri/kanan */
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
};

export type Statistik = { label: string; nilai: string };

export type SiteSettings = {
  namaOrganisasi: string;
  judul: string;
  subjudul: string;
  deskripsi: string;
  /** Foto latar hero (URL gambar Cloudinary) */
  heroGambar: string;
  tentangJudul: string;
  tentang: string;
  visi: string;
  /** Satu misi per baris */
  misi: string;
  /** Satu jadwal per baris, format "Hari | Jam | Tempat" */
  jadwalLatihan: string;
  statistik: Statistik[];
  kategoriBerita: string[];
  /** Lokasi latihan (ditampilkan di footer dengan peta) */
  lokasiNama: string;
  lokasiAlamat: string;
  lokasiLat: number;
  lokasiLng: number;
  instagram: string;
  youtube: string;
  tiktok: string;
  facebook: string;
  tampilkanPengumuman: boolean;
  pengumuman: string;
  formOpen: boolean;
  pesanFormTutup: string;
  pesanSukses: string;
  kontakNama: string;
  kontakWa: string;
  alamat: string;
  footer: string;
  /** Pengaturan SEO & Google Search Console */
  siteUrl: string;
  googleSiteVerification: string;
  seoKeywords: string;
};

export const STATUS_LIST = [
  "Menunggu Verifikasi",
  "Terverifikasi",
  "Nonaktif",
] as const;

export type StatusSantri = (typeof STATUS_LIST)[number];

export type FieldValues = Record<string, string>;

export type Santri = {
  /** ID dokumen Firestore (sama dengan NIA, atau "a-…" bila tanpa NIA) */
  id: string;
  /** Boleh kosong bila NIA tidak diwajibkan */
  nia: string;
  nama: string;
  data: FieldValues;
  status: StatusSantri;
  /** Waktu pertama kali berstatus Terverifikasi (tanggal penerbitan kartu) */
  diverifikasi: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type PublicSantri = {
  nia: string;
  nama: string;
  status: StatusSantri;
  data: FieldValues;
  diverifikasi: Date | null;
  updatedAt: Date | null;
};

export type LampiranBerita = {
  nama: string;
  url: string;
  ukuran?: number;
  tipe?: string;
};

export type Berita = {
  id: string;
  judul: string;
  ringkasan: string;
  isi: string;
  kategori: string;
  cover: string;
  lampiran: LampiranBerita[];
  penulis: string;
  published: boolean;
  tanggal: Date | null;
  updatedAt: Date | null;
};

export type Kegiatan = {
  id: string;
  judul: string;
  /** YYYY-MM-DD */
  tanggal: string;
  lokasi: string;
  deskripsi: string;
  cover: string;
  jumlahFoto: number;
};

export type Foto = {
  id: string;
  src: string;
  caption: string;
  order: number;
};

export type StatusTestimoni = "menunggu" | "tampil";

export type Testimoni = {
  id: string;
  nama: string;
  /** Sebagai apa di Pagar Nusa, mis. "Pelatih", "Alumni 2019" */
  peran: string;
  kata: string;
  /** Foto profil kecil (URL Cloudinary) */
  foto: string;
  status: StatusTestimoni;
  createdAt: Date | null;
};

export type GayaBagianPengurus = "utama" | "grid";

export type AnggotaPengurus = {
  id: string;
  nama: string;
  jabatan: string;
  /** Foto pengurus (URL Cloudinary, opsional) */
  foto: string;
};

export type BagianPengurus = {
  id: string;
  namaBagian: string;
  deskripsi?: string;
  gaya: GayaBagianPengurus;
  anggota: AnggotaPengurus[];
};

export type StrukturPengurus = {
  periode: string;
  bagian: BagianPengurus[];
};

/* ------------------------------------------- Formulir per kegiatan --- */

/** Satu halaman (bagian) formulir, seperti "section" di Google Forms. */
export type BagianFormulir = {
  id: string;
  judul: string;
  deskripsi: string;
  /** Tautan grup WhatsApp/Telegram yang ditampilkan di halaman ini (opsional) */
  linkGrup: string;
  fields: FormField[];
};

export type TipeHarga = "gratis" | "ikhlas" | "tetap";
export type TipeBiaya = TipeHarga | "berjenjang";

export type KategoriPeserta = {
  label: string;
  tipe: TipeHarga;
  harga: number;
};

export type MetodeBayar = "tunai" | "transfer" | "qris";

export type Formulir = {
  id: string;
  judul: string;
  deskripsi: string;
  cover: string;
  /** Teks bebas, mis. "Ahad, 12 Januari 2027 · 07.00 WIB" */
  waktu: string;
  lokasi: string;
  /** Tampil di halaman publik */
  tampil: boolean;
  /** Menerima kiriman baru */
  buka: boolean;
  bagian: BagianFormulir[];
  grup: {
    aktif: boolean;
    judul: string;
    url: string;
    deskripsi: string;
    wajibKonfirmasi: boolean;
  };
  biaya: {
    tipe: TipeBiaya;
    harga: number;
    internal: KategoriPeserta;
    eksternal: KategoriPeserta;
  };
  metode: Record<MetodeBayar, boolean>;
  bank: { nama: string; rekening: string; atasNama: string };
  qrisGambar: string;
  pesanSukses: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type StatusBayar = "Gratis" | "Menunggu Konfirmasi" | "Lunas";

export type ResponFormulir = {
  id: string;
  data: FieldValues;
  kategori: "" | "internal" | "eksternal";
  nominal: number;
  metode: "" | MetodeBayar;
  bukti: string;
  statusBayar: StatusBayar;
  createdAt: Date | null;
};
