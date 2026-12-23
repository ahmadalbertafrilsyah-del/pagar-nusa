"use client";

import { useEffect, useState } from "react";
import ImageInput from "@/components/admin/ImageInput";
import PageHeader from "@/components/admin/PageHeader";
import Toggle from "@/components/admin/Toggle";
import LeafletMap from "@/components/site/FooterMap";
import { clearLatestBeritaCache } from "@/components/site/useLatest";
import { IconGlobe, IconPlus, IconTrash, Spinner } from "@/components/icons";
import { adminPurgeTestData, type PurgeOptions } from "@/lib/admin-reset";
import { firebaseErrorMessage, getSiteSettings, saveSiteSettings } from "@/lib/data";
import { clearConfigCache } from "@/lib/hooks";
import type { SiteSettings } from "@/lib/types";

type TextKey = { [K in keyof SiteSettings]: SiteSettings[K] extends string ? K : never }[keyof SiteSettings];

const SECTIONS = [
  { id: "formulir", label: "Formulir" },
  { id: "hero", label: "Tampilan Utama" },
  { id: "profil", label: "Profil" },
  { id: "angka", label: "Angka & Jadwal" },
  { id: "berita", label: "Berita" },
  { id: "lokasi", label: "Lokasi Latihan" },
  { id: "kontak", label: "Kontak" },
  { id: "seo", label: "SEO & Google" },
  { id: "aktivasi", label: "Bersihkan Data Uji" },
];

function extractGoogleVerificationCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/content=["']([^"']+)["']/i);
  return (match ? match[1] : trimmed).trim();
}

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-20 p-5 sm:p-6">
      <h2 className="text-2xl font-bold text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-ink/55">{description}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function PengaturanPage() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [purgeOpts, setPurgeOpts] = useState<PurgeOptions>({
    berita: true,
    dokumentasi: true,
    santri: true,
    testimoni: true,
    resetStatistikJadwal: true,
  });
  const [confirmWord, setConfirmWord] = useState("");
  const [purging, setPurging] = useState(false);
  const [purgeMsg, setPurgeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getSiteSettings()
      .then(setS)
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  if (!s) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/50">
        {msg ? <span className="text-red-700">{msg.text}</span> : <><Spinner /> Memuat pengaturan…</>}
      </div>
    );
  }

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => {
    setS({ ...s, [k]: v });
    setDirty(true);
    setMsg(null);
  };

  const text = (k: TextKey, label: string, opts: { area?: boolean; wide?: boolean; placeholder?: string; rows?: number; help?: string } = {}) => (
    <div className={opts.wide || opts.area ? "sm:col-span-2" : ""}>
      <label htmlFor={`s_${k}`} className="label">{label}</label>
      {opts.area ? (
        <textarea id={`s_${k}`} className="input" rows={opts.rows ?? 4} placeholder={opts.placeholder} value={s[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
      ) : (
        <input id={`s_${k}`} className="input" placeholder={opts.placeholder} value={s[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
      )}
      {opts.help && <p className="mt-1.5 text-xs text-ink/50">{opts.help}</p>}
    </div>
  );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const cleaned: SiteSettings = {
        ...s,
        statistik: s.statistik.filter((x) => x.label.trim() || x.nilai.trim()),
        kategoriBerita: s.kategoriBerita.map((k) => k.trim()).filter(Boolean),
        siteUrl: normalizeSiteUrl(s.siteUrl ?? ""),
        googleSiteVerification: extractGoogleVerificationCode(s.googleSiteVerification ?? ""),
      };
      await saveSiteSettings(cleaned);
      setS(cleaned);
      clearConfigCache();
      setDirty(false);
      setMsg({ ok: true, text: "Pengaturan berhasil disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const runPurge = async () => {
    if (confirmWord.trim().toUpperCase() !== "HAPUS") return;
    const anySelected = Object.values(purgeOpts).some(Boolean);
    if (!anySelected) {
      setPurgeMsg({ ok: false, text: "Pilih minimal satu jenis data uji yang ingin dibersihkan." });
      return;
    }
    setPurging(true);
    setPurgeMsg(null);
    try {
      const deletedCount = await adminPurgeTestData(purgeOpts);
      clearConfigCache();
      clearLatestBeritaCache();
      if (purgeOpts.resetStatistikJadwal) {
        setS((prev) => (prev ? { ...prev, statistik: [], jadwalLatihan: "" } : prev));
      }
      setConfirmWord("");
      setPurgeMsg({
        ok: true,
        text: `Pembersihan selesai (${deletedCount} dokumen data uji dihapus). Website siap diaktifkan!`,
      });
    } catch (e) {
      setPurgeMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setPurging(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Pengaturan Situs"
        description="Atur isi beranda, status formulir, profil organisasi, SEO Google, dan informasi kontak."
        actions={<a href="/" target="_blank" className="btn-outline">Lihat Website</a>}
      />

      <nav className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {SECTIONS.map((x) => (
          <a key={x.id} href={`#${x.id}`} className="shrink-0 rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink/70 hover:border-ink/40">
            {x.label}
          </a>
        ))}
      </nav>

      <div className="space-y-4">
        <Section id="formulir" title="Formulir Pendataan" description="Buka atau tutup pengisian formulir untuk publik.">
          <div className="sm:col-span-2">
            <Toggle label={s.formOpen ? "Formulir DIBUKA" : "Formulir DITUTUP"} checked={s.formOpen} onChange={(v) => set("formOpen", v)} />
          </div>
          {text("pesanFormTutup", "Pesan saat formulir ditutup", { area: true, rows: 3 })}
          {text("pesanSukses", "Pesan setelah berhasil mengirim data", { area: true, rows: 3 })}
          <div className="sm:col-span-2">
            <Toggle label="Tampilkan pengumuman di beranda" checked={s.tampilkanPengumuman} onChange={(v) => set("tampilkanPengumuman", v)} />
          </div>
          {text("pengumuman", "Isi pengumuman", { area: true, rows: 3, placeholder: "Contoh: Pendataan ditutup 30 Januari." })}
        </Section>

        <Section id="hero" title="Tampilan Utama" description="Bagian paling atas beranda.">
          {text("namaOrganisasi", "Label kecil di atas judul")}
          {text("judul", "Judul besar", { help: "Tampil di banner beranda selama belum ada berita." })}
          {text("subjudul", "Sub judul", { wide: true })}
          {text("deskripsi", "Deskripsi singkat", { area: true, rows: 3, help: "Juga dipakai sebagai deskripsi utama website di hasil pencarian Google." })}
          <div className="sm:col-span-2">
            <span className="label">Foto latar (opsional)</span>
            <div className="max-w-md">
              <ImageInput value={s.heroGambar} onChange={(v) => set("heroGambar", v)} scope="pengaturan" maxDim={1600} quality={0.82} aspect="aspect-[16/9]" />
            </div>
            <p className="mt-1.5 text-xs text-ink/50">Dipakai sebagai latar banner beranda, foto halaman Profil, dan gambar pratinjau (Open Graph) saat tautan dibagikan.</p>
          </div>
        </Section>

        <Section id="profil" title="Profil Organisasi">
          {text("tentangJudul", "Judul bagian profil", { wide: true })}
          {text("tentang", "Tentang kami", { area: true, rows: 5 })}
          {text("visi", "Visi", { area: true, rows: 2 })}
          {text("misi", "Misi", { area: true, rows: 5, help: "Satu misi per baris." })}
        </Section>

        <Section id="angka" title="Angka & Jadwal Latihan">
          <div className="sm:col-span-2">
            <span className="label">Statistik di beranda</span>
            {s.statistik.length === 0 ? (
              <p className="rounded-md bg-paper px-3.5 py-2.5 text-xs text-ink/60">
                Belum ada angka statistik (bagian angka disembunyikan di website publik sampai Anda mengisinya).
              </p>
            ) : (
              <ul className="space-y-2">
                {s.statistik.map((st, i) => (
                  <li key={i} className="flex gap-2">
                    <input
                      className="input w-28 shrink-0 font-semibold"
                      placeholder="Angka"
                      value={st.nilai}
                      onChange={(e) => set("statistik", s.statistik.map((x, j) => (j === i ? { ...x, nilai: e.target.value } : x)))}
                    />
                    <input
                      className="input"
                      placeholder="Label (mis. Anggota aktif)"
                      value={st.label}
                      onChange={(e) => set("statistik", s.statistik.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    />
                    <button className="btn-ghost shrink-0 px-3 text-red-700" aria-label="Hapus" onClick={() => set("statistik", s.statistik.filter((_, j) => j !== i))}>
                      <IconTrash width={18} height={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {s.statistik.length < 4 && (
              <button className="btn-outline mt-2 min-h-9 py-1.5" onClick={() => set("statistik", [...s.statistik, { label: "", nilai: "" }])}>
                <IconPlus width={16} height={16} /> Tambah angka
              </button>
            )}
            <p className="mt-1.5 text-xs text-ink/50">Maksimal 4. Angka akan dianimasikan menghitung naik.</p>
          </div>
          {text("jadwalLatihan", "Jadwal latihan", {
            area: true,
            rows: 4,
            help: "Satu jadwal per baris dengan format: Hari | Jam | Tempat (kosongkan bila belum ingin ditampilkan).",
            placeholder: "Hari | Jam | Tempat",
          })}
        </Section>

        <Section id="berita" title="Kategori Berita">
          <div className="sm:col-span-2">
            <label htmlFor="s_kat" className="label">Daftar kategori</label>
            <textarea
              id="s_kat"
              className="input"
              rows={4}
              value={s.kategoriBerita.join("\n")}
              onChange={(e) => set("kategoriBerita", e.target.value.split("\n"))}
            />
            <p className="mt-1.5 text-xs text-ink/50">Satu kategori per baris. Ditampilkan sebagai filter di halaman Berita.</p>
          </div>
        </Section>

        <Section id="lokasi" title="Lokasi & Peta Sekretariat" description="Ditampilkan beserta peta interaktif pada kotak Sekretariat di sidebar Beranda.">
          {text("lokasiNama", "Nama tempat latihan", { wide: true })}
          {text("lokasiAlamat", "Alamat lengkap", { area: true, rows: 2 })}
          <div className="sm:col-span-2">
            <span className="label">Titik lokasi di peta</span>
            <LeafletMap
              lat={s.lokasiLat}
              lng={s.lokasiLng}
              label={s.lokasiNama}
              onPick={(lat, lng) => {
                setS((prev) => (prev ? { ...prev, lokasiLat: +lat.toFixed(6), lokasiLng: +lng.toFixed(6) } : prev));
                setDirty(true);
                setMsg(null);
              }}
              className="h-72 rounded-md border border-ink/15"
            />
            <p className="mt-1.5 text-xs text-ink/50">Klik peta atau geser penanda ke lokasi latihan yang tepat. Gulir untuk memperbesar.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s_lat" className="label">Latitude</label>
                <input id="s_lat" type="number" step="any" className="input" value={s.lokasiLat} onChange={(e) => set("lokasiLat", parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label htmlFor="s_lng" className="label">Longitude</label>
                <input id="s_lng" type="number" step="any" className="input" value={s.lokasiLng} onChange={(e) => set("lokasiLng", parseFloat(e.target.value) || 0)} />
              </div>
            </div>
          </div>
        </Section>

        <Section id="kontak" title="Kontak, Media Sosial & Footer">
          {text("kontakNama", "Nama kontak / sekretariat")}
          {text("kontakWa", "No. WhatsApp", { placeholder: "08xxxxxxxxxx" })}
          {text("alamat", "Alamat", { wide: true })}
          {text("instagram", "Instagram", { placeholder: "@username atau tautan" })}
          {text("tiktok", "TikTok", { placeholder: "@username atau tautan" })}
          {text("youtube", "YouTube", { placeholder: "@channel atau tautan" })}
          {text("facebook", "Facebook", { placeholder: "nama halaman atau tautan" })}
          {text("footer", "Teks footer", { area: true, rows: 2 })}
        </Section>

        <Section
          id="seo"
          title="SEO & Google Search Console"
          description="Hubungkan website ke mesin pencari Google agar mudah ditemukan melalui kata kunci organisasi dan berita terbaru."
        >
          {text("siteUrl", "URL Utama Website (Domain Publik)", {
            placeholder: "https://pagarnusadarma.or.id",
            help: "Gunakan alamat domain resmi tanpa garis miring di akhir. Dipakai pada Sitemap XML, Canonical URL, dan Schema Google.",
          })}
          {text("googleSiteVerification", "Kode Verifikasi Google Search Console", {
            placeholder: "Tempel kode verifikasi atau tag <meta name=\"google-site-verification\" ...>",
            help: "Jika Anda menempel seluruh tag <meta>, kodenya akan diambil otomatis saat disimpan.",
          })}
          {text("seoKeywords", "Kata Kunci Pencarian (Keywords)", {
            area: true,
            rows: 2,
            help: "Pisahkan dengan tanda koma (,).",
          })}

          <div className="rounded-lg border border-brand-200 bg-brand-50/60 p-4 text-sm text-ink/80 sm:col-span-2">
            <p className="flex items-center gap-2 font-bold text-brand-900">
              <IconGlobe width={18} height={18} className="text-brand-700" />
              Langkah Menghubungkan ke Google Search Console
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-ink/75">
              <li>
                Buka{" "}
                <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
                  Google Search Console
                </a>{" "}
                lalu tambahkan properti menggunakan metode <b>Awalan URL (URL Prefix)</b> sesuai domain website Anda.
              </li>
              <li>
                Pilih metode verifikasi <b>Tag HTML</b>, salin kodenya ke kolom <b>Kode Verifikasi Google Search Console</b> di atas, klik <b>Simpan Pengaturan</b>, lalu klik <b>Verifikasi</b> di Google.
              </li>
              <li>
                Setelah terverifikasi, buka menu <b>Sitemaps (Peta Situs)</b> di Google Search Console dan kirimkan alamat <code>sitemap.xml</code>.
              </li>
            </ol>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="btn-outline min-h-8 px-3 py-1 text-xs">
                Cek /sitemap.xml
              </a>
              <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="btn-outline min-h-8 px-3 py-1 text-xs">
                Cek /robots.txt
              </a>
            </div>
          </div>
        </Section>

        <section id="aktivasi" className="card scroll-mt-20 border-red-200 p-5 sm:p-6">
          <h2 className="text-2xl font-bold text-red-800">Bersihkan Data Uji / Dummy</h2>
          <p className="mt-0.5 text-sm text-ink/65">
            Gunakan fitur ini sebelum website resmi diaktifkan untuk menghapus seluruh data percobaan di Firestore (beserta berkas uji di Cloudinary). Akun admin, pengaturan profil, dan susunan formulir Anda <b>tidak</b> akan terhapus.
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {(
              [
                ["berita", "Semua Berita & Draf Uji"],
                ["dokumentasi", "Semua Album & Foto Dokumentasi Uji"],
                ["santri", "Semua Data Anggota & Pencarian NIA Uji"],
                ["testimoni", "Semua Kesan \"Kata Mereka\" Uji"],
                ["resetStatistikJadwal", "Kosongkan Angka Statistik & Jadwal Contoh"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-md border border-ink/10 bg-paper px-3.5 py-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-red-700"
                  checked={purgeOpts[key]}
                  onChange={(e) => setPurgeOpts((prev) => ({ ...prev, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="confirm_purge" className="label">
                Ketik <code className="rounded bg-red-50 px-1.5 py-0.5 font-bold text-red-700">HAPUS</code> untuk konfirmasi
              </label>
              <input
                id="confirm_purge"
                className="input"
                placeholder="HAPUS"
                value={confirmWord}
                onChange={(e) => setConfirmWord(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={runPurge}
              disabled={purging || confirmWord.trim().toUpperCase() !== "HAPUS"}
              className="btn-danger py-2.5"
            >
              {purging ? <Spinner /> : <IconTrash width={18} height={18} />}
              Hapus Data Uji Terpilih
            </button>
          </div>

          {purgeMsg && (
            <p className={`mt-3 rounded-md px-4 py-2.5 text-sm font-medium ${purgeMsg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>
              {purgeMsg.text}
            </p>
          )}
        </section>
      </div>

      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm font-medium ${msg ? (msg.ok ? "text-brand-700" : "text-red-700") : dirty ? "text-gold-600" : "text-ink/50"}`}>
            {msg?.text ?? (dirty ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan.")}
          </p>
          <button className="btn-primary" onClick={save} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Pengaturan
          </button>
        </div>
      </div>
    </>
  );
}
