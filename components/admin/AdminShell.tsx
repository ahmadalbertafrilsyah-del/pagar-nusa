"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Logos from "@/components/Logos";
import {
  IconDashboard,
  IconExternal,
  IconForm,
  IconImage,
  IconLeft,
  IconLogout,
  IconMenu,
  IconNews,
  IconPanelLeft,
  IconQuote,
  IconRight,
  IconSettings,
  IconStructure,
  IconUsers,
  IconX,
  Spinner,
} from "@/components/icons";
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
  { href: "/admin/pengurus", label: "Struktural Pengurus", short: "Pengurus", icon: IconStructure, group: "organisasi" },
  { href: "/admin/testimoni", label: "Kata Mereka", icon: IconQuote, group: "organisasi" },
  { href: "/admin/formulir", label: "Formulir", short: "Formulir", icon: IconForm, group: "organisasi" },
  { href: "/admin/pengaturan", label: "Pengaturan Situs", short: "Pengaturan", icon: IconSettings, group: "organisasi" },
];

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
  const utamaNav = NAV.filter((n) => n.group === "utama");
  const orgNav = NAV.filter((n) => n.group === "organisasi");

  const renderDesktopLink = (n: NavItem) => {
    const active = isActive(n.href);
    return (
      <Link
        key={n.href}
        href={n.href}
        title={collapsed ? n.label : undefined}
        className={`group relative flex items-center rounded-xl text-sm font-semibold transition-all duration-200 ${
          collapsed ? "mx-auto h-11 w-11 justify-center" : "gap-3 px-3.5 py-2.5"
        } ${
          active
            ? "bg-gradient-to-r from-brand-700 to-brand-600 text-white shadow-sm shadow-brand-900/15"
            : "text-ink/70 hover:bg-brand-50/80 hover:text-brand-800"
        }`}
      >
        <n.icon width={20} height={20} className="shrink-0" />
        {!collapsed && <span className="truncate">{n.label}</span>}
        {collapsed && (
          <span className="pointer-events-none invisible absolute left-full z-50 ml-3 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
            {n.label}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="flex min-h-dvh flex-1 bg-[#f4f6f5]">
      {/* ==================== SIDEBAR DESKTOP ==================== */}
      <aside
        className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-ink/10 bg-white transition-[width] duration-300 ease-out-expo lg:flex ${
          collapsed ? "w-[78px]" : "w-64"
        }`}
      >
        {/* Kepala Sidebar */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-ink/10 ${
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
          }`}
        >
          {collapsed ? (
            <Link href="/admin" title="Admin Pagar Nusa" className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 p-1.5 transition hover:scale-105">
              <Image src={logoPNDarma} alt="Admin Pagar Nusa" sizes="40px" className="h-full w-full object-contain" />
            </Link>
          ) : (
            <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
              <Logos size={26} className="shrink-0 gap-0.5" />
              <div className="min-w-0 border-l border-ink/15 pl-2.5">
                <p className="truncate text-sm leading-tight font-extrabold text-ink">Admin Panel</p>
                <p className="truncate text-[11px] text-ink/50">PN Darul Ma&apos;arif</p>
              </div>
            </Link>
          )}
        </div>

        {/* Daftar Menu */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10.5px] font-extrabold tracking-wider text-ink/40 uppercase">
                Menu Utama
              </p>
            )}
            {utamaNav.map(renderDesktopLink)}
          </div>

          <div className="space-y-1">
            {collapsed ? (
              <div className="mx-3 my-2 border-t border-ink/10" />
            ) : (
              <p className="mb-1.5 px-3 text-[10.5px] font-extrabold tracking-wider text-ink/40 uppercase">
                Organisasi &amp; Situs
              </p>
            )}
            {orgNav.map(renderDesktopLink)}
          </div>
        </nav>

        {/* Kaki Sidebar: Tombol ciutkan / lebarkan */}
        <div className="space-y-1 border-t border-ink/10 p-3">
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Lebarkan sidebar" : "Sembunyikan teks sidebar"}
            className={`flex w-full items-center rounded-xl text-xs font-semibold text-ink/60 transition hover:bg-paper hover:text-ink ${
              collapsed ? "h-10 justify-center" : "gap-2.5 px-3 py-2.5"
            }`}
          >
            {collapsed ? <IconRight width={18} height={18} /> : <IconLeft width={18} height={18} />}
            {!collapsed && <span>Ciutkan Sidebar</span>}
          </button>
        </div>
      </aside>

      {/* ==================== KOLOM KANAN (HEADER + KONTEN) ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header Atas (Desktop & Mobile) */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-ink/10 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Tombol buka laci (Mobile/Tablet) */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi admin"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink/10 bg-paper/70 text-ink hover:bg-paper lg:hidden"
            >
              <IconMenu width={20} height={20} />
            </button>

            {/* Tombol toggle sidebar (Desktop) */}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Tampilkan sidebar penuh" : "Ciutkan sidebar menjadi ikon"}
              title={collapsed ? "Tampilkan sidebar penuh" : "Ciutkan sidebar (hanya ikon)"}
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink/10 bg-paper/60 text-ink/75 transition hover:border-ink/25 hover:bg-paper hover:text-ink lg:flex"
            >
              <IconPanelLeft width={19} height={19} />
            </button>

            {/* Judul bagian aktif / Breadcrumb */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink/45">
                <span className="hidden sm:inline">PR. Pagar Nusa PP. Darul Ma&apos;arif</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-semibold text-brand-700">Panel Pengurus</span>
              </div>
              <p className="truncate text-base leading-tight font-extrabold text-ink sm:text-lg">
                {current?.label ?? "Admin"}
              </p>
            </div>
          </div>

          {/* Aksi Kanan Header */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-ink/15 bg-white px-3 text-xs font-bold text-ink/80 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-800 sm:px-3.5 sm:text-sm"
            >
              <IconExternal width={16} height={16} className="text-brand-700" />
              <span className="hidden sm:inline">Lihat Website</span>
            </Link>

            <div className="hidden h-6 w-px bg-ink/10 sm:block" />

            {/* Info akun admin */}
            <div className="hidden items-center gap-2.5 rounded-xl bg-paper/80 py-1.5 pr-3 pl-2 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
                {userInitial}
              </span>
              <span className="max-w-[170px] truncate text-xs font-semibold text-ink/80">
                {user.email}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              title="Keluar dari Dashboard"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-200/80 bg-red-50/70 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100 sm:text-sm"
            >
              <IconLogout width={17} height={17} />
              <span className="hidden md:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Konten Utama */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-10 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* ==================== LACI SIDEBAR MOBILE & TABLET ==================== */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${drawerOpen ? "visible" : "invisible"}`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-ink/50 backdrop-blur-xs transition-opacity duration-300 ${
            drawerOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Admin"
          className={`absolute inset-y-0 left-0 flex w-[84%] max-w-xs flex-col bg-white shadow-2xl transition-transform duration-300 ease-out-expo ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-ink/10 px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <Logos size={24} className="shrink-0 gap-0.5" />
              <span className="truncate text-sm font-extrabold text-ink">Admin Pagar Nusa</span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink/60 hover:bg-paper"
            >
              <IconX width={20} height={20} />
            </button>
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto p-3.5">
            <div className="space-y-1">
              <p className="mb-1.5 px-3 text-[10.5px] font-extrabold tracking-wider text-ink/40 uppercase">
                Menu Utama
              </p>
              {utamaNav.map((n) => {
                const active = isActive(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-brand-700 text-white shadow-sm"
                        : "text-ink/75 hover:bg-paper"
                    }`}
                  >
                    <n.icon width={20} height={20} />
                    {n.label}
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="mb-1.5 px-3 text-[10.5px] font-extrabold tracking-wider text-ink/40 uppercase">
                Organisasi &amp; Situs
              </p>
              {orgNav.map((n) => {
                const active = isActive(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-brand-700 text-white shadow-sm"
                        : "text-ink/75 hover:bg-paper"
                    }`}
                  >
                    <n.icon width={20} height={20} />
                    {n.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="pb-safe border-t border-ink/10 p-3.5">
            <div className="mb-2.5 flex items-center gap-2.5 rounded-xl bg-paper px-3 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-brand-700">Pengurus Aktif</p>
                <p className="truncate text-xs text-ink/65">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100"
            >
              <IconLogout width={18} height={18} /> Keluar
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
