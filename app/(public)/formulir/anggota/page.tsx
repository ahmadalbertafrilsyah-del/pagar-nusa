import type { Metadata } from "next";
import FormContent from "@/components/public/FormContent";
import PageHero from "@/components/site/PageHero";

export const metadata: Metadata = {
  title: "Pendataan Anggota",
  description:
    "Formulir resmi pendataan anggota Pencak Silat Nahdlatul Ulama PR. Pagar Nusa PP. Darul Ma'arif.",
  alternates: { canonical: "/formulir/anggota" },
};

export default function FormulirPage() {
  return (
    <>
      <PageHero
        title="Pendataan Anggota"
        crumbs={[{ href: "/formulir", label: "Formulir" }]}
        description="Isi data dengan lengkap dan benar sesuai dokumen resmi. Data akan diverifikasi oleh pengurus."
      />
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <FormContent />
      </div>
    </>
  );
}
