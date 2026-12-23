import Link from "next/link";
import { IconArrowRight, IconClock, IconPen } from "@/components/icons";
import { cuplikan, formatTanggal, lamaBaca } from "@/lib/content";
import type { Berita } from "@/lib/types";
import Cover from "./Cover";

export function BeritaMeta({ b, light }: { b: Berita; light?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs ${light ? "text-white/80" : "text-ink/55"}`}>
      {b.kategori && <span className={`font-bold uppercase ${light ? "text-gold-300" : "text-brand-700"}`}>{b.kategori}</span>}
      {b.kategori && <span aria-hidden>·</span>}
      <time>{formatTanggal(b.tanggal)}</time>
    </p>
  );
}

/**
 * Kartu arsip berita: gambar ber-badge kategori, tanggal + lama baca,
 * judul, cuplikan, lalu penulis dan panah di kaki kartu.
 */
export default function BeritaCard({ b }: { b: Berita }) {
  return (
    <Link
      href={`/berita/${b.id}`}
      className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_40px_-18px_rgb(13_107_56/0.35)]"
    >
      <div className="relative">
        <Cover src={b.cover} alt={b.judul} className="aspect-[16/10] rounded-xl" />
        {b.kategori && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-700 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase shadow-sm">
            {b.kategori}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pt-3.5 pb-1">
        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-ink/45 uppercase">
          <time dateTime={b.tanggal?.toISOString()}>{formatTanggal(b.tanggal, { short: true })}</time>
          <span aria-hidden>•</span>
          <span className="inline-flex items-center gap-1">
            <IconClock width={12} height={12} /> {lamaBaca(b)} min
          </span>
        </p>
        <h3 className="mt-1.5 line-clamp-2 font-serif text-[1.15rem] leading-snug font-bold text-ink transition-colors group-hover:text-brand-700">
          {b.judul}
        </h3>
        <p className="mt-2 mb-4 line-clamp-2 text-sm leading-relaxed text-ink/60">{cuplikan(b)}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-bold tracking-wide text-ink/50 uppercase">
            <IconPen width={13} height={13} className="shrink-0 text-gold-500" />
            <span className="truncate">{b.penulis || "Redaksi"}</span>
          </span>
          <IconArrowRight
            width={18}
            height={18}
            className="shrink-0 text-brand-700 transition-transform duration-300 group-hover:translate-x-1"
          />
        </div>
      </div>
    </Link>
  );
}

/** Baris berita: thumbnail di kiri, judul & ringkasan di kanan. */
export function BeritaRow({ b, excerpt = true }: { b: Berita; excerpt?: boolean }) {
  return (
    <Link href={`/berita/${b.id}`} className="group flex gap-4 py-4">
      <Cover src={b.cover} alt="" className="aspect-[4/3] w-28 shrink-0 rounded-lg sm:w-48" />
      <div className="min-w-0 flex-1">
        <BeritaMeta b={b} />
        <h3 className="mt-1 line-clamp-3 text-base leading-snug font-bold text-ink group-hover:text-brand-700 sm:text-lg">{b.judul}</h3>
        {excerpt && b.ringkasan && <p className="mt-1.5 line-clamp-2 hidden text-sm leading-relaxed text-ink/65 sm:block">{b.ringkasan}</p>}
      </div>
    </Link>
  );
}

/** Berita utama dengan judul di atas gambar. */
export function BeritaOverlay({ b, big }: { b: Berita; big?: boolean }) {
  return (
    <Link href={`/berita/${b.id}`} className="group relative block h-full overflow-hidden rounded-xl shadow-sm transition-shadow duration-300 hover:shadow-xl">
      <Cover src={b.cover} alt={b.judul} className={`h-full ${big ? "min-h-[260px] sm:min-h-[400px] [&_img]:animate-kenburns" : "min-h-[190px]"}`} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
      <div className={`absolute inset-x-0 bottom-0 ${big ? "p-5 sm:p-7" : "p-4"}`}>
        <BeritaMeta b={b} light />
        <h3 className={`mt-1.5 font-bold text-white group-hover:underline ${big ? "text-xl leading-tight sm:text-3xl" : "line-clamp-3 text-base leading-snug"}`}>
          {b.judul}
        </h3>
        {big && b.ringkasan && <p className="mt-2 line-clamp-2 hidden max-w-2xl text-sm text-white/80 sm:block">{b.ringkasan}</p>}
      </div>
    </Link>
  );
}
