import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import ArticleView from "@/components/site/ArticleView";
import {
  buildOgImages,
  firstImageInRichText,
  getServerBerita,
  getServerSiteSettings,
  resolveBaseUrl,
  stripRichText,
} from "@/lib/server-seo";

export async function generateMetadata({
  params,
}: PageProps<"/berita/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const [b, settings] = await Promise.all([
    getServerBerita(decoded),
    getServerSiteSettings(),
  ]);

  if (!b) {
    return {
      title: "Berita",
      robots: { index: false, follow: true },
    };
  }

  const description = b.ringkasan.trim() || stripRichText(b.isi, 160);
  const canonical = `/berita/${encodeURIComponent(b.id)}`;
  // Cover berita → gambar pertama di isi → gambar hero situs → gambar bawaan berlogo
  const images = buildOgImages(b.judul, [b.cover, firstImageInRichText(b.isi)], settings);

  return {
    title: b.judul,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: b.judul,
      description,
      url: canonical,
      locale: "id_ID",
      siteName: "PR. Pagar Nusa PP. Darul Ma'arif",
      section: b.kategori || undefined,
      authors: b.penulis ? [b.penulis] : undefined,
      publishedTime: b.tanggalIso ?? undefined,
      modifiedTime: b.updatedIso ?? b.tanggalIso ?? undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: b.judul,
      description,
      images: images.map((i) => i.url),
    },
  };
}

async function ArticleJsonLd({
  params,
}: Pick<PageProps<"/berita/[slug]">, "params">) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const [b, settings] = await Promise.all([
    getServerBerita(decoded),
    getServerSiteSettings(),
  ]);
  if (!b) return null;

  const baseUrl = resolveBaseUrl(settings);
  const articleUrl = `${baseUrl}/berita/${encodeURIComponent(b.id)}`;
  const description = b.ringkasan.trim() || stripRichText(b.isi, 160);
  const cover = b.cover.startsWith("https://") ? b.cover : firstImageInRichText(b.isi);
  const image = cover ?? `${baseUrl}/og-default.jpg`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
        headline: b.judul,
        description,
        image: [image],
        ...(b.tanggalIso ? { datePublished: b.tanggalIso } : {}),
        ...(b.updatedIso || b.tanggalIso
          ? { dateModified: b.updatedIso ?? b.tanggalIso }
          : {}),
        ...(b.kategori ? { articleSection: b.kategori } : {}),
        inLanguage: "id-ID",
        author: {
          "@type": b.penulis ? "Person" : "Organization",
          name: b.penulis || "PR. Pagar Nusa PP. Darul Ma'arif",
        },
        publisher: {
          "@type": "Organization",
          name: "PR. Pagar Nusa PP. Darul Ma'arif",
          logo: {
            "@type": "ImageObject",
            url: `${baseUrl}/Logo%20PN%20Darma.png`,
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Berita", item: `${baseUrl}/berita` },
          { "@type": "ListItem", position: 3, name: b.judul, item: articleUrl },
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

export default function BeritaDetailPage({
  params,
}: PageProps<"/berita/[slug]">) {
  return (
    <>
      <Suspense fallback={null}>
        <ArticleJsonLd params={params} />
      </Suspense>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
            <Spinner /> Memuat berita…
          </div>
        }
      >
        <ArticleView />
      </Suspense>
    </>
  );
}
