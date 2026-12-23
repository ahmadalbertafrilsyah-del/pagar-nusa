import { Suspense } from "react";
import { SiteHeader, SiteHeaderFallback } from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import BackToTop from "@/components/site/BackToTop";
import { BottomNav, BottomNavFallback } from "@/components/site/BottomNav";
import { socialLinks } from "@/components/site/social";
import { getServerSiteSettings, resolveBaseUrl } from "@/lib/server-seo";

async function OrganizationJsonLd() {
  const s = await getServerSiteSettings();
  const baseUrl = resolveBaseUrl(s);
  const sameAs = socialLinks(s).map((l) => l.href);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": `${baseUrl}/#organization`,
        name: "PR. Pagar Nusa PP. Darul Ma'arif",
        alternateName: [
          "Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif",
          "Pagar Nusa Darul Ma'arif",
        ],
        sport: "Pencak Silat",
        url: baseUrl,
        logo: `${baseUrl}/Logo%20PN%20Darma.png`,
        image: s.heroGambar?.startsWith("https://") ? s.heroGambar : `${baseUrl}/Logo%20PN%20Darma.png`,
        description: s.deskripsi,
        ...(s.lokasiAlamat || s.alamat
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: s.lokasiAlamat || s.alamat,
                addressCountry: "ID",
              },
            }
          : {}),
        ...(Number.isFinite(s.lokasiLat) && Number.isFinite(s.lokasiLng) && (s.lokasiLat !== 0 || s.lokasiLng !== 0)
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: s.lokasiLat,
                longitude: s.lokasiLng,
              },
            }
          : {}),
        ...(s.kontakWa ? { telephone: s.kontakWa } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: "PR. Pagar Nusa PP. Darul Ma'arif",
        inLanguage: "id-ID",
        publisher: { "@id": `${baseUrl}/#organization` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <OrganizationJsonLd />
      <Suspense fallback={<SiteHeaderFallback />}>
        <SiteHeader />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <BackToTop />
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
    </>
  );
}
