import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import FormRunner from "@/components/public/FormRunner";

export const metadata: Metadata = {
  title: "Formulir Pendaftaran",
  description: "Formulir pendaftaran kegiatan PR. Pagar Nusa PP. Darul Ma'arif.",
};

export default function FormulirKegiatanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
          <Spinner /> Memuat formulir…
        </div>
      }
    >
      <FormRunner />
    </Suspense>
  );
}
