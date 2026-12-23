import type { FormField, SiteSettings } from "./types";

export const DEFAULT_SETTINGS: SiteSettings = {
  namaOrganisasi: "Pencak Silat Nahdlatul Ulama",
  judul: "PAGAR NUSA",
  subjudul: "Pondok Pesantren Darul Ma'arif",
  deskripsi:
    "Wadah pembinaan pencak silat, akhlak, dan semangat kebangsaan bagi santri Pondok Pesantren Darul Ma'arif Payaman.",
  heroGambar: "",
  tentangJudul: "Membina santri yang tangguh lahir dan batin.",
  tentang:
    "PR. Pagar Nusa PP. Darul Ma'arif adalah bagian dari Pencak Silat Nahdlatul Ulama yang tumbuh di lingkungan pesantren. Latihan kami tidak hanya menempa fisik dan teknik bela diri, tetapi juga adab, kedisiplinan, dan kecintaan pada ulama serta tanah air.",
  visi: "Menjadi pusat pembinaan pencak silat santri yang berakhlakul karimah, berprestasi, dan berwawasan kebangsaan.",
  misi: [
    "Menyelenggarakan latihan pencak silat yang tertib dan berjenjang.",
    "Menanamkan nilai Ahlussunnah wal Jama'ah dalam setiap kegiatan.",
    "Mengembangkan prestasi santri di tingkat daerah hingga nasional.",
    "Menjaga persaudaraan antar anggota dan masyarakat.",
  ].join("\n"),
  jadwalLatihan: "",
  statistik: [],
  kategoriBerita: ["Kegiatan", "Prestasi", "Pengumuman", "Artikel"],
  lokasiNama: "Halaman Pondok Pesantren Darul Ma'arif",
  lokasiAlamat: "Payaman, Solokuro, Lamongan, Jawa Timur",
  // Perkiraan awal — sesuaikan titiknya lewat Pengaturan Situs di dashboard
  lokasiLat: -6.9283,
  lokasiLng: 112.3829,
  instagram: "",
  youtube: "",
  tiktok: "",
  facebook: "",
  tampilkanPengumuman: false,
  pengumuman: "",
  formOpen: true,
  pesanFormTutup:
    "Pendataan sedang ditutup. Silakan hubungi pengurus untuk informasi lebih lanjut.",
  pesanSukses:
    "Data Anda sudah tersimpan dan akan diverifikasi pengurus. Simpan NIA Anda untuk mengecek status data.",
  kontakNama: "Pengurus PR. Pagar Nusa PP. Darul Ma'arif",
  kontakWa: "",
  alamat: "Pondok Pesantren Darul Ma'arif, Payaman",
  footer: "Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif",
  siteUrl: "",
  googleSiteVerification: "",
  seoKeywords:
    "Pagar Nusa, PR Pagar Nusa PP Darul Ma'arif, Pagar Nusa Darul Ma'arif, Pencak Silat Nahdlatul Ulama, PP Darul Ma'arif Payaman, Pencak Silat Santri",
};

/**
 * Formulir pendataan anggota dimulai kosong; hanya NIA & Nama yang selalu ada
 * karena dipakai fitur Cek Data. Kolom lain disusun admin sendiri.
 */
export const DEFAULT_FIELDS: FormField[] = [
  {
    id: "nia",
    label: "NIA (Nomor Induk Anggota)",
    type: "text",
    required: true,
    placeholder: "Contoh: 3524010001",
    helpText: "NIA digunakan untuk mencari data Anda. Pastikan benar.",
    showInSearch: true,
    locked: true,
  },
  {
    id: "nama",
    label: "Nama Lengkap",
    type: "text",
    required: true,
    showInSearch: true,
    locked: true,
  },
  {
    id: "foto",
    label: "Pas Foto 3x4",
    type: "image",
    required: false,
    placeholder: "Unggah pas foto 3x4",
    helpText: "Tidak wajib. Boleh dikosongkan bila belum memiliki pas foto.",
    showInSearch: true,
    locked: true,
  },
];
