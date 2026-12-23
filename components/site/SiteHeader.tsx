"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";
import Logos from "@/components/Logos";
import logoPNDarma from "@/public/Logo PN Darma.png";
import { IconMenu, IconSearch, IconX } from "@/components/icons";
import { formatTanggal } from "@/lib/content";
import { useSiteSettings } from "@/lib/hooks";
import { isActivePath, SITE_NAV } from "./nav";
import { socialLinks } from "./social";
import { useLatestBerita } from "./useLatest";

export function SiteHeader() {
  return <HeaderView pathname={usePathname()} />;
}

/** Versi tanpa status aktif, dipakai sebagai fallback Suspense saat prerender. */
export function SiteHeaderFallback() {
  return <HeaderView pathname="" />;
}

function NiaSearch({ onDone, className = "" }: { onDone?: () => void; className?: string }) {
  const router = useRouter();
  const [nia, setNia] = useState("");
  return (
    <form
      role="search"
      className={`flex ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!nia.trim()) return;
        router.push(`/cek-data?nia=${encodeURIComponent(nia.trim())}`);
        setNia("");
        onDone?.();
      }}
    >
      <label htmlFor={`nia-${onDone ? "m" : "d"}`} className="sr-only">Cari data dengan NIA</label>
      <input
        id={`nia-${onDone ? "m" : "d"}`}
        value={nia}
        onChange={(e) => setNia(e.target.value)}
        placeholder="Cari data anggota dengan NIA…"
        autoCapitalize="characters"
        autoComplete="off"
        enterKeyHint="search"
        className="h-11 w-full min-w-0 rounded-l-md border border-r-0 border-ink/20 bg-paper px-3.5 text-[15px] outline-none placeholder:text-ink/45 focus:border-brand-600 focus:bg-white"
      />
      <button type="submit" aria-label="Cari" className="flex h-11 w-12 shrink-0 items-center justify-center rounded-r-md bg-brand-700 text-white hover:bg-brand-800">
        <IconSearch width={19} height={19} />
      </button>
    </form>
  );
}

function Terkini() {
  const items = useLatestBerita();
  const [i, setI] = useState(0);
  const list = items ?? [];

  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 5000);
    return () => clearInterval(t);
  }, [list.length]);

  if (!list.length) return null;
  const b = list[i % list.length];
  return (
    <div className="border-b border-ink/10 bg-paper">
      <div className="mx-auto flex h-10 max-w-6xl items-center gap-3 px-4 text-sm">
        <span className="shrink-0 rounded-sm bg-red-700 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">Terkini</span>
        <Link key={b.id} href={`/berita/${b.id}`} className="min-w-0 flex-1 animate-rise truncate font-semibold text-ink/85 hover:text-brand-700">
          {b.judul}
        </Link>
        <span className="hidden shrink-0 text-xs text-ink/50 sm:block">{formatTanggal(b.tanggal, { short: true })}</span>
      </div>
    </div>
  );
}

function HeaderView({ pathname }: { pathname: string }) {
  const { settings } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 100);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const socials = settings ? socialLinks(settings) : [];

  return (
    <>
      {/* Kop */}
      <div className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur-md transition-shadow duration-300 lg:static lg:border-b-0 lg:bg-white ${scrolled ? "border-transparent shadow-md shadow-ink/5" : "border-ink/10"}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 lg:h-[92px] lg:gap-4">
          <Link href="/" className="group flex min-w-0 items-center gap-3" aria-label="Beranda PR. Pagar Nusa PP. Darul Ma'arif">
            <Logos size={28} className="shrink-0 gap-0.5 transition-transform duration-500 group-hover:scale-[1.03] lg:hidden" preload />
            <Logos size={46} className="hidden gap-1.5 transition-transform duration-500 group-hover:scale-[1.03] lg:flex" preload />
            <span className="min-w-0 border-l border-ink/15 pl-3 leading-tight">
              <span className="hidden text-[10px] leading-[1.2] font-bold tracking-[0.03em] text-gold-600 uppercase lg:block lg:text-[11px] lg:tracking-[0.12em]">
                Pencak Silat Nahdlatul Ulama
              </span>
              <span className="block truncate text-base font-bold text-brand-800 sm:text-[15px] lg:hidden">PR. Pagar Nusa</span>
              <span className="block truncate text-xs text-ink/60 lg:hidden">PP. Darul Ma&apos;arif</span>
              <span className="hidden text-lg font-bold text-brand-800 lg:block">Pimpinan Rayon Pagar Nusa</span>
              <span className="hidden text-[13px] text-ink/65 lg:block">Pondok Pesantren Darul Ma&apos;arif</span>
            </span>
          </Link>

          <NiaSearch className="ml-auto hidden w-full max-w-sm md:flex" />

          <Link href="/formulir/anggota" className="btn-primary hidden shrink-0 lg:inline-flex">
            Daftar Anggota
          </Link>

          <button
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
            aria-expanded={open}
            aria-controls="menu-laci"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink hover:bg-paper md:ml-0 lg:hidden"
          >
            <IconMenu width={24} height={24} />
          </button>
        </div>
      </div>

      {/* Bar menu (desktop) — menempel saat di-scroll */}
      <nav
        aria-label="Navigasi utama"
        className={`sticky top-0 z-40 hidden bg-gradient-to-r from-brand-800 via-brand-700 to-brand-700 transition-shadow duration-300 lg:block ${scrolled ? "shadow-lg shadow-brand-950/20" : ""}`}
      >
        <div className="mx-auto flex max-w-6xl items-center px-4">
          <Link
            href="/"
            aria-hidden={!scrolled}
            tabIndex={scrolled ? 0 : -1}
            className={`flex items-center overflow-hidden transition-all duration-500 ease-out-expo ${scrolled ? "mr-5 w-9 opacity-100" : "mr-0 w-0 opacity-0"}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white p-0.5">
              <Image src={logoPNDarma} alt="Beranda" sizes="36px" className="h-full w-full object-contain" />
            </span>
          </Link>
          <div className={`flex ${scrolled ? "" : "-ml-4"}`}>
          {SITE_NAV.map((n) => {
            const active = isActivePath(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`relative px-4 py-3.5 text-sm font-bold tracking-wide uppercase transition-colors ${
                  active ? "text-white" : "text-white/75 hover:text-white"
                }`}
              >
                {n.label}
                <span
                  className={`absolute right-4 bottom-0 left-4 h-[3px] bg-gold-400 transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
          </div>
          {socials.length > 0 && (
            <div className="ml-auto flex items-center gap-1">
              {socials.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} className="flex h-9 w-9 items-center justify-center rounded text-white/75 hover:bg-white/10 hover:text-white">
                  <l.icon width={17} height={17} />
                </a>
              ))}
            </div>
          )}
        </div>
      </nav>

      <Terkini />

      {/* Laci menu (HP & tablet) */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "visible" : "invisible"}`} aria-hidden={!open}>
        <div
          className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <aside
          id="menu-laci"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={`absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-out-expo ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-ink/10 px-4">
            <span className="text-sm font-bold text-ink uppercase">Menu</span>
            <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-paper" tabIndex={open ? 0 : -1}>
              <IconX />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <NiaSearch onDone={() => setOpen(false)} className="md:hidden" />
            <ul className="mt-3 md:mt-0">
              {SITE_NAV.map((n) => {
                const active = isActivePath(pathname, n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      tabIndex={open ? 0 : -1}
                      className={`flex items-center gap-3 border-b border-ink/5 px-2 py-3.5 text-[15px] font-semibold ${
                        active ? "text-brand-700" : "text-ink/85"
                      }`}
                    >
                      <n.icon width={20} height={20} className={active ? "text-brand-700" : "text-ink/40"} />
                      {n.label}
                      {active && <span className="ml-auto h-2 w-2 rounded-full bg-brand-700" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link href="/formulir/anggota" tabIndex={open ? 0 : -1} className="btn-primary mt-5 w-full py-3">
              Daftar Anggota
            </Link>
          </div>
          {socials.length > 0 && (
            <div className="pb-safe flex gap-2 border-t border-ink/10 p-4">
              {socials.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} tabIndex={open ? 0 : -1} className="flex h-10 w-10 items-center justify-center rounded-md border border-ink/15 text-ink/70">
                  <l.icon width={18} height={18} />
                </a>
              ))}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
