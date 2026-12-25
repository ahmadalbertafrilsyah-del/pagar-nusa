"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { IconRefresh } from "@/components/icons";
import { encodeCode128 } from "@/components/public/Barcode";
import KartuBlanko, { boxStyle } from "@/components/public/KartuBlanko";
import {
  defaultElemen,
  ELEMEN_INFO,
  ELEMEN_KEYS,
  ELEMEN_PERSEGI,
  RASIO_KARTU,
  type BlankoKartu,
  type ElemenKartu,
  type ElemenKey,
  type RataTeks,
} from "@/lib/blanko";
import type { IsiKartu } from "@/lib/kta";

const MIN = 1.5;
const KARTU_MM = 85.6;

type Mode = "move" | "nw" | "ne" | "sw" | "se";
type Drag = { key: ElemenKey; mode: Mode; sx: number; sy: number; cw: number; ch: number; o: ElemenKartu };

/** Kunci kotak persegi fisik (tinggi% = lebar% x rasio kartu), sisi berlawanan dari titik tarik tetap diam. */
function persegi(o: ElemenKartu, p: Partial<ElemenKartu>, mode: Mode | "h"): Partial<ElemenKartu> {
  const x = p.x ?? o.x;
  const right = o.x + o.w;
  const bottom = o.y + o.h;
  const tarikKiri = mode === "nw" || mode === "sw";
  const tarikAtas = mode === "nw" || mode === "ne";
  let w = mode === "h" ? (p.h ?? o.h) / RASIO_KARTU : (p.w ?? o.w);
  const maxW = Math.min(tarikKiri ? right : 100 - x, (tarikAtas ? bottom : 100 - o.y) / RASIO_KARTU);
  w = clamp(w, MIN, maxW);
  const h = w * RASIO_KARTU;
  return {
    x: r2(tarikKiri ? right - w : x),
    y: r2(tarikAtas ? bottom - h : o.y),
    w: r2(w),
    h: r2(h),
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

function hitung(d: Drag, cx: number, cy: number): Partial<ElemenKartu> {
  const dx = ((cx - d.sx) / d.cw) * 100;
  const dy = ((cy - d.sy) / d.ch) * 100;
  const { x, y, w, h } = d.o;
  if (d.mode === "move") return { x: r2(clamp(x + dx, 0, 100 - w)), y: r2(clamp(y + dy, 0, 100 - h)) };
  const out: Partial<ElemenKartu> = {};
  if (d.mode === "se" || d.mode === "ne") out.w = r2(clamp(w + dx, MIN, 100 - x));
  if (d.mode === "se" || d.mode === "sw") out.h = r2(clamp(h + dy, MIN, 100 - y));
  if (d.mode === "nw" || d.mode === "sw") {
    const nx = clamp(x + dx, 0, x + w - MIN);
    out.x = r2(nx);
    out.w = r2(x + w - nx);
  }
  if (d.mode === "nw" || d.mode === "ne") {
    const ny = clamp(y + dy, 0, y + h - MIN);
    out.y = r2(ny);
    out.h = r2(y + h - ny);
  }
  return out;
}

/** Editor tata letak: geser & ubah ukuran kotak isian di atas gambar blanko. */
export default function BlankoEditor({
  blanko,
  isi,
  barcode,
  onElemen,
}: {
  blanko: BlankoKartu;
  /** Contoh isian untuk pratinjau */
  isi: IsiKartu;
  barcode: string;
  onElemen: (key: ElemenKey, patch: Partial<ElemenKartu>) => void;
}) {
  const [sel, setSel] = useState<ElemenKey | null>("nia");
  const [drag, setDrag] = useState<Drag | null>(null);
  const onElemenRef = useRef(onElemen);
  useEffect(() => {
    onElemenRef.current = onElemen;
  });

  useEffect(() => {
    if (!drag) return;
    const move = (e: globalThis.PointerEvent) => {
      const p = hitung(drag, e.clientX, e.clientY);
      onElemenRef.current(
        drag.key,
        drag.mode !== "move" && ELEMEN_PERSEGI.includes(drag.key) ? persegi(drag.o, p, drag.mode) : p,
      );
    };
    const up = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag]);

  const dragging = drag !== null;

  const start = (e: PointerEvent<HTMLElement>, key: ElemenKey, mode: Mode) => {
    const canvas = e.currentTarget.closest<HTMLElement>("[data-kanvas]");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    e.preventDefault();
    e.stopPropagation();
    setSel(key);
    canvas.focus({ preventScroll: true });
    setDrag({ key, mode, sx: e.clientX, sy: e.clientY, cw: rect.width, ch: rect.height, o: { ...blanko.elemen[key] } });
  };

  const onKey = (e: KeyboardEvent) => {
    if (!sel) return;
    const step = e.shiftKey ? 1 : 0.2;
    const el = blanko.elemen[sel];
    const map: Record<string, Partial<ElemenKartu>> = {
      ArrowLeft: { x: r2(clamp(el.x - step, 0, 100 - el.w)) },
      ArrowRight: { x: r2(clamp(el.x + step, 0, 100 - el.w)) },
      ArrowUp: { y: r2(clamp(el.y - step, 0, 100 - el.h)) },
      ArrowDown: { y: r2(clamp(el.y + step, 0, 100 - el.h)) },
    };
    if (map[e.key]) {
      e.preventDefault();
      onElemen(sel, map[e.key]);
    } else if (e.key === "Escape") setSel(null);
  };

  const cur = sel ? blanko.elemen[sel] : null;
  const info = sel ? ELEMEN_INFO[sel] : null;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_272px]">
      <div className="min-w-0">
        {/* Kanvas */}
        <div
          data-kanvas
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={() => setSel(null)}
          aria-label="Kanvas tata letak blanko. Pilih kotak lalu geser dengan mouse atau tombol panah."
          className={`@container relative rounded-[3.2cqw] outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-4 ${
            dragging ? "cursor-grabbing select-none" : ""
          }`}
        >
          <KartuBlanko blanko={blanko} isi={isi} foto="" barcode={barcode} placeholder />

          <div className="absolute inset-0">
            {ELEMEN_KEYS.filter((k) => blanko.elemen[k].tampil).map((k) => {
              const e = blanko.elemen[k];
              const active = sel === k;
              return (
                <div
                  key={k}
                  onPointerDown={(ev) => start(ev, k, "move")}
                  style={{ ...boxStyle(e), touchAction: "none" }}
                  className={`group absolute ${dragging && active ? "cursor-grabbing" : "cursor-grab"} ${
                    active
                      ? "z-10 bg-brand-500/10 outline-2 outline-brand-600"
                      : "outline-1 outline-sky-600/60 outline-dashed hover:bg-sky-500/10 hover:outline-sky-600"
                  }`}
                >
                  <span
                    className={`pointer-events-none absolute bottom-full left-0 mb-0.5 rounded-sm px-1 py-px text-[10px] leading-tight font-semibold whitespace-nowrap ${
                      active ? "bg-brand-600 text-white" : "bg-sky-600/85 text-white opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {ELEMEN_INFO[k].label}
                  </span>
                  {active &&
                    (["nw", "ne", "sw", "se"] as const).map((m) => (
                      <span
                        key={m}
                        onPointerDown={(ev) => start(ev, k, m)}
                        style={{ touchAction: "none" }}
                        className={`absolute h-3 w-3 rounded-full border-2 border-brand-600 bg-white shadow ${
                          m[0] === "n" ? "-top-1.5" : "-bottom-1.5"
                        } ${m[1] === "w" ? "-left-1.5" : "-right-1.5"} ${
                          m === "nw" || m === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"
                        }`}
                      />
                    ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Daftar elemen */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {ELEMEN_KEYS.map((k) => {
            const on = blanko.elemen[k].tampil;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSel(k)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-medium transition ${
                  sel === k
                    ? "border-brand-700 bg-brand-700 text-white"
                    : on
                      ? "border-ink/15 bg-white text-ink/75 hover:border-ink/30"
                      : "border-dashed border-ink/20 bg-transparent text-ink/40 line-through hover:text-ink/60"
                }`}
              >
                {ELEMEN_INFO[k].label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12.5px] text-ink/50">
          Seret kotak untuk memindahkan, tarik titik sudut untuk mengubah ukuran. Tombol panah menggeser halus
          (Shift + panah lebih jauh).
        </p>
      </div>

      {/* Panel properti */}
      <aside className="rounded-lg border border-ink/10 bg-paper/50 p-4">
        {!sel || !cur || !info ? (
          <p className="text-[13px] text-ink/50">Pilih kotak pada kartu untuk mengatur posisi &amp; tampilannya.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-[15px] font-semibold text-ink">{info.label}</p>
              <p className="text-[12.5px] text-ink/50">{info.ket}</p>
            </div>

            <label className="flex cursor-pointer items-center justify-between text-[13px] font-medium text-ink/75">
              Tampilkan di kartu
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-700"
                checked={cur.tampil}
                onChange={(e) => onElemen(sel, { tampil: e.target.checked })}
              />
            </label>

            {info.tipe === "teks" && (
              <>
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px] text-ink/60">
                    <span>Ukuran huruf</span>
                    <span className="tabular-nums">{cur.ukuran.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    step={0.05}
                    value={cur.ukuran}
                    onChange={(e) => onElemen(sel, { ukuran: Number(e.target.value) })}
                    className="w-full accent-brand-700"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Seg on={cur.tebal} onClick={() => onElemen(sel, { tebal: !cur.tebal })}>
                    <b>B</b> Tebal
                  </Seg>
                  <Seg on={cur.kapital} onClick={() => onElemen(sel, { kapital: !cur.kapital })}>
                    AA Kapital
                  </Seg>
                </div>
                <label className="flex items-center justify-between text-[13px] text-ink/70">
                  Warna teks
                  <input
                    type="color"
                    value={cur.warna}
                    onChange={(e) => onElemen(sel, { warna: e.target.value })}
                    className="h-8 w-12 cursor-pointer rounded border border-ink/15 bg-white p-0.5"
                  />
                </label>
              </>
            )}

            {ELEMEN_PERSEGI.includes(sel) && (
              <p className="rounded-md bg-white px-3 py-2 text-[12.5px] text-ink/55 ring-1 ring-ink/10">
                Ukuran dikunci persegi 1:1 — lebar &amp; tinggi berubah bersamaan.
              </p>
            )}

            {(info.tipe === "teks" || info.tipe === "ttd") && (
              <div>
                <p className="mb-1 text-[12.5px] text-ink/60">Perataan</p>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ["left", "Kiri"],
                      ["center", "Tengah"],
                      ["right", "Kanan"],
                    ] as [RataTeks, string][]
                  ).map(([v, l]) => (
                    <Seg key={v} on={cur.rata === v} onClick={() => onElemen(sel, { rata: v })}>
                      {l}
                    </Seg>
                  ))}
                </div>
              </div>
            )}

            {info.tipe === "barcode" && <KerapatanBarcode value={barcode} lebarPersen={cur.w} />}

            <div>
              <p className="mb-1 text-[12.5px] text-ink/60">Posisi &amp; ukuran (% kartu)</p>
              <div className="grid grid-cols-4 gap-1.5">
                {(["x", "y", "w", "h"] as const).map((f) => (
                  <label key={f} className="text-center text-[11px] font-medium text-ink/45 uppercase">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={100}
                      value={cur[f]}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v)) return;
                        const p = { [f]: clamp(v, f === "w" || f === "h" ? MIN : 0, 100) };
                        onElemen(
                          sel,
                          ELEMEN_PERSEGI.includes(sel) && (f === "w" || f === "h") ? persegi(cur, p, f === "h" ? "h" : "se") : p,
                        );
                      }}
                      className="mb-0.5 w-full rounded-md border border-ink/15 bg-white px-1.5 py-1 text-center text-[12.5px] text-ink tabular-nums outline-none focus:border-brand-600"
                    />
                    {f === "w" ? "Lebar" : f === "h" ? "Tinggi" : f}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onElemen(sel, defaultElemen()[sel])}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink/55 hover:text-ink"
            >
              <IconRefresh width={14} height={14} /> Kembalikan ke posisi awal
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Seg({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium transition ${
        on ? "border-brand-700 bg-brand-700 text-white" : "border-ink/15 bg-white text-ink/70 hover:border-ink/30"
      }`}
    >
      {children}
    </button>
  );
}

/** Perkiraan lebar garis tertipis saat dicetak seukuran KTA. */
function KerapatanBarcode({ value, lebarPersen }: { value: string; lebarPersen: number }) {
  const bits = encodeCode128(value);
  if (!bits) return null;
  const mm = ((lebarPersen / 100) * KARTU_MM) / (bits.length + 20);
  const level = mm >= 0.25 ? "baik" : mm >= 0.17 ? "cukup" : "rapat";
  const style = {
    baik: "bg-brand-50 text-brand-800",
    cukup: "bg-amber-50 text-amber-800",
    rapat: "bg-red-50 text-red-700",
  }[level];
  return (
    <div className={`rounded-md px-3 py-2 text-[12.5px] leading-snug ${style}`}>
      Garis tertipis ±{mm.toFixed(2).replace(".", ",")} mm saat dicetak.{" "}
      {level === "baik"
        ? "Mudah dipindai."
        : level === "cukup"
          ? "Masih bisa dipindai; lebarkan kotak bila memungkinkan."
          : "Terlalu rapat, sulit dipindai HP. Lebarkan kotak atau ubah isi barcode menjadi NIA saja."}
    </div>
  );
}
