"use client";

import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IconArrowRight, IconLeft, IconNews, IconSearch, IconX, Spinner } from "@/components/icons";
import { listPublishedBerita } from "@/lib/content";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useSiteSettings } from "@/lib/hooks";
import type { Berita } from "@/lib/types";
import BeritaCard from "./BeritaCard";
import Reveal from "./Reveal";

type Cursor = QueryDocumentSnapshot<DocumentData> | null;

const PAGE = 9;
/** Semua berita terbit, dimuat sekali saat pengunjung mulai mencari. */
let semuaCache: Berita[] | null = null;

function cocok(b: Berita, q: string) {
  const s = `${b.judul} ${b.ringkasan} ${b.penulis} ${b.kategori}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => s.includes(w));
}

export default function BeritaListView() {
  const { settings } = useSiteSettings();
  const [kategori, setKategori] = useState("");
  const [items, setItems] = useState<Berita[] | null>(isFirebaseConfigured ? null : []);
  const [cursor, setCursor] = useState<Cursor>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cari, setCari] = useState("");
  const [semua, setSemua] = useState<Berita[] | null>(semuaCache);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    listPublishedBerita({ pageSize: PAGE, kategori: kategori || undefined })
      .then((r) => {
        if (!active) return;
        setItems(r.items);
        setCursor(r.cursor);
      })
      .catch((e) => {
        if (!active) return;
        setError(firebaseErrorMessage(e));
        setItems([]);
      });
    return () => {
      active = false;
    };
  }, [kategori]);

  const mencari = cari.trim().length > 0;

  useEffect(() => {
    if (!mencari || semua || !isFirebaseConfigured) return;
    let active = true;
    listPublishedBerita({ pageSize: 300 })
      .then((r) => {
        semuaCache = r.items;
        if (active) setSemua(r.items);
      })
      .catch((e) => active && setError(firebaseErrorMessage(e)));
    return () => {
      active = false;
    };
  }, [mencari, semua]);

  const hasil = useMemo(() => {
    if (!mencari) return items;
    if (!semua) return null;
    return semua.filter((b) => (!kategori || b.kategori === kategori) && cocok(b, cari.trim()));
  }, [mencari, semua, items, kategori, cari]);

  const more = async () => {
    setLoadingMore(true);
    try {
      const r = await listPublishedBerita({ pageSize: PAGE, kategori: kategori || undefined, after: cursor });
      setItems((p) => [...(p ?? []), ...r.items]);
      setCursor(r.cursor);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  };

  const cats = settings?.kategoriBerita ?? [];

  return (
    <>
      {/* Kepala arsip */}
      <header className="relative overflow-hidden border-b border-ink/10 bg-gradient-to-b from-brand-50/70 to-paper">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-200/45 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-gold-300/25 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pt-7 pb-8 sm:pt-10 sm:pb-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-ink/45 uppercase">
            <Link href="/" className="hover:text-brand-700">Beranda</Link>
            <span>/</span>
            <span className="text-ink/80">Berita</span>
          </nav>
          <p className="mt-5 inline-flex animate-rise items-center gap-2 rounded-full border border-brand-200 bg-brand-100/70 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-brand-800 uppercase">
            <IconNews width={14} height={14} /> Berita &amp; Liputan Resmi
          </p>
          <h1 className="mt-3 animate-rise font-serif text-[2rem] leading-[1.1] font-bold text-ink [animation-delay:80ms] sm:text-5xl">
            Arsip Berita &amp; Informasi
          </h1>
          <p className="mt-3 max-w-2xl animate-rise text-[15px] leading-relaxed text-ink/60 [animation-delay:160ms] sm:text-base">
            Laporan kegiatan latihan, prestasi santri, pengumuman, dan kabar terkini dari PR. Pagar Nusa PP. Darul
            Ma&apos;arif.
          </p>
          <div className="mt-5 flex animate-rise flex-wrap gap-2 [animation-delay:240ms]">
            <Link href="/" className="btn-outline min-h-9 bg-white px-3.5 py-1.5 text-xs">
              <IconLeft width={15} height={15} /> Beranda
            </Link>
            <Link href="/dokumentasi" className="btn-outline min-h-9 bg-white px-3.5 py-1.5 text-xs">
              Dokumentasi Kegiatan <IconArrowRight width={15} height={15} />
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-7 sm:py-10">
        {/* Alat bantu: kategori & pencarian */}
        <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            {["", ...cats].map((c) => (
              <button
                key={c || "semua"}
                onClick={() => {
                  if (c === kategori) return;
                  if (!mencari) setItems(null);
                  setKategori(c);
                }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide transition ${
                  kategori === c
                    ? "border-brand-700 bg-brand-700 text-white shadow-sm"
                    : "border-ink/15 bg-white text-ink/65 hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                {c || "Semua"}
              </button>
            ))}
          </div>
          <label className="relative block md:w-72">
            <span className="sr-only">Cari berita</span>
            <IconSearch width={17} height={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" />
            <input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari judul, penulis…"
              className="input rounded-full bg-white py-2 pr-9 pl-10 text-sm"
            />
            {cari && (
              <button
                onClick={() => setCari("")}
                aria-label="Hapus pencarian"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-ink/40 hover:bg-ink/5 hover:text-ink"
              >
                <IconX width={15} height={15} />
              </button>
            )}
          </label>
        </div>

        {error && <p className="mb-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {!hasil ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-2xl border border-ink/10 bg-white p-3">
                <div className="aspect-[16/10] animate-pulse rounded-xl bg-paper-2" />
                <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-paper-2" />
                <div className="mt-3 h-5 w-5/6 animate-pulse rounded bg-paper-2" />
                <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-paper-2" />
              </div>
            ))}
          </div>
        ) : hasil.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/15 bg-white p-12 text-center">
            <IconNews width={34} height={34} className="mx-auto text-ink/25" />
            <p className="mt-3 text-sm text-ink/55">
              {mencari
                ? `Tidak ada berita yang cocok dengan “${cari.trim()}”.`
                : `Belum ada berita${kategori ? ` pada kategori ${kategori}` : ""}.`}
            </p>
          </div>
        ) : (
          <>
            {mencari && (
              <p className="mb-4 text-sm text-ink/55">
                Ditemukan <b className="text-ink">{hasil.length}</b> berita untuk “{cari.trim()}”.
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {hasil.map((b, i) => (
                <Reveal key={b.id} delay={(i % 3) * 70} className="h-full">
                  <BeritaCard b={b} />
                </Reveal>
              ))}
            </div>
            {!mencari && cursor && (
              <div className="mt-10 text-center">
                <button onClick={more} disabled={loadingMore} className="btn-outline bg-white px-8">
                  {loadingMore && <Spinner />} Muat berita lainnya
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
