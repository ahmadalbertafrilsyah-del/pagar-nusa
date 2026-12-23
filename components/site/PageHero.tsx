import Link from "next/link";
import Reveal from "./Reveal";

/** Kepala halaman ala portal: breadcrumb + judul + deskripsi. */
export default function PageHero({
  title,
  description,
  crumbs = [],
}: {
  title: string;
  description?: string;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <div className="relative overflow-hidden border-b border-ink/10 bg-gradient-to-r from-brand-50 via-paper to-paper">
      <div className="pointer-events-none absolute -top-16 right-0 h-48 w-96 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink/55">
          <Link href="/" className="hover:text-brand-700">Beranda</Link>
          {crumbs.map((c) => (
            <span key={c.href} className="flex items-center gap-1.5">
              <span>/</span>
              <Link href={c.href} className="hover:text-brand-700">{c.label}</Link>
            </span>
          ))}
          <span>/</span>
          <span className="font-semibold text-ink/80">{title}</span>
        </nav>
        <h1 className="mt-2 animate-rise text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink/65">{description}</p>}
      </div>
    </div>
  );
}

export function SectionHead({ title, href, cta = "Lihat semua" }: { title: string; href?: string; cta?: string }) {
  return (
    <Reveal className="mb-5 flex items-end justify-between border-b border-ink/15">
      <h2 className="section-title">{title}</h2>
      {href && (
        <Link href={href} className="pb-2 text-sm font-semibold text-brand-700 hover:underline">
          {cta} &rsaquo;
        </Link>
      )}
    </Reveal>
  );
}
