"use client";

import { listPublishedBerita } from "@/lib/content";
import { createCachedStore, useCachedStore } from "@/lib/cached-store";
import type { Berita } from "@/lib/types";

const store = createCachedStore<Berita[]>(
  () => listPublishedBerita({ pageSize: 8 }).then((r) => r.items),
  () => [],
);

export function clearLatestBeritaCache() {
  store.clear();
}

/** 8 berita terbit terbaru, di-cache selama sesi (dipakai header & beranda). */
export function useLatestBerita() {
  return useCachedStore(store, []).value;
}
