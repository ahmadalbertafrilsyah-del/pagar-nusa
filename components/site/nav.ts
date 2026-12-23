import { IconForm, IconHome, IconImage, IconNews, IconSearch, IconUsers } from "@/components/icons";

export const SITE_NAV = [
  { href: "/", label: "Beranda", icon: IconHome },
  { href: "/berita", label: "Berita", icon: IconNews },
  { href: "/dokumentasi", label: "Dokumentasi", icon: IconImage },
  { href: "/profil", label: "Profil", icon: IconUsers },
  { href: "/formulir", label: "Formulir", icon: IconForm },
  { href: "/cek-data", label: "Cek Data", icon: IconSearch },
];

export const isActivePath = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
