import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import {
  buildOgImages,
  getServerSiteSettings,
  resolveBaseUrl,
  resolveGoogleVerification,
} from "@/lib/server-seo";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

const sans = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
});

const serif = Source_Serif_4({
  variable: "--font-serif-face",
  subsets: ["latin"],
});

const SITE_NAME = "PR. Pagar Nusa PP. Darul Ma'arif";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getServerSiteSettings();
  const baseUrl = resolveBaseUrl(s);
  const googleVerification = resolveGoogleVerification(s);
  const description =
    s.deskripsi?.trim() ||
    "Website resmi Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif: berita, dokumentasi kegiatan, pendataan anggota, dan cek data NIA.";
  const keywords = (s.seoKeywords ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const ogImages = buildOgImages(SITE_NAME, [], s);

  return {
    metadataBase: new URL(baseUrl),
    applicationName: SITE_NAME,
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    keywords: keywords.length ? keywords : undefined,
    authors: [{ name: SITE_NAME, url: baseUrl }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: baseUrl,
      siteName: SITE_NAME,
      title: SITE_NAME,
      description,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_NAME,
      description,
      images: ogImages.map((i) => i.url),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: googleVerification ? { google: googleVerification } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#0d6b38",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${sans.variable} ${serif.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
