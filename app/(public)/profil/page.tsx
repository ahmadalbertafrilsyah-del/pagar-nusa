import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import PageHero from "@/components/site/PageHero";
import ProfilView from "@/components/site/ProfilView";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Profil Organisasi",
    description:
      "Profil, visi, misi, struktural pengurus, dan jadwal latihan Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif.",
    path: "/profil",
  });
}

export default function ProfilPage() {
  return (
    <>
      <PageHero title="Profil" description="Mengenal Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif." />
      <ProfilView />
    </>
  );
}
