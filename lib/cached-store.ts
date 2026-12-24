"use client";

import { useSyncExternalStore } from "react";
import { isFirebaseConfigured } from "./firebase";

type Snapshot<T> = { value: T | null; error: string | null };

export type CachedStore<T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => Snapshot<T>;
  /** Kosongkan cache; komponen yang sedang tampil otomatis memuat ulang data terbaru. */
  clear: () => void;
};

const SERVER_SNAPSHOT: Snapshot<never> = { value: null, error: null };
const getServerSnapshot = () => SERVER_SNAPSHOT;

/**
 * Cache data Firestore selama sesi, dibagi antar komponen (header, beranda, dll.).
 * Dipakai lewat `useCachedStore` agar render pertama di browser sama dengan HTML server
 * (mencegah hydration mismatch), lalu langsung beralih ke data cache bila sudah ada.
 */
export function createCachedStore<T>(
  load: () => Promise<T>,
  onError: (e: unknown) => T | null = () => null,
): CachedStore<T> {
  let snap: Snapshot<T> = { value: null, error: null };
  let pending = false;
  let generation = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const ensure = () => {
    if (!isFirebaseConfigured || pending || snap.value !== null) return;
    pending = true;
    const gen = generation;
    load()
      .then((value) => {
        if (gen === generation) snap = { value, error: null };
      })
      .catch((e: unknown) => {
        if (gen === generation) snap = { value: onError(e), error: e instanceof Error ? e.message : String(e) };
      })
      .finally(() => {
        if (gen !== generation) return;
        pending = false;
        emit();
      });
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      ensure();
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snap,
    clear() {
      generation++;
      pending = false;
      snap = { value: null, error: null };
      emit();
      if (listeners.size) ensure();
    },
  };
}

/** Membaca store; bila Firebase tidak dikonfigurasi, `fallback` dipakai di server & browser. */
export function useCachedStore<T>(store: CachedStore<T>, fallback: T | null = null): Snapshot<T> {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot as () => Snapshot<T>);
  return isFirebaseConfigured ? snap : { value: fallback, error: null };
}
