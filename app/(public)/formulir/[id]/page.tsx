import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/components/icons";
import FormRunner from "@/components/public/FormRunner";
import { getServerFormulir, pageMetadata, stripRichText } from "@/lib/server-seo";

export async function generateMetadata({
  params,
}: PageProps<"/formulir/[id]">): Promise<Metadata> {
  const { id } = await params;
  const f = await getServerFormulir(decodeURIComponent(id));
  const path = `/formulir/${encodeURIComponent(f?.id ?? decodeURIComponent(id))}`;

  if (!f) {
    return pageMetadata({
      title: "Formulir Pendaftaran",
      description: "Formulir pendaftaran kegiatan PR. Pagar Nusa PP. Darul Ma'arif.",
      path,
      index: false,
    });
  }

  const info = [f.waktu, f.lokasi].map((x) => x.trim()).filter(Boolean).join(" · ");
  const description =
    stripRichText(f.deskripsi, 160) ||
    `Pendaftaran ${f.judul}${info ? ` (${info})` : ""} oleh PR. Pagar Nusa PP. Darul Ma'arif.`;

  return pageMetadata({ title: f.judul, description, path, image: f.cover });
}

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
