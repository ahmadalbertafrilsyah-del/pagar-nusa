import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import FormContent from "@/components/public/FormContent";
import PageHero from "@/components/site/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Pendataan Anggota",
    description:
      "Formulir resmi pendataan anggota Pencak Silat Nahdlatul Ulama PR. Pagar Nusa PP. Darul Ma'arif.",
    path: "/formulir/anggota",
  });
}

export default function FormulirPage() {
  return (
    <>
      <PageHero
        title="Pendataan Anggota"
        crumbs={[{ href: "/formulir", label: "Formulir" }]}
        description="Isi data dengan lengkap dan benar sesuai dokumen resmi. Data akan diverifikasi oleh pengurus."
      />
      <div className="mx-auto max-w-3xl px-3 py-5 sm:px-4 sm:py-8">
        <FormContent />
      </div>
    </>
  );
}
