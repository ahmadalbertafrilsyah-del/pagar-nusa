"use client";

import { useEffect, useState } from "react";
import { listPublishedBerita } from "@/lib/content";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { Berita } from "@/lib/types";

let cache: Berita[] | null = null;
let pending: Promise<Berita[]> | null = null;

export function clearLatestBeritaCache() {
  cache = null;
  pending = null;
}

/** 8 berita terbit terbaru, di-cache selama sesi (dipakai header & beranda). */
export function useLatestBerita() {
  const [items, setItems] = useState<Berita[] | null>(cache ?? (isFirebaseConfigured ? null : []));
  useEffect(() => {
    if (cache || !isFirebaseConfigured) return;
    pending ??= listPublishedBerita({ pageSize: 8 })
      .then((r) => (cache = r.items))
      .catch(() => (cache = []));
    let active = true;
    pending.then((r) => active && setItems(r));
    return () => {
      active = false;
    };
  }, []);
  return items;
}
