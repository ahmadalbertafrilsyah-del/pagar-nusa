/* eslint-disable @next/next/no-img-element -- pas foto dari Cloudinary */
import Image from "next/image";
import type { Ref } from "react";
import { IconCheck, IconUsers } from "@/components/icons";
import type { BlankoKartu } from "@/lib/blanko";
import { FOTO_FIELD_ID, isiKartu, pasFotoUrl } from "@/lib/kta";
import type { FormField, PublicSantri } from "@/lib/types";
import logoPN from "@/public/Logo PN.png";
import logoPNDarma from "@/public/Logo PN Darma.png";
import Barcode from "./Barcode";
import KartuBlanko from "./KartuBlanko";

const STATUS_STYLE: Record<string, string> = {
  Terverifikasi: "bg-brand-700 text-white ring-brand-300/60",
  "Menunggu Verifikasi": "bg-amber-500 text-ink ring-amber-200/70",
  Nonaktif: "bg-slate-600 text-white ring-white/30",
};

/** Kartu tanda pengenal anggota/santri (bukan KTA Nasional). */
export default function KartuAnggota({
  data,
  fields,
  blanko = null,
  barcode = "",
  cardRef,
}: {
  data: PublicSantri;
  fields: FormField[];
  /** Blanko sesuai angkatan; null = desain bawaan */
  blanko?: BlankoKartu | null;
  /** Isi barcode (tautan Cek Data / NIA) */
  barcode?: string;
  /** Elemen yang diekspor ke PDF */
  cardRef?: Ref<HTMLDivElement>;
}) {
  const foto = data.data[FOTO_FIELD_ID] ?? "";
  const isi = isiKartu(fields, data);
  const angkatan = isi.angkatan;
  const asal = isi.asalLatihan;
  const verified = data.status === "Terverifikasi";

  return (
    <figure className={`mx-auto w-full ${blanko ? "max-w-[560px]" : "max-w-[480px]"}`}>
      {/* Ukuran dikunci seperti KTA (ID-1, 85,6 x 54 mm, landscape); isi diskalakan mengikuti lebar kartu */}
      <div className="@container" ref={cardRef}>
        {blanko ? (
          <KartuBlanko
            blanko={blanko}
            isi={isi}
            foto={foto}
            barcode={barcode}
            watermark={verified ? undefined : data.status === "Nonaktif" ? "Nonaktif" : "Belum terverifikasi"}
          />
        ) : (
        <div
          role="group"
          aria-label={`Tanda pengenal anggota ${data.nama}`}
          className="relative isolate flex aspect-[85.6/53.98] flex-col overflow-hidden rounded-[3.6cqw] bg-[#042312] text-white shadow-2xl ring-1 shadow-brand-950/30 ring-black/10"
        >
          {/* Latar: gradien zamrud, sorot emas, kisi geometris, & lambang samar */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-800 via-brand-900 to-[#03190d]" />
          <div className="pointer-events-none absolute -top-[12cqw] -right-[8cqw] -z-10 h-[40cqw] w-[40cqw] rounded-full bg-gold-400/20 blur-3xl" />
          <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.07]">
            <defs>
              <pattern id="kta-geo" width="34" height="34" patternUnits="userSpaceOnUse">
                <path d="M17 3L21 13L31 17L21 21L17 31L13 21L3 17L13 13Z" fill="none" stroke="currentColor" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#kta-geo)" />
          </svg>
          <Image
            src={logoPNDarma}
            alt=""
            sizes="240px"
            className="pointer-events-none absolute -right-[9cqw] -bottom-[10cqw] -z-10 h-[48cqw] w-[48cqw] object-contain opacity-[0.07] grayscale"
          />

          <div className="h-[0.9cqw] shrink-0 bg-gradient-to-r from-brand-400 via-gold-400 to-brand-500" />

          {/* Kepala kartu */}
          <div className="flex shrink-0 items-center gap-[2.6cqw] border-b border-white/10 px-[4.2cqw] py-[2.2cqw]">
            <span className="flex h-[9.5cqw] w-[9.5cqw] shrink-0 items-center justify-center rounded-full bg-white p-[0.8cqw] shadow-md">
              <Image src={logoPN} alt="Logo Pagar Nusa" sizes="48px" className="h-full w-full object-contain" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[1.85cqw] font-bold tracking-[0.14em] text-gold-300 uppercase">Pencak Silat Nahdlatul Ulama</p>
              <p className="text-[4.1cqw] leading-[1.15] font-black tracking-wide">PAGAR NUSA</p>
              <p className="truncate text-[2.45cqw] text-white/70">Pimpinan Rayon PP. Darul Ma&apos;arif</p>
            </div>
            <span className="shrink-0 rounded-[1.2cqw] border border-gold-400/40 bg-gold-400/10 px-[1.8cqw] py-[1cqw] text-center text-[1.85cqw] leading-tight font-extrabold tracking-[0.12em] text-gold-300 uppercase">
              Tanda
              <br />
              Pengenal
            </span>
          </div>

          {/* Isi kartu */}
          <div className="flex min-h-0 flex-1 gap-[3.6cqw] px-[4.2cqw] py-[2.8cqw]">
            <div className="relative aspect-[3/4] h-full shrink-0">
            <div className="h-full w-full overflow-hidden rounded-[1.2cqw] bg-white/10 shadow-lg ring-[0.5cqw] ring-white/80">
              {foto ? (
                <img src={pasFotoUrl(foto, 300)} data-hd={pasFotoUrl(foto, 1200, true)} alt={`Pas foto ${data.nama}`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-[1cqw] bg-gradient-to-b from-white/15 to-white/5 text-white/50">
                  <IconUsers className="h-[6cqw] w-[6cqw]" />
                  <span className="px-[1cqw] text-center text-[1.9cqw] leading-tight font-semibold">Belum ada foto</span>
                </div>
              )}
            </div>
              <span
                className={`absolute -bottom-[1.3cqw] left-1/2 inline-flex -translate-x-1/2 items-center gap-[0.6cqw] rounded-full px-[1.5cqw] py-[0.6cqw] text-[1.6cqw] font-bold tracking-wide whitespace-nowrap uppercase shadow-md ring-1 backdrop-blur-sm ${
                  STATUS_STYLE[data.status] ?? STATUS_STYLE.Nonaktif
                }`}
              >
                {verified && <IconCheck className="h-[2cqw] w-[2cqw]" />}
                {data.status}
              </span>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-[4cqw] gap-y-[1.5cqw]">
                <Item label="Nama Lengkap" value={data.nama} wide strong />
                <Item label="NIA" value={data.nia} wide mono />
                <Item label="Angkatan" value={angkatan || "-"} />
                <Item label="Asal Latihan" value={asal || "-"} />
              </dl>
            </div>
          </div>

          {/* Keterangan + barcode */}
          <div className="flex shrink-0 items-center gap-[3cqw] border-t border-white/10 bg-black/30 px-[4.2cqw] py-[1.4cqw]">
            <p className="min-w-0 flex-1 text-[1.85cqw] leading-snug text-white/65">
              <b className="text-gold-300">Bukan KTA Nasional.</b> Kartu ini merupakan tanda pengenal bahwa yang
              bersangkutan benar-benar Anggota/Santri Pagar Nusa Rayon Darul Ma&apos;arif.
            </p>
            {barcode && (
              <Barcode
                value={barcode}
                label={`Barcode cek data ${data.nama}`}
                className="h-[6cqw] w-[34cqw] shrink-0 rounded-[0.6cqw]"
              />
            )}
          </div>
        </div>
        )}
      </div>

      {!verified && (
        <figcaption className="mt-3 rounded-md bg-amber-50 px-3.5 py-2.5 text-center text-xs text-amber-800">
          {data.status === "Nonaktif"
            ? "Keanggotaan ini sedang tidak aktif."
            : "Data masih menunggu verifikasi pengurus. Tanda pengenal berlaku setelah terverifikasi."}
        </figcaption>
      )}
    </figure>
  );
}

function Item({
  label,
  value,
  wide,
  strong,
  mono,
}: {
  label: string;
  value: string;
  wide?: boolean;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-[1.75cqw] font-bold tracking-[0.12em] text-gold-300/90 uppercase">{label}</dt>
      <dd
        className={`mt-[0.3cqw] break-words text-white ${
          strong
            ? "line-clamp-2 text-[3.4cqw] leading-tight font-extrabold uppercase"
            : mono
              ? "truncate text-[3.1cqw] leading-tight font-bold tracking-[0.12em] tabular-nums"
              : "line-clamp-2 text-[2.6cqw] leading-snug font-semibold"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
