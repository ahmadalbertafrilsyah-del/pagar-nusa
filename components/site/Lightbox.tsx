"use client";

/* eslint-disable @next/next/no-img-element -- foto dari Firestore */
import { useEffect, useRef } from "react";
import { IconLeft, IconRight, IconX } from "@/components/icons";
import type { Foto } from "@/lib/types";

export default function Lightbox({
  fotos,
  index,
  onChange,
  onClose,
}: {
  fotos: Foto[];
  index: number;
  onChange: (i: number) => void;
  onClose: () => void;
}) {
  const touchX = useRef<number | null>(null);
  const prev = () => onChange((index - 1 + fotos.length) % fotos.length);
  const next = () => onChange((index + 1) % fotos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onChange((index - 1 + fotos.length) % fotos.length);
      if (e.key === "ArrowRight") onChange((index + 1) % fotos.length);
    };
    document.addEventListener("keydown", onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = o;
    };
  }, [index, fotos.length, onChange, onClose]);

  const f = fotos[index];
  if (!f) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black/95 text-white backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Galeri foto"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-base font-semibold">
          {index + 1} <span className="text-white/40">/ {fotos.length}</span>
        </span>
        <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-white/10" aria-label="Tutup">
          <IconX />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
        <img key={f.id} src={f.src} alt={f.caption || `Foto ${index + 1}`} className="animate-fade max-h-full max-w-full object-contain" />
        {fotos.length > 1 && (
          <>
            <button onClick={prev} className="absolute left-2 hidden h-12 w-12 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 sm:flex" aria-label="Sebelumnya">
              <IconLeft />
            </button>
            <button onClick={next} className="absolute right-2 hidden h-12 w-12 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 sm:flex" aria-label="Berikutnya">
              <IconRight />
            </button>
          </>
        )}
      </div>
      <div className="pb-safe min-h-16 px-4 pt-3 text-center text-sm text-white/75">
        {f.caption}
        {fotos.length > 1 && <p className="mt-1 text-xs text-white/35 sm:hidden">Geser untuk foto lain</p>}
      </div>
    </div>
  );
}
