import type { Metadata } from "next";
import { pageMetadata } from "@/lib/server-seo";
import { Suspense } from "react";
import SearchContent from "@/components/public/SearchContent";
import PageHero from "@/components/site/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Cek Data Anggota (NIA)",
    description:
      "Cek status verifikasi dan data keanggotaan PR. Pagar Nusa PP. Darul Ma'arif menggunakan Nomor Induk Anggota (NIA).",
    path: "/cek-data",
  });
}

export default function CekDataPage() {
  return (
    <>
      <PageHero title="Cek Data" description="Masukkan Nomor Induk Anggota (NIA) untuk melihat data dan status keanggotaan." />
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
        <Suspense fallback={<div className="card h-36 animate-pulse" />}>
          <SearchContent />
        </Suspense>
      </div>
    </>
  );
}
