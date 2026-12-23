"use client";

import { useEffect, useMemo, useState } from "react";
import { listKegiatan } from "@/lib/content";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { Kegiatan } from "@/lib/types";
import AlbumCard from "./AlbumCard";
import Reveal from "./Reveal";

export default function DokumentasiListView() {
  const [items, setItems] = useState<Kegiatan[] | null>(isFirebaseConfigured ? null : []);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    listKegiatan()
      .then(setItems)
      .catch((e) => {
        setError(firebaseErrorMessage(e));
        setItems([]);
      });
  }, []);

  const byYear = useMemo(() => {
    const map = new Map<string, Kegiatan[]>();
    for (const k of items ?? []) {
      const y = k.tanggal.slice(0, 4) || "-";
      map.set(y, [...(map.get(y) ?? []), k]);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {error && <p className="mb-6 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!items ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-md bg-paper-2" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-md bg-paper p-10 text-center text-sm text-ink/55">
          Belum ada dokumentasi kegiatan.
        </p>
      ) : (
        <div className="space-y-10">
          {byYear.map(([year, list]) => (
            <section key={year}>
              <div className="mb-5 flex items-end justify-between border-b border-ink/15">
                <h2 className="section-title">Tahun {year}</h2>
                <span className="pb-2 text-xs font-semibold text-ink/50">{list.length} album</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-4">
                {list.map((k, i) => (
                  <Reveal key={k.id} delay={(i % 4) * 50}>
                    <AlbumCard k={k} />
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
