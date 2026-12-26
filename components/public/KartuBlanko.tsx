"use client";

/* eslint-disable @next/next/no-img-element -- blanko, pas foto & TTD dari Cloudinary (harus bisa diekspor ke PDF) */
import { Arimo } from "next/font/google";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { ELEMEN_INFO, ELEMEN_KEYS, type BlankoKartu, type ElemenKartu, type ElemenKey } from "@/lib/blanko";
import { cloudinaryHd, cloudinaryThumb } from "@/lib/cloudinary";
import { pasFotoUrl, type IsiKartu } from "@/lib/kta";
import Barcode from "./Barcode";

/** Arimo: cadangan Arial dengan ukuran huruf identik, untuk perangkat tanpa Arial (mis. Android). */
const arimo = Arimo({ subsets: ["latin"], display: "swap" });
const FONT_KARTU = `Arial, ${arimo.style.fontFamily}, Helvetica, sans-serif`;

/** Posisi elemen dalam persen kartu. */
export function boxStyle(e: Pick<ElemenKartu, "x" | "y" | "w" | "h">): CSSProperties {
  return { left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, height: `${e.h}%` };
}

const JUSTIFY = { left: "flex-start", center: "center", right: "flex-end" } as const;

/** Teks isian kartu untuk tiap elemen. */
export function teksElemen(k: ElemenKey, isi: IsiKartu, blanko: BlankoKartu): string {
  switch (k) {
    case "nia":
    case "nama":
    case "ttl":
    case "alamat":
    case "angkatan":
    case "tanggal":
      return isi[k];
    case "namaKetua":
      return blanko.namaKetua;
    case "niaKetua":
      return blanko.niaKetua;
    default:
      return "";
  }
}

/**
 * Kartu di atas gambar blanko; tiap isian diletakkan sesuai posisi yang diatur admin.
 * Harus berada di dalam elemen `@container` selebar kartu (ukuran huruf memakai cqw).
 */
export default function KartuBlanko({
  blanko,
  isi,
  foto,
  barcode,
  watermark,
  placeholder,
}: {
  blanko: BlankoKartu;
  isi: IsiKartu;
  foto: string;
  /** Isi barcode (tautan Cek Data / NIA) */
  barcode: string;
  /** Tulisan miring transparan, mis. untuk anggota yang belum terverifikasi */
  watermark?: string;
  /** Tampilkan contoh isian bila kosong (dipakai editor) */
  placeholder?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={`Kartu anggota ${isi.nama}`}
      className="relative isolate aspect-[85.6/53.98] overflow-hidden rounded-[3.2cqw] bg-white shadow-2xl ring-1 shadow-brand-950/25 ring-black/10"
      style={{ fontFamily: FONT_KARTU }}
    >
      {blanko.gambar && (
        <img
          src={cloudinaryThumb(blanko.gambar, 2000)}
          data-hd={cloudinaryHd(blanko.gambar, 4200)}
          alt=""
          crossOrigin="anonymous"
          draggable={false}
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-fill select-none"
        />
      )}

      {ELEMEN_KEYS.map((k) => {
        const e = blanko.elemen[k];
        if (!e.tampil) return null;
        const tipe = ELEMEN_INFO[k].tipe;

        if (tipe === "foto") {
          if (!foto && !placeholder) return null;
          return (
            <div key={k} className="absolute overflow-hidden" style={boxStyle(e)}>
              {foto ? (
                <img
                  src={pasFotoUrl(foto, 400)}
                  data-hd={pasFotoUrl(foto, 1200, true)}
                  alt={`Pas foto ${isi.nama}`}
                  crossOrigin="anonymous"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-ink/10 text-[2cqw] font-semibold text-ink/45">
                  Pas foto
                </div>
              )}
            </div>
          );
        }

        if (tipe === "ttd") {
          if (!blanko.ttd && !placeholder) return null;
          return (
            <div key={k} className="absolute flex items-center" style={{ ...boxStyle(e), justifyContent: JUSTIFY[e.rata] }}>
              {blanko.ttd ? (
                <img
                  src={cloudinaryThumb(blanko.ttd, 800)}
                  data-hd={cloudinaryHd(blanko.ttd, 1600, true)}
                  alt="Tanda tangan ketua"
                  crossOrigin="anonymous"
                  draggable={false}
                  className="h-full w-full object-contain"
                  style={{ objectPosition: e.rata }}
                />
              ) : (
                <span className="text-[2cqw] text-ink/35 italic">tanda tangan</span>
              )}
            </div>
          );
        }

        if (tipe === "stempel") {
          if (!blanko.stempel && !placeholder) return null;
          return (
            <div key={k} className="absolute flex items-center justify-center" style={boxStyle(e)}>
              {blanko.stempel ? (
                <img
                  src={cloudinaryThumb(blanko.stempel, 600)}
                  data-hd={cloudinaryHd(blanko.stempel, 1200, true)}
                  alt="Stempel"
                  crossOrigin="anonymous"
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-full border-[0.3cqw] border-dashed border-ink/30 text-[1.8cqw] text-ink/40 italic">
                  stempel
                </span>
              )}
            </div>
          );
        }

        if (tipe === "barcode") {
          if (!barcode) return null;
          return <Barcode key={k} value={barcode} label={`Barcode cek data ${isi.nama}`} className="absolute" style={boxStyle(e)} />;
        }

        const text = teksElemen(k, isi, blanko) || (placeholder ? ELEMEN_INFO[k].label : "");
        if (!text) return null;
        return <TeksPas key={k} e={e} text={text} />;
      })}

      {watermark && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="-rotate-12 rounded-[1cqw] border-[0.5cqw] border-red-600/45 px-[2cqw] py-[0.6cqw] text-[5cqw] font-black tracking-wider text-red-600/45 uppercase">
            {watermark}
          </span>
        </div>
      )}
    </div>
  );
}

/** Teks yang otomatis mengecil (maks. 45%) agar muat di kotaknya, tanpa terpotong. */
function TeksPas({ e, text }: { e: ElemenKartu; text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const span = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const b = box.current;
    const sp = span.current;
    if (!b || !sp) return;
    const fit = () => {
      let scale = 1;
      sp.style.fontSize = `${e.ukuran}cqw`;
      while (scale > 0.45 && (sp.scrollHeight > b.clientHeight + 0.5 || sp.scrollWidth > b.clientWidth + 0.5)) {
        scale -= 0.04;
        sp.style.fontSize = `${e.ukuran * scale}cqw`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    return () => ro.disconnect();
  }, [text, e.ukuran, e.w, e.h, e.tebal, e.kapital]);

  return (
    <div
      ref={box}
      className="absolute flex items-center overflow-hidden"
      style={{
        ...boxStyle(e),
        justifyContent: JUSTIFY[e.rata],
        color: e.warna,
        fontWeight: e.tebal ? 700 : 400,
        textTransform: e.kapital ? "uppercase" : undefined,
        textAlign: e.rata,
        lineHeight: 1.15,
      }}
    >
      <span ref={span} className="max-w-full break-words" style={{ fontSize: `${e.ukuran}cqw` }}>
        {text}
      </span>
    </div>
  );
}
