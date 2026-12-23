# Website PR. Pagar Nusa PP. Darul Ma'arif

Website resmi organisasi **Pencak Silat Nahdlatul Ulama — Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif**.

**Halaman publik**

| Halaman | Isi |
| --- | --- |
| `/` | Beranda ala portal berita: berita utama, berita terbaru, dokumentasi, tentang kami, sidebar (cek NIA, pendataan, jadwal), **Kata Mereka** |
| `/profil` | Tentang kami, visi, misi, jadwal latihan |
| `/berita` · `/berita/[slug]` | Portal berita dengan filter kategori, gambar inline, lampiran file/dokumen unduhan, & tombol bagikan |
| `/dokumentasi` · `/dokumentasi/[id]` | Album dokumentasi kegiatan dengan lightbox (bisa digeser di HP) |
| `/formulir` | Daftar semua formulir: Pendataan Anggota + formulir pendaftaran tiap kegiatan |
| `/formulir/anggota` | Formulir pendataan anggota dinamis (mendukung unggah Foto & File/PDF ke Cloudinary) |
| `/formulir/{id}` | Formulir kegiatan bertahap per halaman (gaya Google Forms), halaman gabung grup, dan pembayaran |
| `/cek-data` | Pencarian data anggota berdasarkan NIA |
| `/sitemap.xml` · `/robots.txt` | Peta situs otomatis & konfigurasi perayap untuk Google Search Console |

**Dashboard admin** (`/admin`, login Firebase Authentication): Dashboard, Berita (sampul, gambar isi, lampiran dokumen), Dokumentasi, Data Anggota (verifikasi, ubah, hapus, ekspor CSV), Kata Mereka, Formulir (pendataan anggota + formulir per kegiatan yang disusun dari kosong: banyak halaman, pilihan ganda, kotak centang, skala linier, unggah foto/file, halaman gabung grup WhatsApp, biaya gratis/seikhlasnya/satu harga/anggota & umum, transfer/QRIS dengan bukti bayar, data pendaftar & ekspor CSV), Pengaturan Situs (termasuk peta lokasi latihan, SEO Google Search Console, & pembersih data uji).

---

## 1. Menyiapkan Firebase

1. Buka <https://console.firebase.google.com>, lalu buat project baru.
2. **Authentication**: klik *Get started*, aktifkan **Email/Password**, lalu pada tab **Users** klik **Add user** untuk membuat akun pengurus.
3. **Firestore Database**: klik *Create database* (mode production, lokasi `asia-southeast2` Jakarta).
4. **Rules**: salin isi file [`firestore.rules`](firestore.rules) ke tab *Rules*, lalu klik **Publish**.
5. **Indexes**: buat 2 indeks gabungan untuk koleksi `berita` (lihat [`firestore.indexes.json`](firestore.indexes.json)):
   - `published` Ascending, `tanggal` Descending
   - `published` Ascending, `kategori` Ascending, `tanggal` Descending

   Jika memakai Firebase CLI cukup jalankan `firebase deploy --only firestore`.
6. **Menjadikan akun sebagai admin**: salin *User UID* dari tab Authentication. Di Firestore, buat koleksi `admins`, lalu tambahkan dokumen dengan **ID = UID tersebut** (isi field bebas, misalnya `nama: "Admin"`).
7. **Project settings → General → Your apps**: tambahkan *Web app*, lalu salin nilai konfigurasinya ke `.env.local`.

---

## 2. Menyiapkan Cloudinary (Gambar & File/Dokumen)

Seluruh foto (sampul berita, galeri dokumentasi, foto profil Kata Mereka, banner beranda, foto anggota) dan berkas dokumen (lampiran PDF/Word/Excel pada berita maupun berkas pendaftaran anggota) disimpan di **Cloudinary CDN** menggunakan metode **Signed Upload** yang aman.

1. Daftar / masuk ke <https://console.cloudinary.com>.
2. Buka **Settings (ikon roda gigi) → API Keys**.
3. Salin **Cloud Name**, **API Key**, dan **API Secret** ke `.env.local`:

```env
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=nama_cloud_anda
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=secret_cloudinary_anda
CLOUDINARY_FOLDER=pagar-nusa
```

> Opsional: bila tidak ingin memakai API Secret, Anda dapat membuat *Unsigned Upload Preset* di Cloudinary lalu mengisi `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.

---

## 3. Konfigurasi Lokal & Deploy

```bash
cp .env.local.example .env.local   # isi variabel Firebase, Cloudinary, dan URL situs
npm install
npm run dev
```

Buka <http://localhost:3000>. Dashboard admin ada di <http://localhost:3000/admin>.

Saat deploy ke **Vercel**:
1. Import repository ke Vercel.
2. Masukkan seluruh variabel dari `.env.local` ke menu **Settings → Environment Variables** (termasuk `NEXT_PUBLIC_SITE_URL=https://domain-resmi-anda.id`).
3. Deploy, lalu tambahkan domain publik Anda ke **Firebase Console → Authentication → Settings → Authorized domains**.

---

## 4. Aktivasi & Menghapus Data Uji (Dummy)

1. Angka statistik dan jadwal contoh bawaan di kode sudah dikosongkan sehingga website tidak menampilkan angka/jadwal palsu sebelum diisi pengurus.
2. Jika selama tahap percobaan terdapat berita, album, pendaftar, atau testimoni uji di Firestore, buka **Dashboard Admin → Pengaturan Situs → Bersihkan Data Uji / Dummy**, centang koleksi yang ingin dikosongkan, ketik `HAPUS`, lalu klik **Hapus Data Uji Terpilih**.

---

## 5. Menghubungkan ke SEO Google (Google Search Console)

Website sudah dilengkapi metadata Open Graph, Twitter Card, Canonical URL, Schema.org JSON-LD (`SportsOrganization`, `WebSite`, `NewsArticle`, `ImageGallery`, `BreadcrumbList`), `/robots.txt`, dan `/sitemap.xml` dinamis.

1. Pastikan URL domain utama sudah diisi pada `NEXT_PUBLIC_SITE_URL` atau melalui **Admin → Pengaturan Situs → SEO & Google Search Console → URL Utama Website**.
2. Buka <https://search.google.com/search-console>, tambahkan properti tipe **URL Prefix** sesuai alamat website (mis. `https://pagarnusadarma.or.id`).
3. Pilih metode verifikasi **Tag HTML**, salin kode atau tag `<meta name="google-site-verification" ...>` ke kolom **Kode Verifikasi Google Search Console** di Pengaturan Situs (atau variabel `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`), simpan pengaturan, lalu klik **Verifikasi** di Google Search Console.
4. Di Google Search Console, buka menu **Sitemaps** lalu kirimkan `sitemap.xml`.

---

### Struktur Koleksi Firestore

| Koleksi | Isi |
| --- | --- |
| `config/site` | Pengaturan situs (beranda, profil, kontak, peta, status formulir, SEO Google) |
| `config/form` | Susunan kolom formulir pendataan (termasuk kolom foto & file) |
| `berita/{slug}` | Berita beserta URL sampul & daftar lampiran file Cloudinary |
| `kegiatan/{id}` + `kegiatan/{id}/foto/{id}` | Album dokumentasi & daftar URL foto Cloudinary |
| `santri/{NIA}` | Data lengkap anggota (privat, hanya admin) |
| `publik/{NIA}` | Ringkasan untuk pencarian NIA |
| `testimoni/{id}` | Kata Mereka (`status`: `menunggu` / `tampil`) |
| `formulir/{id}` | Formulir kegiatan (`tampil`, `buka`, `bagian[]`, `grup`, `biaya`, `metode`, `bank`, `qrisGambar`) |
| `formulir/{id}/respon/{id}` | Jawaban pendaftar (publik hanya bisa mengirim; `statusBayar` dikonfirmasi admin) |
| `admins/{UID}` | Daftar UID akun admin |
