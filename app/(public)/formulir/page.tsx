import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import FormulirListView from "@/components/site/FormulirListView";
import PageHero from "@/components/site/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Formulir & Pendaftaran",
    description:
      "Pendataan anggota dan formulir pendaftaran kegiatan PR. Pagar Nusa PP. Darul Ma'arif: ujian kenaikan tingkat, pelatihan, lomba, dan lainnya.",
    path: "/formulir",
  });
}

export default function FormulirPage() {
  return (
    <>
      <PageHero
        title="Formulir & Pendaftaran"
        description="Pilih formulir yang ingin Anda isi: pendataan anggota atau pendaftaran kegiatan yang sedang dibuka."
      />
      <FormulirListView />
    </>
  );
}
