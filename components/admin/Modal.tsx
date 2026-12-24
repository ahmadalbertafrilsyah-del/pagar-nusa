"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@/components/icons";

export default function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
  narrow,
}: {
  wide?: boolean;
  /** Modal ramping untuk formulir pendek */
  narrow?: boolean;
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  // Dirender ke <body> agar `position: fixed` selalu relatif ke layar,
  // tidak terpengaruh induk yang memakai transform/animasi (mis. template halaman).
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative flex max-h-[94dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-h-[90dvh] ${wide ? "sm:max-w-4xl" : narrow ? "sm:max-w-lg" : "sm:max-w-2xl"} sm:rounded-lg`}>
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
          <h2 className="truncate text-base font-bold text-ink">{title}</h2>
          <button onClick={onClose} className="btn-ghost min-h-9 px-2" aria-label="Tutup">
            <IconX />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="pb-safe border-t border-ink/10 px-5 pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
