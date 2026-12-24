import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import DokumentasiListView from "@/components/site/DokumentasiListView";
import PageHero from "@/components/site/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Dokumentasi Kegiatan",
    description:
      "Galeri foto dokumentasi latihan, ujian kenaikan tingkat, kejuaraan, dan kegiatan PR. Pagar Nusa PP. Darul Ma'arif.",
    path: "/dokumentasi",
  });
}

export default function DokumentasiPage() {
  return (
    <>
      <PageHero title="Dokumentasi" description="Foto latihan, ujian kenaikan tingkat, kejuaraan, dan kegiatan rayon." />
      <DokumentasiListView />
    </>
  );
}
