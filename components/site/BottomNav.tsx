"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconForm, IconHome, IconImage, IconNews, IconSearch } from "@/components/icons";
import { isActivePath } from "./nav";

const ITEMS = [
  { href: "/", label: "Beranda", icon: IconHome },
  { href: "/berita", label: "Berita", icon: IconNews },
  { href: "/formulir", label: "Daftar", icon: IconForm, primary: true },
  { href: "/dokumentasi", label: "Galeri", icon: IconImage },
  { href: "/cek-data", label: "Cek NIA", icon: IconSearch },
];

export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** Versi tanpa status aktif, dipakai sebagai fallback Suspense saat prerender. */
export function BottomNavFallback() {
  return <BottomNavView pathname="" />;
}

/** Navigasi bawah ala aplikasi, hanya tampil di HP & tablet. */
function BottomNavView({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Navigasi cepat"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 shadow-[0_-6px_24px_rgb(0_0_0/0.06)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon, primary }) => {
          const active = isActivePath(pathname, href);
          if (primary) {
            return (
              <li key={href} className="flex justify-center">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className="group -mt-5 flex flex-col items-center gap-1 text-[11px] font-bold text-brand-800"
                >
                  <span className="flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-b from-brand-600 to-brand-800 text-white shadow-lg ring-4 shadow-brand-900/30 ring-white transition group-active:scale-95">
                    <Icon width={22} height={22} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-15 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors active:scale-95 ${
                  active ? "text-brand-700" : "text-ink/50"
                }`}
              >
                <span
                  className={`absolute top-0 h-[3px] w-8 rounded-b-full bg-brand-700 transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
                <Icon width={21} height={21} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
