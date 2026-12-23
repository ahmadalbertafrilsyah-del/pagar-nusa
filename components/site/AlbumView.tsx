"use client";

/* eslint-disable @next/next/no-img-element -- foto dari Firestore */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { IconCalendar, IconImage, IconLeft, IconPin, Spinner } from "@/components/icons";
import { formatTanggal, getKegiatan, listFoto } from "@/lib/content";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { Foto, Kegiatan } from "@/lib/types";
import Lightbox from "./Lightbox";
import Reveal from "./Reveal";

export default function AlbumView() {
  const { id } = useParams<{ id: string }>();
  const [k, setK] = useState<Kegiatan | null | undefined>(undefined);
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [error, setError] = useState<string | null>(isFirebaseConfigured ? null : "Firebase belum dikonfigurasi.");
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    Promise.all([getKegiatan(id), listFoto(id)])
      .then(([kg, fs]) => {
        if (!active) return;
        setK(kg);
        setFotos(fs);
        if (kg) document.title = `${kg.judul} | Dokumentasi Pagar Nusa`;
      })
      .catch((e) => active && setError(firebaseErrorMessage(e)));
    return () => {
      active = false;
    };
  }, [id]);

  const close = useCallback(() => setOpen(null), []);

  if (error || k === null) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold">{error ? "Gagal memuat album" : "Album tidak ditemukan"}</h1>
        {error && <p className="mt-2 text-sm text-ink/60">{error}</p>}
        <Link href="/dokumentasi" className="btn-primary mt-6">
          <IconLeft width={18} height={18} /> Kembali ke dokumentasi
        </Link>
      </div>
    );
  }
  if (k === undefined) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
        <Spinner /> Memuat album…
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-ink/10 bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink/55">
            <Link href="/" className="hover:text-brand-700">Beranda</Link>
            <span>/</span>
            <Link href="/dokumentasi" className="hover:text-brand-700">Dokumentasi</Link>
          </nav>
          <h1 className="mt-2 text-2xl leading-tight font-bold text-ink sm:text-3xl">{k.judul}</h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink/65">
            {k.tanggal && (
              <span className="flex items-center gap-1.5"><IconCalendar width={16} height={16} className="text-brand-700" />{formatTanggal(k.tanggal)}</span>
            )}
            {k.lokasi && (
              <span className="flex items-center gap-1.5"><IconPin width={16} height={16} className="text-brand-700" />{k.lokasi}</span>
            )}
            <span className="flex items-center gap-1.5"><IconImage width={16} height={16} className="text-brand-700" />{k.jumlahFoto} foto</span>
          </div>
          {k.deskripsi && <p className="mt-3 max-w-3xl text-[15px] leading-relaxed whitespace-pre-line text-ink/75">{k.deskripsi}</p>}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {!fotos ? (
          <div className="flex items-center justify-center gap-2 p-10 text-ink/50"><Spinner /> Memuat foto…</div>
        ) : fotos.length === 0 ? (
          <p className="rounded-md bg-paper p-10 text-center text-sm text-ink/55">Album ini belum memiliki foto.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {fotos.map((f, i) => (
              <Reveal key={f.id} delay={(i % 4) * 40}>
                <button onClick={() => setOpen(i)} className="group block w-full text-left">
                  <span className="relative block aspect-square overflow-hidden rounded-md bg-paper-2">
                    <img
                      src={f.src}
                      alt={f.caption || `Foto ${i + 1} ${k.judul}`}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </span>
                  {f.caption && <span className="mt-1.5 line-clamp-2 block text-xs text-ink/65">{f.caption}</span>}
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {open !== null && fotos && <Lightbox fotos={fotos} index={open} onChange={setOpen} onClose={close} />}
    </>
  );
}
