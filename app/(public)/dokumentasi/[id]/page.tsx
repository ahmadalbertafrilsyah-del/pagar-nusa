import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import AlbumView from "@/components/site/AlbumView";
import {
  buildOgImages,
  getServerKegiatan,
  getServerSiteSettings,
  resolveBaseUrl,
} from "@/lib/server-seo";

export async function generateMetadata({
  params,
}: PageProps<"/dokumentasi/[id]">): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const [k, settings] = await Promise.all([
    getServerKegiatan(decoded),
    getServerSiteSettings(),
  ]);

  if (!k) {
    return {
      title: "Dokumentasi Kegiatan",
      robots: { index: false, follow: true },
    };
  }

  const description =
    k.deskripsi.trim() ||
    `Dokumentasi kegiatan ${k.judul}${k.lokasi ? ` di ${k.lokasi}` : ""} oleh PR. Pagar Nusa PP. Darul Ma'arif (${k.jumlahFoto} foto).`;
  const canonical = `/dokumentasi/${encodeURIComponent(k.id)}`;
  const images = buildOgImages(k.judul, [k.cover], settings);

  return {
    title: k.judul,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: k.judul,
      description,
      url: canonical,
      locale: "id_ID",
      siteName: "PR. Pagar Nusa PP. Darul Ma'arif",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: k.judul,
      description,
      images: images.map((i) => i.url),
    },
  };
}

async function AlbumJsonLd({
  params,
}: Pick<PageProps<"/dokumentasi/[id]">, "params">) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const [k, settings] = await Promise.all([
    getServerKegiatan(decoded),
    getServerSiteSettings(),
  ]);
  if (!k) return null;

  const baseUrl = resolveBaseUrl(settings);
  const albumUrl = `${baseUrl}/dokumentasi/${encodeURIComponent(k.id)}`;
  const description =
    k.deskripsi.trim() ||
    `Album dokumentasi kegiatan ${k.judul} PR. Pagar Nusa PP. Darul Ma'arif.`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageGallery",
        name: k.judul,
        description,
        url: albumUrl,
        inLanguage: "id-ID",
        ...(k.tanggal ? { datePublished: k.tanggal } : {}),
        ...(k.cover.startsWith("https://") ? { image: k.cover } : {}),
        author: {
          "@type": "Organization",
          name: "PR. Pagar Nusa PP. Darul Ma'arif",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Dokumentasi",
            item: `${baseUrl}/dokumentasi`,
          },
          { "@type": "ListItem", position: 3, name: k.judul, item: albumUrl },
        ],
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

export default function AlbumPage({ params }: PageProps<"/dokumentasi/[id]">) {
  return (
    <>
      <Suspense fallback={null}>
        <AlbumJsonLd params={params} />
      </Suspense>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
            <Spinner /> Memuat album…
          </div>
        }
      >
        <AlbumView />
      </Suspense>
    </>
  );
}
