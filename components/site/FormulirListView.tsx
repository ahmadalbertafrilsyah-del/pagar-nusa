"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight, IconCalendar, IconForm, IconPin, IconSearch, IconUsers } from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { listFormulirPublik, ringkasBiaya } from "@/lib/formulir";
import { useSiteSettings } from "@/lib/hooks";
import type { Formulir } from "@/lib/types";
import Cover from "./Cover";
import Reveal from "./Reveal";

export function FormulirCard({ f }: { f: Formulir }) {
  return (
    <Link
      href={`/formulir/${f.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_40px_-18px_rgb(13_107_56/0.35)]"
    >
      <div className="relative">
        <Cover src={f.cover} alt={f.judul} className="aspect-[16/9]" />
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase shadow-sm ${
            f.buka ? "bg-brand-700 text-white" : "bg-ink/75 text-white"
          }`}
        >
          {f.buka && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold-300" />}
          {f.buka ? "Dibuka" : "Ditutup"}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-brand-800 uppercase shadow-sm">
          {ringkasBiaya(f)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-serif text-lg leading-snug font-bold text-ink group-hover:text-brand-700">{f.judul}</h3>
        <div className="mt-2 mb-4 space-y-1 text-xs text-ink/55">
          {f.waktu && (
            <p className="flex items-center gap-1.5"><IconCalendar width={13} height={13} className="shrink-0 text-brand-600" /> {f.waktu}</p>
          )}
          {f.lokasi && (
            <p className="flex items-center gap-1.5"><IconPin width={13} height={13} className="shrink-0 text-brand-600" /> {f.lokasi}</p>
          )}
        </div>
        <span className="mt-auto flex items-center justify-between border-t border-ink/10 pt-3 text-sm font-bold text-brand-700">
          {f.buka ? "Daftar sekarang" : "Lihat informasi"}
          <IconArrowRight width={18} height={18} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

export default function FormulirListView() {
  const { settings } = useSiteSettings();
  const [items, setItems] = useState<Formulir[] | null>(isFirebaseConfigured ? null : []);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    listFormulirPublik()
      .then((r) => active && setItems(r))
      .catch((e) => {
        if (!active) return;
        setError(firebaseErrorMessage(e));
        setItems([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const buka = (items ?? []).filter((f) => f.buka);
  const tutup = (items ?? []).filter((f) => !f.buka);

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:py-10">
      {/* Pendataan anggota */}
      <Reveal>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900 p-5 text-white shadow-lg sm:p-7">
          <div className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-brand-400/30 blur-3xl" />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <IconUsers width={24} height={24} />
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-gold-300 uppercase">Formulir Tetap</p>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">Pendataan Anggota</h2>
                <p className="mt-1 max-w-xl text-sm text-white/75">
                  Daftarkan data keanggotaan Anda. Setelah diverifikasi, data dapat dicek kapan saja melalui NIA.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
              {settings?.formOpen === false ? (
                <span className="rounded-md bg-white/10 px-4 py-2.5 text-center text-sm font-semibold text-white/80">Sedang ditutup</span>
              ) : (
                <Link href="/formulir/anggota" className="btn-gold">
                  Isi Pendataan <IconArrowRight width={18} height={18} />
                </Link>
              )}
              <Link href="/cek-data" className="btn rounded-md border border-white/30 text-white hover:bg-white/10">
                <IconSearch width={17} height={17} /> Cek Data
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      <div className="mt-10">
        <div className="mb-5 flex items-end justify-between border-b border-ink/15">
          <h2 className="section-title">Pendaftaran Kegiatan</h2>
        </div>
        {error && <p className="mb-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {!items ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
                <div className="aspect-[16/9] animate-pulse bg-paper-2" />
                <div className="space-y-2 p-4">
                  <div className="h-5 w-4/5 animate-pulse rounded bg-paper-2" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-paper-2" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/15 bg-white p-10 text-center">
            <IconForm width={32} height={32} className="mx-auto text-ink/25" />
            <p className="mt-3 text-sm text-ink/55">Belum ada pendaftaran kegiatan yang dibuka saat ini.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {buka.map((f, i) => (
                <Reveal key={f.id} delay={(i % 3) * 70} className="h-full">
                  <FormulirCard f={f} />
                </Reveal>
              ))}
            </div>
            {tutup.length > 0 && (
              <>
                <p className="mt-10 mb-4 text-xs font-bold tracking-[0.14em] text-ink/40 uppercase">Pendaftaran yang sudah ditutup</p>
                <div className="grid gap-5 opacity-80 sm:grid-cols-2 lg:grid-cols-3">
                  {tutup.map((f) => (
                    <FormulirCard key={f.id} f={f} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
