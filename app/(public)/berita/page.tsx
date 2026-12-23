import type { Metadata } from "next";
import BeritaListView from "@/components/site/BeritaListView";

export const metadata: Metadata = {
  title: "Arsip Berita & Informasi",
  description:
    "Portal berita resmi, informasi kegiatan, prestasi santri, dan pengumuman PR. Pagar Nusa PP. Darul Ma'arif.",
  alternates: { canonical: "/berita" },
};

export default function BeritaPage() {
  return <BeritaListView />;
}
