import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import BeritaListView from "@/components/site/BeritaListView";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Arsip Berita & Informasi",
    description:
      "Portal berita resmi, informasi kegiatan, prestasi santri, dan pengumuman PR. Pagar Nusa PP. Darul Ma'arif.",
    path: "/berita",
  });
}

export default function BeritaPage() {
  return <BeritaListView />;
}
