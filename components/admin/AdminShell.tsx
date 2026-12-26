"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconCard,
  IconDashboard,
  IconExternal,
  IconForm,
  IconImage,
  IconLogout,
  IconMenu,
  IconNews,
  IconPanelLeft,
  IconQuote,
  IconSettings,
  IconStructure,
  IconUsers,
  IconX,
  Spinner,
} from "@/components/icons";
import { ensurePublicDataCurrent } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import logoPNDarma from "@/public/Logo PN Darma.png";
import { clearAdminServerSession, useAuth } from "./AuthProvider";
import FirebaseNotice from "./FirebaseNotice";

type NavItem = {
  href: string;
  label: string;
  short?: string;
  icon: typeof IconDashboard;
  group: "utama" | "organisasi";
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", short: "Ringkas", icon: IconDashboard, group: "utama" },
  { href: "/admin/berita", label: "Berita", icon: IconNews, group: "utama" },
  { href: "/admin/dokumentasi", label: "Dokumentasi", short: "Galeri", icon: IconImage, group: "utama" },
  { href: "/admin/santri", label: "Database Anggota", short: "Anggota", icon: IconUsers, group: "utama" },
  { href: "/admin/blanko", label: "Blanko Kartu", short: "Blanko", icon: IconCard, group: "organisasi" },
  { href: "/admin/pengurus", label: "Struktural Pengurus", short: "Pengurus", icon: IconStructure, group: "organisasi" },
  { href: "/admin/testimoni", label: "Kata Mereka", icon: IconQuote, group: "organisasi" },
  { href: "/admin/formulir", label: "Formulir", short: "Formulir", icon: IconForm, group: "organisasi" },
  { href: "/admin/pengaturan", label: "Pengaturan Situs", short: "Pengaturan", icon: IconSettings, group: "organisasi" },
];

const GROUPS = [
  { key: "utama", label: "Kelola" },
  { key: "organisasi", label: "Organisasi & Situs" },
] as const;

const STORAGE_KEY = "pn_admin_sidebar_collapsed";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { loading, user, admin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPath, setDrawerPath] = useState(pathname);

  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- baca preferensi awal dari localStorage
        setCollapsed(true);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan
      }
      return next;
    });
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  // Data Cek Data (isian kartu) anggota lama diperbarui sekali bila kolom kartu bertambah
  useEffect(() => {
    if (!admin) return;
    ensurePublicDataCurrent().catch((e) => console.error("Sinkronisasi data Cek Data gagal:", e));
  }, [admin]);

  useEffect(() => {
    if (isFirebaseConfigured && !loading && !user) {
      clearAdminServerSession().finally(() => router.replace("/admin/login?reauth=1"));
    }
  }, [loading, user, router]);

  if (!isFirebaseConfigured) {
    return (
      <div className="flex min-h-dvh flex-1 items-center bg-paper/70 p-4">
        <FirebaseNotice />
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh flex-1 items-center justify-center gap-3 bg-paper/70 text-ink/55">
        <Spinner /> Memeriksa akses…
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="flex min-h-dvh flex-1 items-center justify-center bg-paper/70 p-4">
        <div className="card max-w-md p-6 text-center text-sm leading-relaxed text-ink/80 shadow-sm">
          <h1 className="text-lg font-bold text-red-800">Akses Ditolak</h1>
          <p className="mt-2">
            Halaman ini dikhususkan bagi pengurus resmi PR. Pagar Nusa PP. Darul Ma&apos;arif. Akun <b>{user.email}</b> tidak terdaftar sebagai admin.
          </p>
          <button onClick={logout} className="btn-outline mt-5 w-full">
            <IconLogout /> Keluar &amp; Kembali
          </button>
        </div>
      </div>
    );
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const current = NAV.find((n) => isActive(n.href));
  const userInitial = (user.email?.[0] ?? "A").toUpperCase();

  const navLinks = (compact: boolean) =>
    GROUPS.map((g, gi) => (
      <div key={g.key} className={gi ? "mt-6" : ""}>
        {compact ? (
          gi > 0 && <div className="mx-auto mb-3 h-px w-6 bg-white/10" />
        ) : (
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.08em] text-white/35 uppercase">{g.label}</p>
        )}
        <div className="space-y-0.5">
          {NAV.filter((n) => n.group === g.key).map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                title={compact ? n.label : undefined}
                className={`group relative flex items-center rounded-md text-[14px] font-medium transition-colors ${
                  compact ? "mx-auto h-10 w-10 justify-center" : "h-9 gap-3 px-3"
                } ${active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white/90"}`}
              >
                {active && (
                  <span className="absolute top-1/2 -left-3 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-400" />
                )}
                <n.icon width={18} height={18} className={`shrink-0 ${active ? "text-gold-300" : ""}`} />
                {!compact && <span className="truncate">{n.label}</span>}
                {compact && (
                  <span className="pointer-events-none invisible absolute left-full z-50 ml-3 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
                    {n.label}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    ));

  const brand = (compact: boolean) => (
    <Link href="/admin" className="flex min-w-0 items-center gap-2.5" title="Panel Pengurus">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1">
        <Image src={logoPNDarma} alt="" sizes="36px" className="h-full w-full object-contain" />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[14px] font-semibold text-white">Pagar Nusa</span>
          <span className="block truncate text-[12px] text-white/45">Rayon Darul Ma&apos;arif</span>
        </span>
      )}
    </Link>
  );

  const account = (compact: boolean) => (
    <div className={`flex items-center ${compact ? "flex-col gap-2" : "gap-2.5"}`}>
      <span
        title={compact ? user.email ?? undefined : undefined}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-400 text-[13px] font-semibold text-brand-950"
      >
        {userInitial}
      </span>
      {!compact && (
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[12px] text-white/40">Masuk sebagai</span>
          <span className="block truncate text-[13px] font-medium text-white/85">{user.email}</span>
        </span>
      )}
      <button
        type="button"
        onClick={logout}
        title="Keluar"
        aria-label="Keluar"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/45 transition hover:bg-red-500/15 hover:text-red-300"
      >
        <IconLogout width={17} height={17} />
      </button>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-1 bg-[#f6f6f3]">
      {/* ==================== SIDEBAR DESKTOP ==================== */}
      <aside
        className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col bg-[#0b1711] transition-[width] duration-300 ease-out-expo lg:flex ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        <div className={`flex h-14 shrink-0 items-center ${collapsed ? "justify-center" : "px-4"}`}>{brand(collapsed)}</div>
        <nav className={`flex-1 overflow-y-auto py-4 ${collapsed ? "px-2" : "px-3"}`}>{navLinks(collapsed)}</nav>
        <div className={`border-t border-white/[0.07] ${collapsed ? "px-2 py-3" : "p-3"}`}>{account(collapsed)}</div>
      </aside>

      {/* ==================== KOLOM KANAN ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-ink/[0.08] bg-[#f6f6f3]/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi admin"
              className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink/70 hover:bg-ink/5 lg:hidden"
            >
              <IconMenu width={20} height={20} />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              title={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              className="-ml-2 hidden h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink/50 transition hover:bg-ink/5 hover:text-ink lg:flex"
            >
              <IconPanelLeft width={18} height={18} />
            </button>
            <div className="hidden h-4 w-px bg-ink/15 lg:block" />
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[14px] lg:pl-2">
              <span className="hidden text-ink/45 sm:inline">Panel Pengurus</span>
              <span className="hidden text-ink/25 sm:inline">/</span>
              <span className="truncate font-semibold text-ink">{current?.label ?? "Admin"}</span>
            </nav>
          </div>

          <Link
            href="/"
            target="_blank"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-ink/[0.12] bg-white px-2.5 text-[13px] font-medium text-ink/75 shadow-[0_1px_0_rgb(0_0_0/0.03)] transition hover:border-ink/25 hover:text-ink"
          >
            <IconExternal width={14} height={14} />
            <span className="hidden sm:inline">Lihat situs</span>
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">{children}</main>
      </div>

      {/* ==================== LACI MOBILE & TABLET ==================== */}
      <div className={`fixed inset-0 z-50 lg:hidden ${drawerOpen ? "visible" : "invisible"}`} aria-hidden={!drawerOpen}>
        <div
          className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Admin"
          className={`absolute inset-y-0 left-0 flex w-[82%] max-w-[280px] flex-col bg-[#0b1711] shadow-2xl transition-transform duration-300 ease-out-expo ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            {brand(false)}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="flex h-8 w-8 items-center justify-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
            >
              <IconX width={18} height={18} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4">{navLinks(false)}</nav>
          <div className="pb-safe border-t border-white/[0.07] p-3">{account(false)}</div>
        </aside>
      </div>
    </div>
  );
}
