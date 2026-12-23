import type { MetadataRoute } from "next";
import { getServerSiteSettings, resolveBaseUrl } from "@/lib/server-seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getServerSiteSettings();
  const baseUrl = resolveBaseUrl(settings);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
