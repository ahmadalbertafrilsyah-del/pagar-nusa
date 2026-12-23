import type { Metadata } from "next";
import PageHero from "@/components/site/PageHero";
import ProfilView from "@/components/site/ProfilView";

export const metadata: Metadata = {
  title: "Profil Organisasi",
  description:
    "Profil, visi, misi, struktural pengurus, dan jadwal latihan Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif.",
  alternates: { canonical: "/profil" },
};

export default function ProfilPage() {
  return (
    <>
      <PageHero title="Profil" description="Mengenal Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif." />
      <ProfilView />
    </>
  );
}
