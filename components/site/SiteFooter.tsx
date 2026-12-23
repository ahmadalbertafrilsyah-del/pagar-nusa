"use client";

import Link from "next/link";
import Logos from "@/components/Logos";
import { IconPhone, IconPin } from "@/components/icons";
import { useSiteSettings } from "@/lib/hooks";
import { SITE_NAV } from "./nav";
import { socialLinks, waLink } from "./social";

export default function SiteFooter() {
  const { settings: s } = useSiteSettings();
  const socials = s ? socialLinks(s) : [];

  return (
    <footer className="mt-auto bg-brand-900 text-white/75">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="inline-flex rounded-md bg-white p-2">
            <Logos size={36} className="gap-1.5" />
          </div>
          <p className="mt-4 text-lg font-bold text-white">PR. Pagar Nusa PP. Darul Ma&apos;arif</p>
          <p className="mt-1 max-w-sm text-sm leading-relaxed">{s?.footer}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  className="flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-white transition hover:bg-gold-400 hover:text-ink"
                >
                  <l.icon width={18} height={18} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-3">
          <p className="text-sm font-bold tracking-wide text-white uppercase">Menu</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm md:grid-cols-1">
            {SITE_NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-white hover:underline">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <p className="text-sm font-bold tracking-wide text-white uppercase">Sekretariat</p>
          <ul className="mt-4 space-y-3 text-sm">
            {s?.kontakNama && <li className="font-semibold text-white">{s.kontakNama}</li>}
            {(s?.alamat || s?.lokasiAlamat) && (
              <li className="flex gap-2.5">
                <IconPin width={18} height={18} className="mt-0.5 shrink-0 text-gold-400" />
                {s.alamat || s.lokasiAlamat}
              </li>
            )}
            {s?.kontakWa && (
              <li>
                <a href={waLink(s.kontakWa)} target="_blank" rel="noopener noreferrer" className="flex gap-2.5 hover:text-white">
                  <IconPhone width={18} height={18} className="mt-0.5 shrink-0 text-gold-400" />
                  {s.kontakWa} (WhatsApp)
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs text-white/55 sm:text-left">
          <p>&copy; Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma&apos;arif</p>
        </div>
      </div>
    </footer>
  );
}
