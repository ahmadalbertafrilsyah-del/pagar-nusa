"use client";

/* eslint-disable @next/next/no-img-element -- foto sampul dari Firestore */
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconArrowRight, IconCalendar, IconForm, IconMegaphone, IconPhone, IconPin, IconSearch, IconShield } from "@/components/icons";
import { listKegiatan } from "@/lib/content";
import { isFirebaseConfigured } from "@/lib/firebase";
import { listFormulirPublik, ringkasBiaya } from "@/lib/formulir";
import { useSiteSettings } from "@/lib/hooks";
import type { Formulir, Kegiatan, SiteSettings } from "@/lib/types";
import AlbumCard from "../AlbumCard";
import LeafletMap from "../FooterMap";
import KataMereka from "../KataMereka";
import { BeritaOverlay, BeritaRow } from "../BeritaCard";
import { SectionHead } from "../PageHero";
import Reveal from "../Reveal";
import { waLink } from "../social";
import { useLatestBerita } from "../useLatest";
import logoPNDarma from "@/public/Logo PN Darma.png";

export default function HomeView() {
  const { settings: s } = useSiteSettings();
  const berita = useLatestBerita();
  const [kegiatan, setKegiatan] = useState<Kegiatan[] | null>(isFirebaseConfigured ? null : []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    listKegiatan(8)
      .then(setKegiatan)
      .catch(() => setKegiatan([]));
  }, []);

  const listBerita = berita ?? [];
  const beritaUtama = listBerita[0];
  const beritaLainnya = listBerita.slice(1, 6);

  return (
    <>
    <div className="mx-auto max-w-6xl px-3 pt-3 pb-12 sm:px-4 sm:pt-6 sm:pb-14">
      {/* Hero Utama Organisasi */}
      {!s ? (
        <div className="h-[440px] animate-pulse rounded-2xl bg-paper-2 sm:h-[400px]" />
      ) : (
        <Welcome s={s} />
      )}

      {s?.tampilkanPengumuman && s.pengumuman && (
        <div className="mt-5 flex gap-3 rounded-md border border-gold-500/40 bg-gold-300/20 p-4">
          <IconMegaphone className="mt-0.5 shrink-0 text-gold-600" />
          <div>
            <p className="text-sm font-bold text-ink">Pengumuman</p>
            <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-line text-ink/80">{s.pengumuman}</p>
          </div>
        </div>
      )}

      {/* Konten utama + sidebar */}
      <div className="mt-8 grid gap-10 px-1 sm:mt-10 sm:px-0 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* Bagian Berita Terbaru (selalu tampil untuk berita yang dipublish) */}
          <section aria-label="Berita terbaru">
            <SectionHead title="Berita Terbaru" href="/berita" />
            {!berita ? (
              <div className="space-y-4">
                <div className="h-60 animate-pulse rounded-xl bg-paper-2 sm:h-72" />
                {[0, 1].map((i) => (
                  <div key={i} className="flex gap-4 py-2">
                    <div className="aspect-[4/3] w-28 animate-pulse rounded-lg bg-paper-2 sm:w-44" />
                    <div className="flex-1 space-y-2.5 pt-1">
                      <div className="h-3 w-24 animate-pulse rounded bg-paper-2" />
                      <div className="h-5 w-4/5 animate-pulse rounded bg-paper-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listBerita.length === 0 ? (
              <p className="rounded-md bg-paper p-6 text-center text-sm text-ink/55">
                Belum ada berita yang diterbitkan.
              </p>
            ) : (
              <div>
                {beritaUtama && (
                  <Reveal>
                    <BeritaOverlay b={beritaUtama} big />
                  </Reveal>
                )}
                {beritaLainnya.length > 0 && (
                  <div className="mt-3 divide-y divide-ink/10">
                    {beritaLainnya.map((b, i) => (
                      <Reveal key={b.id} delay={i * 40}>
                        <BeritaRow b={b} />
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="mt-10">
            <SectionHead title="Dokumentasi Kegiatan" href="/dokumentasi" />
            {!kegiatan ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-md bg-paper-2" />)}
              </div>
            ) : kegiatan.length === 0 ? (
              <p className="rounded-md bg-paper p-6 text-center text-sm text-ink/55">Belum ada dokumentasi kegiatan.</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
                {kegiatan.slice(0, 6).map((k, i) => (
                  <Reveal key={k.id} delay={(i % 3) * 60}>
                    <AlbumCard k={k} />
                  </Reveal>
                ))}
              </div>
            )}
          </section>

          {s && <Tentang s={s} />}
        </div>

        <aside className="space-y-6">{s && <Sidebar s={s} />}</aside>
      </div>
    </div>
    <KataMereka />
    </>
  );
}

/* Ditampilkan bila belum ada berita sama sekali */
function Welcome({ s }: { s: SiteSettings }) {
  const heroJudul = (s.judul || "PAGAR NUSA")
    .trim()
    .replace(/^pimpinan\s+rayon\s+/i, "")
    .toUpperCase();

  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-brand-900/40 bg-[#042312] text-white shadow-2xl shadow-brand-950/25">
      {/* Foto latar bila diatur admin */}
      {s.heroGambar && (
        <img
          src={s.heroGambar}
          alt=""
          className="absolute inset-0 -z-20 h-full w-full animate-kenburns object-cover opacity-35"
        />
      )}

      {/* Lapisan gradien zamrud gelap + sorot cahaya emas */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#042211]/95 via-brand-900/92 to-[#06351c]/95" />
      <div className="pointer-events-none absolute -top-28 -left-20 -z-10 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 right-0 -z-10 h-[420px] w-[420px] -translate-y-1/2 translate-x-1/6 rounded-full bg-gold-400/20 blur-3xl" />

      {/* Ornamen kisi geometris Nusantara / Islami halus */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.065]"
      >
        <defs>
          <pattern id="pn-geo" width="56" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M28 4L35 21L52 28L35 35L28 52L21 35L4 28L21 21Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="28" cy="28" r="4" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pn-geo)" />
      </svg>

      {/* Aksen garis emas atas */}
      <div className="h-1 w-full bg-gradient-to-r from-brand-500 via-gold-400 to-brand-600" />

      {/* Konten utama hero */}
      <div className="relative grid items-center gap-6 px-5 pt-6 pb-7 sm:gap-8 sm:px-10 sm:pt-12 sm:pb-10 lg:grid-cols-12 lg:gap-6 lg:px-12 lg:py-14">
        {/* Kolom Teks */}
        <div className="order-2 text-center lg:order-1 lg:text-left lg:col-span-7">
          {/* Lencana atas */}
          <div className="animate-rise inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-gold-400/35 bg-white/[0.07] px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-gold-400 shadow-[0_0_10px_#efc842]" />
            <span className="text-[10px] font-extrabold tracking-[0.16em] text-gold-300 uppercase sm:text-[11px] sm:tracking-[0.18em]">
              {s.namaOrganisasi}
            </span>
            <span className="hidden text-white/30 sm:inline">|</span>
            <span className="hidden font-serif text-xs font-semibold text-white/85 sm:inline">
              لا غالب إلا بالله
            </span>
          </div>

          {/* Judul Utama: PAGAR NUSA */}
          <h1 className="mt-4 animate-rise bg-gradient-to-b from-white via-white to-gold-300/90 bg-clip-text text-4xl leading-[1.03] font-black tracking-tight text-transparent drop-shadow-sm [animation-delay:80ms] min-[380px]:text-5xl sm:text-6xl lg:text-[4.25rem]">
            {heroJudul || "PAGAR NUSA"}
          </h1>

          {/* Garis aksen emas + Subjudul Pondok */}
          <div className="mt-3 flex animate-rise items-center justify-center gap-2.5 [animation-delay:140ms] sm:gap-3 lg:justify-start">
            <span className="h-1 w-5 shrink-0 rounded-full bg-gold-400 sm:w-10" />
            <p className="text-base font-bold tracking-wide text-balance text-gold-300 sm:text-2xl">
              {s.subjudul}
            </p>
          </div>

          {/* Deskripsi */}
          <p className="mx-auto mt-4 max-w-xl animate-rise text-[15px] leading-relaxed text-pretty text-white/80 lg:mx-0 [animation-delay:200ms] sm:text-base">
            {s.deskripsi}
          </p>

          {/* Tombol Aksi */}
          <div className="mt-6 grid animate-rise grid-cols-2 gap-2.5 [animation-delay:260ms] sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3 lg:justify-start">
            <Link
              href="/formulir/anggota"
              className="btn-gold group relative col-span-2 overflow-hidden px-5 py-3 text-[15px] font-bold shadow-lg shadow-gold-500/20 sm:text-sm"
            >
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shine bg-white/45" />
              Daftar Anggota
              <IconArrowRight width={17} height={17} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/profil"
              className="btn border border-white/25 bg-white/10 px-3 py-3 text-white backdrop-blur-sm hover:border-white/45 hover:bg-white/18 sm:px-5"
            >
              <span className="sm:hidden">Profil</span>
              <span className="hidden sm:inline">Profil &amp; Struktural</span>
            </Link>
            <Link
              href="/cek-data"
              className="btn border border-white/15 px-3 py-3 text-white/85 hover:bg-white/8 hover:text-white sm:border-transparent sm:px-3.5"
            >
              <IconSearch width={17} height={17} className="text-gold-300" />
              Cek NIA
            </Link>
          </div>
        </div>

        {/* Kolom Medali Lambang */}
        <div className="relative order-1 mx-auto flex items-center justify-center lg:order-2 lg:col-span-5">
          <div className="relative flex h-40 w-40 items-center justify-center sm:h-60 sm:w-60 lg:h-80 lg:w-80">
            {/* Cincin orbit putus-putus emas berputar halus */}
            <div className="pointer-events-none absolute inset-0 animate-spin-slow rounded-full border border-dashed border-gold-400/35" />
            {/* Cincin kaca dalam */}
            <div className="pointer-events-none absolute inset-3 rounded-full border sm:inset-4 border-white/15 bg-gradient-to-b from-white/[0.09] to-white/[0.02] shadow-inner backdrop-blur-xs" />
            {/* Cahaya emas di belakang logo */}
            <div className="pointer-events-none absolute inset-10 rounded-full bg-gold-400/20 blur-2xl" />

            <Image
              src={logoPNDarma}
              alt="Lambang Pagar Nusa Pondok Pesantren Darul Ma'arif"
              sizes="(max-width: 640px) 128px, 260px"
              preload
              loading="eager"
              className="relative z-10 h-32 w-32 animate-float object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.55)] sm:h-44 sm:w-44 lg:h-64 lg:w-64"
            />
          </div>
        </div>
      </div>

      {/* Bar Pilar Nilai di Bawah Hero */}
      <div className="relative border-t border-white/10 bg-black/25 px-5 py-3.5 backdrop-blur-md sm:px-10 lg:px-12">
        <div className="grid gap-2.5 text-xs text-white/80 sm:grid-cols-3 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <IconShield width={16} height={16} className="shrink-0 text-gold-400" />
            <span>
              <strong className="font-bold text-white">Tangguh Lahir Batin</strong> · Bela diri &amp; prestasi santri
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
            <span>
              <strong className="font-bold text-white">Berakhlakul Karimah</strong> · Adab pesantren &amp; Aswaja
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
            <span>
              <strong className="font-bold text-white">Khidmat Ulama &amp; Bangsa</strong> · Menjaga tradisi &amp; NKRI
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Widget({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-sm transition duration-300 hover:shadow-md">
      <h2 className="bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2.5 text-sm font-bold tracking-wide text-white uppercase">{title}</h2>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Sidebar({ s }: { s: SiteSettings }) {
  const router = useRouter();
  const [nia, setNia] = useState("");
  const jadwal = s.jadwalLatihan
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p[0]);

  return (
    <>
      <Widget title="Cek Data Anggota">
        <p className="text-sm text-ink/65">Masukkan Nomor Induk Anggota (NIA) untuk melihat data dan status keanggotaan.</p>
        <form
          className="mt-3 flex"
          onSubmit={(e) => {
            e.preventDefault();
            if (nia.trim()) router.push(`/cek-data?nia=${encodeURIComponent(nia.trim())}`);
          }}
        >
          <label htmlFor="side-nia" className="sr-only">NIA</label>
          <input
            id="side-nia"
            className="h-11 w-full min-w-0 rounded-l-md border border-r-0 border-ink/20 px-3 text-[15px] outline-none focus:border-brand-600"
            placeholder="Contoh: 3524010001"
            autoCapitalize="characters"
            autoComplete="off"
            value={nia}
            onChange={(e) => setNia(e.target.value)}
          />
          <button className="flex h-11 w-12 shrink-0 items-center justify-center rounded-r-md bg-brand-700 text-white hover:bg-brand-800" aria-label="Cari">
            <IconSearch width={19} height={19} />
          </button>
        </form>
      </Widget>

      <Widget title="Pendataan Anggota">
        <div className="flex gap-3">
          <IconForm className="mt-0.5 shrink-0 text-brand-700" width={22} height={22} />
          <p className="text-sm leading-relaxed text-ink/70">
            {s.formOpen
              ? "Pendataan anggota sedang dibuka. Isi formulir sekali saja, lalu data akan diverifikasi pengurus."
              : "Pendataan anggota sedang ditutup."}
          </p>
        </div>
        {s.formOpen && (
          <Link href="/formulir/anggota" className="btn-primary mt-4 w-full">Isi Formulir Pendataan</Link>
        )}
      </Widget>

      <WidgetPendaftaran />

      {jadwal.length > 0 && (
        <Widget title="Jadwal Latihan">
          <ul className="divide-y divide-ink/10">
            {jadwal.map(([hari, jam, tempat], i) => (
              <li key={i} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                <IconCalendar width={18} height={18} className="mt-0.5 shrink-0 text-brand-700" />
                <div className="text-sm">
                  <p className="font-bold text-ink">{hari}</p>
                  <p className="text-ink/65">
                    {jam}
                    {tempat && ` · ${tempat}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Widget>
      )}

      {(() => {
        const hasMap =
          Number.isFinite(s.lokasiLat) &&
          Number.isFinite(s.lokasiLng) &&
          (s.lokasiLat !== 0 || s.lokasiLng !== 0);
        const alamatTampil = s.alamat || s.lokasiAlamat;
        if (!alamatTampil && !s.kontakWa && !hasMap) return null;
        const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${s.lokasiLat},${s.lokasiLng}`;

        return (
          <Widget title="Sekretariat">
            {hasMap && (
              <LeafletMap
                lat={s.lokasiLat}
                lng={s.lokasiLng}
                label={s.lokasiNama || s.kontakNama || "Sekretariat"}
                className="mb-3.5 h-48 rounded-lg border border-ink/10"
              />
            )}
            <ul className="space-y-2.5 text-sm text-ink/75">
              {s.lokasiNama && (
                <li className="font-bold text-ink">{s.lokasiNama}</li>
              )}
              {alamatTampil && (
                <li className="flex gap-2.5">
                  <IconPin width={18} height={18} className="mt-0.5 shrink-0 text-brand-700" />
                  <span>{alamatTampil}</span>
                </li>
              )}
              {s.kontakWa && (
                <li className="flex gap-2.5">
                  <IconPhone width={18} height={18} className="mt-0.5 shrink-0 text-brand-700" />
                  <span>{s.kontakWa}</span>
                </li>
              )}
            </ul>
            {(hasMap || s.kontakWa) && (
              <div className="mt-4 flex flex-col gap-2">
                {hasMap && (
                  <a
                    href={gmaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary w-full"
                  >
                    Petunjuk Arah <IconArrowRight width={16} height={16} />
                  </a>
                )}
                {s.kontakWa && (
                  <a
                    href={waLink(s.kontakWa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline w-full"
                  >
                    Chat WhatsApp
                  </a>
                )}
              </div>
            )}
          </Widget>
        );
      })()}
    </>
  );
}

function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*)(\d+)(.*)$/);
  const target = m ? parseInt(m[2], 10) : 0;
  const hasNumber = m !== null;
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasNumber) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      if (reduce) return setN(target);
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1200);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, hasNumber]);

  if (!m) return <span>{value}</span>;
  return (
    <span ref={ref}>
      {m[1]}
      {n.toLocaleString("id-ID")}
      {m[3]}
    </span>
  );
}

function Tentang({ s }: { s: SiteSettings }) {
  return (
    <section className="mt-10">
      <SectionHead title="Tentang Kami" href="/profil" cta="Profil lengkap" />
      <p className="line-clamp-5 text-[15px] leading-relaxed whitespace-pre-line text-ink/75">{s.tentang}</p>
      {s.statistik.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {s.statistik.map((st, i) => (
            <li key={i} className="rounded-md bg-paper p-4 text-center">
              <p className="text-3xl font-bold text-brand-700"><CountUp value={st.nilai} /></p>
              <p className="mt-0.5 text-xs font-semibold text-ink/60">{st.label}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Pendaftaran kegiatan yang sedang dibuka (disembunyikan bila tidak ada). */
function WidgetPendaftaran() {
  const [items, setItems] = useState<Formulir[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    listFormulirPublik()
      .then((r) => active && setItems(r.filter((f) => f.buka).slice(0, 3)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!items.length) return null;
  return (
    <Widget title="Pendaftaran Dibuka">
      <ul className="space-y-2">
        {items.map((f) => (
          <li key={f.id}>
            <Link
              href={`/formulir/${f.id}`}
              className="group flex items-start gap-3 rounded-lg border border-ink/10 p-3 transition hover:border-brand-300 hover:bg-brand-50/50"
            >
              <span className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-brand-500" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-bold text-ink group-hover:text-brand-700">{f.judul}</span>
                <span className="mt-0.5 block text-xs text-ink/55">
                  {[f.waktu, ringkasBiaya(f)].filter(Boolean).join(" · ")}
                </span>
              </span>
              <IconArrowRight width={16} height={16} className="mt-0.5 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/formulir" className="mt-3 block text-center text-xs font-semibold text-brand-700 hover:underline">
        Semua formulir &rsaquo;
      </Link>
    </Widget>
  );
}
