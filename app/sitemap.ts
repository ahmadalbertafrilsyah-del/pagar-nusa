import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import {
  getServerSitemapEntries,
  getServerSiteSettings,
  resolveBaseUrl,
} from "@/lib/server-seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("minutes");

  const [settings, { berita, kegiatan }] = await Promise.all([
    getServerSiteSettings(),
    getServerSitemapEntries(),
  ]);
  const baseUrl = resolveBaseUrl(settings);
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: berita[0]?.updatedIso ?? berita[0]?.tanggalIso ?? now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/profil`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/berita`,
      lastModified: berita[0]?.updatedIso ?? berita[0]?.tanggalIso ?? now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/dokumentasi`,
      lastModified: kegiatan[0]?.updatedIso ?? now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/formulir`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/formulir/anggota`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/cek-data`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const beritaRoutes: MetadataRoute.Sitemap = berita.map((b) => ({
    url: `${baseUrl}/berita/${encodeURIComponent(b.id)}`,
    lastModified: b.updatedIso ?? b.tanggalIso ?? now,
    changeFrequency: "weekly",
    priority: 0.8,
    ...(b.cover.startsWith("https://") ? { images: [b.cover] } : {}),
  }));

  const kegiatanRoutes: MetadataRoute.Sitemap = kegiatan.map((k) => ({
    url: `${baseUrl}/dokumentasi/${encodeURIComponent(k.id)}`,
    lastModified: k.updatedIso ?? (k.tanggal ? `${k.tanggal}T00:00:00.000Z` : now),
    changeFrequency: "monthly",
    priority: 0.7,
    ...(k.cover.startsWith("https://") ? { images: [k.cover] } : {}),
  }));

  return [...staticRoutes, ...beritaRoutes, ...kegiatanRoutes];
}
