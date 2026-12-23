"use client";

import Image from "next/image";
import Link from "next/link";
import Logos from "@/components/Logos";
import { IconArrowRight, IconPin, IconRight, IconSearch, IconUserPlus, IconWhatsapp } from "@/components/icons";
import { useSiteSettings } from "@/lib/hooks";
import logoPNDarma from "@/public/Logo PN Darma.png";
import { SITE_NAV } from "./nav";
import { socialLinks, waLink } from "./social";

const NAMA = "PR. Pagar Nusa PP. Darul Ma'arif";

const sama = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Judul({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2.5 text-xs font-bold tracking-[0.18em] text-gold-300 uppercase">
      <span className="h-px w-6 bg-gradient-to-r from-gold-400 to-transparent" />
      {children}
    </h2>
  );
}

export default function SiteFooter() {
  const { settings: s } = useSiteSettings();
  const socials = s ? socialLinks(s) : [];

  // Teks footer yang hanya mengulang nama diganti deskripsi situs
  const tagline = s ? (s.footer && !sama(s.footer, NAMA) ? s.footer : s.deskripsi) : "";
  const alamat = s?.alamat || s?.lokasiAlamat || "";
  const hasMap =
    !!s && Number.isFinite(s.lokasiLat) && Number.isFinite(s.lokasiLng) && (s.lokasiLat !== 0 || s.lokasiLng !== 0);
  const gmaps = s ? `https://www.google.com/maps/dir/?api=1&destination=${s.lokasiLat},${s.lokasiLng}` : "";

  return (
    <footer className="relative isolate mt-auto overflow-hidden bg-[#04220f] text-white/70">
      {/* Latar: gradien zamrud, sorot cahaya, kisi geometris, & lambang samar */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-900 via-[#063a1c] to-[#031a0c]" />
      <div className="pointer-events-none absolute -top-32 -left-24 -z-10 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute right-0 bottom-0 -z-10 h-72 w-72 translate-x-1/4 rounded-full bg-gold-400/10 blur-3xl" />
      <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.045]">
        <defs>
          <pattern id="pn-footer-geo" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M28 4L35 21L52 28L35 35L28 52L21 35L4 28L21 21Z" fill="none" stroke="#fff" strokeWidth="1" />
            <circle cx="28" cy="28" r="4" fill="none" stroke="#fff" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pn-footer-geo)" />
      </svg>
      <Image
        src={logoPNDarma}
        alt=""
        sizes="420px"
        className="pointer-events-none absolute -right-24 -bottom-24 -z-10 hidden h-[420px] w-[420px] object-contain opacity-[0.05] grayscale md:block"
      />

      <div className="h-1 bg-gradient-to-r from-brand-500 via-gold-400 to-brand-600" />

      {/* Ajakan bergabung */}
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:pt-12">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] p-5 shadow-2xl shadow-black/20 backdrop-blur-sm sm:p-7">
          <span className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gold-400/15 blur-2xl" />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-extrabold tracking-[0.2em] text-gold-300 uppercase">Bergabung bersama kami</p>
              <p className="mt-1.5 text-xl leading-snug font-bold text-balance text-white sm:text-2xl">
                Jadilah bagian dari keluarga besar Pagar Nusa Darul Ma&apos;arif
              </p>
              <p className="mt-1.5 text-sm text-white/65">
                Daftarkan data keanggotaan Anda, lalu cek status dan tanda pengenal kapan saja melalui NIA.
              </p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:flex">
              <Link href="/formulir/anggota" className="btn-gold col-span-2 px-5 font-bold shadow-lg shadow-gold-500/20 sm:col-span-1">
                <IconUserPlus width={18} height={18} /> Daftar Anggota
              </Link>
              <Link
                href="/cek-data"
                className="btn col-span-2 border border-white/25 bg-white/5 px-5 text-white hover:border-white/45 hover:bg-white/10 sm:col-span-1"
              >
                <IconSearch width={17} height={17} className="text-gold-300" /> Cek NIA
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Kolom utama */}
      <div className="mx-auto grid max-w-6xl gap-x-8 gap-y-10 px-4 py-10 sm:grid-cols-2 sm:py-12 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-5">
          <Link href="/" aria-label="Beranda" className="inline-flex rounded-xl bg-white p-2 shadow-lg shadow-black/20 ring-1 ring-white/20 transition hover:-translate-y-0.5">
            <Logos size={38} className="gap-1.5" />
          </Link>
          <p className="mt-5 text-lg leading-tight font-bold text-white sm:text-xl">{NAMA}</p>
          <p className="mt-0.5 text-xs font-semibold tracking-[0.14em] text-gold-300/90 uppercase">Pencak Silat Nahdlatul Ulama</p>
          {tagline && <p className="mt-3 max-w-md text-sm leading-relaxed text-pretty">{tagline}</p>}
          <p className="mt-4 font-serif text-base text-gold-300/80" lang="ar">
            لا غالب إلا بالله
          </p>
          {socials.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {socials.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:-translate-y-0.5 hover:border-gold-400 hover:bg-gold-400 hover:text-ink"
                >
                  <l.icon width={18} height={18} />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Menu footer" className="lg:col-span-3">
          <Judul>Menu</Judul>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm lg:grid-cols-1">
            {SITE_NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="group flex items-center gap-1.5 py-1.5 transition-colors hover:text-white">
                  <IconRight width={14} height={14} className="shrink-0 text-gold-400/70 transition-transform group-hover:translate-x-0.5 group-hover:text-gold-300" />
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-4">
          <Judul>Sekretariat</Judul>
          <div className="mt-4 space-y-3.5 text-sm">
            {(s?.kontakNama || s?.lokasiNama) && (
              <p className="font-semibold text-white">{s.kontakNama || s.lokasiNama}</p>
            )}
            {alamat && (
              <p className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-gold-400 ring-1 ring-white/10">
                  <IconPin width={16} height={16} />
                </span>
                <span className="pt-1 leading-relaxed">{alamat}</span>
              </p>
            )}
            {s?.kontakWa && (
              <a href={waLink(s.kontakWa)} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 hover:text-white">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-gold-400 ring-1 ring-white/10 transition group-hover:bg-[#1fa855] group-hover:text-white">
                  <IconWhatsapp width={16} height={16} />
                </span>
                {s.kontakWa}
              </a>
            )}
            {hasMap && (
              <a
                href={gmaps}
                target="_blank"
                rel="noopener noreferrer"
                className="btn mt-1 min-h-10 border border-white/20 bg-white/5 px-4 py-2 text-white hover:border-gold-400/60 hover:bg-white/10"
              >
                Petunjuk Arah <IconArrowRight width={16} height={16} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Hak cipta (ruang bawah untuk navigasi HP) */}
      <div className="border-t border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-1.5 px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-center text-xs text-white/50 lg:flex-row lg:justify-between lg:pb-5 lg:text-left">
          <p>&copy; Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma&apos;arif</p>
          <p className="shrink-0 font-semibold tracking-wide text-white/40">Tangguh · Berakhlak · Berkhidmat</p>
        </div>
      </div>
    </footer>
  );
}
