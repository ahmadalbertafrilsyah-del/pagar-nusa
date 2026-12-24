"use client";

import { useEffect, useRef } from "react";

type Runner = { destroy: () => void };
type RunnerApi = { mount: (el: HTMLElement, opts?: { sprite?: string; height?: number }) => Runner };

declare global {
  interface Window {
    PesilatRunner?: RunnerApi;
  }
}

const SCRIPT_SRC = "/game/pesilat-runner.js";
let loading: Promise<RunnerApi> | null = null;

/** Memuat mesin permainan (public/game/pesilat-runner.js) sekali saja. */
function loadRunner(): Promise<RunnerApi> {
  if (window.PesilatRunner) return Promise.resolve(window.PesilatRunner);
  if (loading) return loading;
  loading = new Promise<RunnerApi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => (window.PesilatRunner ? resolve(window.PesilatRunner) : reject(new Error("Runner tidak tersedia")));
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(new Error("Gagal memuat permainan"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Permainan lari pesilat (lompati bambu & batu). Spasi / ↑ / ketuk untuk melompat. */
export default function PesilatGame({ height = 230, className = "" }: { height?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let game: Runner | null = null;
    let cancelled = false;
    loadRunner()
      .then((api) => {
        if (cancelled || !ref.current) return;
        game = api.mount(ref.current, { sprite: "/karakter/pesilat.webp", height });
      })
      .catch(() => {
        /* tanpa permainan pun pesan error tetap tampil */
      });
    return () => {
      cancelled = true;
      game?.destroy();
    };
  }, [height]);

  return (
    <div
      ref={ref}
      style={{ minHeight: height }}
      className={`rounded-2xl border border-brand-700/15 bg-[#f7f5ee] shadow-[0_10px_30px_-18px_rgba(13,107,56,0.45)] ${className}`}
    />
  );
}
