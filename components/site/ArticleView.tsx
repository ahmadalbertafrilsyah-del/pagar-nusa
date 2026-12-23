"use client";

/* eslint-disable @next/next/no-img-element -- gambar sampul dari Cloudinary / Firestore */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconClock,
  IconDownload,
  IconFacebook,
  IconFile,
  IconLeft,
  IconLink,
  IconWhatsapp,
  Spinner,
} from "@/components/icons";
import { formatFileSize } from "@/lib/cloudinary";
import { formatTanggal, getBerita, lamaBaca } from "@/lib/content";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { Berita } from "@/lib/types";
import BeritaCard, { BeritaRow } from "./BeritaCard";
import ReadingProgress from "./ReadingProgress";
import Reveal from "./Reveal";
import RichText from "./RichText";
import { useLatestBerita } from "./useLatest";

type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; msg: string } | { kind: "ok"; b: Berita };

const inisial = (nama: string) =>
  nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "R";

function ShareBar({ b, vertical }: { b: Berita; vertical?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.href;
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=640,height=560");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* browser menolak akses papan klip */
    }
  };

  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full border border-ink/12 bg-white text-ink/65 transition hover:-translate-y-0.5 hover:shadow-md";
  return (
    <div className={`flex items-center gap-2 ${vertical ? "flex-col" : ""}`}>
      <span className={`text-[11px] font-bold tracking-[0.14em] text-ink/40 uppercase ${vertical ? "mb-1" : "mr-1"}`}>
        Bagikan
      </span>
      <button
        className={`${btn} hover:border-[#25d366] hover:text-[#128c4a]`}
        aria-label="Bagikan ke WhatsApp"
        onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${b.judul}\n${url()}`)}`)}
      >
        <IconWhatsapp width={18} height={18} />
      </button>
      <button
        className={`${btn} hover:border-[#1877f2] hover:text-[#1877f2]`}
        aria-label="Bagikan ke Facebook"
        onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}
      >
        <IconFacebook width={17} height={17} />
      </button>
      <button
        className={`${btn} hover:border-ink hover:text-ink`}
        aria-label="Bagikan ke X"
        onClick={() =>
          open(`https://x.com/intent/post?text=${encodeURIComponent(b.judul)}&url=${encodeURIComponent(url())}`)
        }
      >
        <span className="text-sm font-black">𝕏</span>
      </button>
      <button className={`${btn} hover:border-brand-500 hover:text-brand-700`} aria-label="Salin tautan" onClick={copy}>
        {copied ? <IconCheck width={17} height={17} className="text-brand-700" /> : <IconLink width={17} height={17} />}
      </button>
    </div>
  );
}

export default function ArticleView() {
  const { slug } = useParams<{ slug: string }>();
  const id = decodeURIComponent(slug);
  const [state, setState] = useState<State>(
    isFirebaseConfigured ? { kind: "loading" } : { kind: "error", msg: "Firebase belum dikonfigurasi." },
  );
  const latest = useLatestBerita();

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    getBerita(id)
      .then((b) => {
        if (!active) return;
        if (b) document.title = `${b.judul} | PR. Pagar Nusa PP. Darul Ma'arif`;
        setState(b ? { kind: "ok", b } : { kind: "notfound" });
      })
      .catch((e) => active && setState({ kind: "error", msg: firebaseErrorMessage(e) }));
    return () => {
      active = false;
    };
  }, [id]);

  if (state.kind === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
        <Spinner /> Memuat berita…
      </div>
    );
  }
  if (state.kind !== "ok") {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <IconFile width={28} height={28} />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-bold">
          {state.kind === "notfound" ? "Berita tidak ditemukan" : "Gagal memuat berita"}
        </h1>
        <p className="mt-2 text-sm text-ink/60">
          {state.kind === "error"
            ? state.msg
            : "Berita mungkin sudah dipindahkan, diperbarui tautannya, atau masih berupa draf."}
        </p>
        <Link href="/berita" className="btn-primary mt-6">
          <IconLeft width={18} height={18} /> Kembali ke arsip berita
        </Link>
      </div>
    );
  }

  const b = state.b;
  const lain = (latest ?? []).filter((x) => x.id !== b.id);
  const terkait = [
    ...lain.filter((x) => b.kategori && x.kategori === b.kategori),
    ...lain.filter((x) => !b.kategori || x.kategori !== b.kategori),
  ].slice(0, 3);
  const terbaru = lain.slice(0, 4);

  return (
    <>
      <ReadingProgress />

      {/* Kepala artikel */}
      <header className="relative overflow-hidden border-b border-ink/10 bg-gradient-to-b from-brand-50/70 to-paper">
        <div className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-4 pt-7 pb-8 sm:pt-10 sm:pb-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-ink/45 uppercase"
          >
            <Link href="/" className="hover:text-brand-700">Beranda</Link>
            <span>/</span>
            <Link href="/berita" className="hover:text-brand-700">Berita</Link>
            {b.kategori && (
              <>
                <span>/</span>
                <span className="text-ink/80">{b.kategori}</span>
              </>
            )}
          </nav>
          {b.kategori && (
            <p className="mt-5 inline-flex animate-rise rounded-full bg-brand-700 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
              {b.kategori}
            </p>
          )}
          <h1 className="mt-3 animate-rise font-serif text-[1.85rem] leading-[1.15] font-bold text-ink [animation-delay:80ms] sm:text-[2.6rem]">
            {b.judul}
          </h1>
          {b.ringkasan && (
            <p className="mt-4 animate-rise text-base leading-relaxed text-ink/65 [animation-delay:160ms] sm:text-lg">
              {b.ringkasan}
            </p>
          )}
          <div className="mt-6 flex animate-rise flex-col gap-4 [animation-delay:240ms] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-900 text-sm font-bold text-white ring-4 ring-white">
                {inisial(b.penulis || "Redaksi")}
              </span>
              <div className="text-sm">
                <p className="font-bold text-ink">{b.penulis || "Redaksi"}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink/55">
                  <span className="inline-flex items-center gap-1">
                    <IconCalendar width={13} height={13} />
                    <time dateTime={b.tanggal?.toISOString()}>{formatTanggal(b.tanggal)}</time>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <IconClock width={13} height={13} /> {lamaBaca(b)} menit baca
                  </span>
                </p>
              </div>
            </div>
            <ShareBar b={b} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4">
        {b.cover && (
          <figure className="mx-auto mt-6 max-w-5xl animate-fade sm:mt-8">
            <img src={b.cover} alt={b.judul} className="w-full rounded-2xl shadow-[0_24px_60px_-30px_rgb(0_0_0/0.45)]" />
          </figure>
        )}

        <div className="mx-auto mt-8 grid max-w-5xl gap-10 pb-12 sm:mt-10 lg:grid-cols-[3.25rem_minmax(0,1fr)_16rem]">
          {/* Bagikan melayang (desktop) */}
          <aside className="hidden lg:block">
            <div className="sticky top-32">
              <ShareBar b={b} vertical />
            </div>
          </aside>

          <article className="min-w-0">
            <RichText text={b.isi} />

            {b.lampiran.length > 0 && (
              <section className="mt-10 rounded-2xl border border-brand-200 bg-brand-50/50 p-4 sm:p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-brand-900">
                  <IconFile width={18} height={18} className="text-brand-700" />
                  Lampiran &amp; Dokumen Unduhan
                </h2>
                <ul className="mt-3 divide-y divide-brand-200/70">
                  {b.lampiran.map((item, idx) => {
                    const size = formatFileSize(item.ukuran);
                    return (
                      <li key={`${item.url}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{item.nama}</p>
                          {size && <p className="text-xs text-ink/55">{size}</p>}
                        </div>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn-primary min-h-9 px-3.5 py-1.5 text-xs">
                          <IconDownload width={15} height={15} /> Unduh / Buka
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Kaki artikel */}
            <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-800">
                  {inisial(b.penulis || "Redaksi")}
                </span>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-ink/40 uppercase">Ditulis oleh</p>
                  <p className="text-sm font-bold text-ink">{b.penulis || "Redaksi PR. Pagar Nusa"}</p>
                </div>
              </div>
              <ShareBar b={b} />
            </div>
            <Link href="/berita" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
              <IconLeft width={16} height={16} /> Kembali ke arsip berita
            </Link>
          </article>

          {terbaru.length > 0 && (
            <aside className="min-w-0">
              <div className="lg:sticky lg:top-32">
                <p className="border-b-2 border-brand-700 pb-2 text-[11px] font-bold tracking-[0.14em] text-ink/70 uppercase">
                  Berita Terbaru
                </p>
                <div className="divide-y divide-ink/10">
                  {terbaru.map((x) => (
                    <BeritaRow key={x.id} b={x} excerpt={false} />
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      {terkait.length > 0 && (
        <section className="border-t border-ink/10 bg-white/60 py-10 sm:py-14">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-brand-700 uppercase">Baca Juga</p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink sm:text-3xl">Berita Terkait</h2>
              </div>
              <Link href="/berita" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                Semua berita <IconArrowRight width={16} height={16} />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {terkait.map((x, i) => (
                <Reveal key={x.id} delay={i * 80} className="h-full">
                  <BeritaCard b={x} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
