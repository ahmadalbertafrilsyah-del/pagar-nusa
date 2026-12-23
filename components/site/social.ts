import { IconFacebook, IconInstagram, IconTiktok, IconYoutube } from "@/components/icons";
import type { SiteSettings } from "@/lib/types";

export function waLink(raw: string) {
  let n = raw.replace(/[^0-9]/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return `https://wa.me/${n}`;
}

const normalize = (v: string, base: string) => {
  const t = v.trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  return base + t.replace(/^@/, "");
};

export function socialLinks(s: SiteSettings) {
  return [
    { label: "Instagram", href: normalize(s.instagram, "https://instagram.com/"), icon: IconInstagram },
    { label: "YouTube", href: normalize(s.youtube, "https://youtube.com/@"), icon: IconYoutube },
    { label: "TikTok", href: normalize(s.tiktok, "https://tiktok.com/@"), icon: IconTiktok },
    { label: "Facebook", href: normalize(s.facebook, "https://facebook.com/"), icon: IconFacebook },
  ].filter((l) => l.href);
}
