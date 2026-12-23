/* eslint-disable @next/next/no-img-element -- gambar inline berita dari Cloudinary */
import { Fragment } from "react";

/**
 * Penampil isi berita dengan format sederhana (aman, tanpa HTML mentah):
 *  ## Subjudul, ### Sub-subjudul, - daftar, 1. daftar bernomor, > kutipan,
 *  ![keterangan](https://gambar), **tebal**, *miring*, [teks](https://tautan)
 */
export default function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className="space-y-5 font-serif text-[1.075rem] leading-[1.8] text-ink/90">
      {blocks.map((raw, i) => {
        const b = raw.trim();
        if (!b) return null;
        if (b.startsWith("### "))
          return <h3 key={i} className="pt-2 font-sans text-xl font-bold text-ink">{inline(b.slice(4))}</h3>;
        if (b.startsWith("## "))
          return <h2 key={i} className="pt-3 font-sans text-2xl font-bold text-ink">{inline(b.slice(3))}</h2>;

        const imgMatch = b.match(/^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)$/);
        if (imgMatch) {
          const [, caption, src] = imgMatch;
          return (
            <figure key={i} className="my-4">
              <img src={src} alt={caption || "Gambar berita"} loading="lazy" className="w-full rounded-md" />
              {caption && <figcaption className="mt-1.5 font-sans text-xs text-ink/55">{caption}</figcaption>}
            </figure>
          );
        }

        const lines = b.split("\n");
        if (lines.every((l) => /^[-*] /.test(l.trim())))
          return (
            <ul key={i} className="space-y-2 pl-1">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-3">
                  <span className="mt-[0.75em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />
                  <span>{inline(l.trim().slice(2))}</span>
                </li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\d+[.)] /.test(l.trim())))
          return (
            <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-brand-700">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.trim().replace(/^\d+[.)] /, ""))}</li>
              ))}
            </ol>
          );
        if (lines.every((l) => l.trim().startsWith(">")))
          return (
            <blockquote key={i} className="border-l-4 border-brand-700 bg-paper py-3 pr-4 pl-5 text-ink italic">
              {inline(lines.map((l) => l.trim().replace(/^>\s?/, "")).join(" "))}
            </blockquote>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function inline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("**")) out.push(<strong key={k++} className="font-bold text-ink">{t.slice(2, -2)}</strong>);
    else if (t.startsWith("*")) out.push(<em key={k++}>{t.slice(1, -1)}</em>);
    else {
      const [, label, url] = t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      if (/^https?:\/\//i.test(url ?? ""))
        out.push(
          <a key={k++} href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">
            {label}
          </a>,
        );
      else out.push(label ?? t);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
