import Link from "next/link";
import { IconImage } from "@/components/icons";
import { formatTanggal } from "@/lib/content";
import type { Kegiatan } from "@/lib/types";
import Cover from "./Cover";

export default function AlbumCard({ k }: { k: Kegiatan }) {
  return (
    <Link href={`/dokumentasi/${k.id}`} className="group block">
      <div className="relative transition duration-300 group-hover:-translate-y-1">
        <Cover src={k.cover} alt={k.judul} className="aspect-[4/3] rounded-xl shadow-sm transition-shadow duration-300 group-hover:shadow-lg" />
        <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[11px] font-semibold text-white">
          <IconImage width={12} height={12} /> {k.jumlahFoto}
        </span>
      </div>
      <h3 className="mt-2.5 line-clamp-2 text-[15px] leading-snug font-bold text-ink group-hover:text-brand-700">{k.judul}</h3>
      <p className="mt-0.5 text-xs text-ink/55">
        {formatTanggal(k.tanggal)}
        {k.lokasi && ` · ${k.lokasi}`}
      </p>
    </Link>
  );
}
