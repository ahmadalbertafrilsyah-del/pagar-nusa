"use client";

/* eslint-disable @next/next/no-img-element -- foto dari Cloudinary / Firestore */
import Image from "next/image";
import Link from "next/link";
import { Spinner } from "@/components/icons";
import { cloudinaryThumb } from "@/lib/cloudinary";
import { useSiteSettings, useStrukturPengurus } from "@/lib/hooks";
import type { AnggotaPengurus, BagianPengurus } from "@/lib/types";
import logoPNDarma from "@/public/Logo PN Darma.png";
import { SectionHead } from "./PageHero";
import Reveal from "./Reveal";
import { waLink } from "./social";

export default function ProfilView() {
  const { settings: s } = useSiteSettings();
  const struktur = useStrukturPengurus();

  if (!s) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-3 text-ink/50">
        <Spinner /> Memuat profil…
      </div>
    );
  }
  const misi = s.misi.split("\n").map((m) => m.trim()).filter(Boolean);
  const jadwal = s.jadwalLatihan.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0]);
  const bagianAktif = (struktur?.bagian ?? []).filter((b) => b.anggota.length > 0);

  return (
    <div className="mx-auto grid max-w-6xl animate-fade gap-10 px-4 py-6 sm:py-8 lg:grid-cols-3">
      <div className="min-w-0 space-y-10 lg:col-span-2">
        <section>
          {s.heroGambar && <img src={cloudinaryThumb(s.heroGambar, 1280)} alt="" className="mb-5 aspect-[16/8] w-full rounded-md object-cover" />}
          <h2 className="text-2xl leading-tight font-bold text-ink">{s.tentangJudul}</h2>
          <p className="mt-3 font-serif text-[1.05rem] leading-[1.8] whitespace-pre-line text-ink/85">{s.tentang}</p>
        </section>

        {s.visi && (
          <section>
            <SectionHead title="Visi" />
            <blockquote className="rounded-md border-l-4 border-brand-700 bg-brand-50 p-5 font-serif text-lg leading-relaxed text-brand-900 italic">
              {s.visi}
            </blockquote>
          </section>
        )}

        {misi.length > 0 && (
          <section>
            <SectionHead title="Misi" />
            <ol className="space-y-3">
              {misi.map((m, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white">{i + 1}</span>
                  <span className="pt-0.5 text-[15px] leading-relaxed text-ink/85">{m}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {bagianAktif.length > 0 && (
          <section id="struktural" className="scroll-mt-24">
            <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-ink/15">
              <h2 className="section-title">Struktural Pengurus</h2>
              {struktur?.periode && (
                <span className="mb-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">
                  {struktur.periode}
                </span>
              )}
            </Reveal>

            <div className="space-y-8">
              {bagianAktif.map((bagian, idx) => (
                <BagianSection key={bagian.id} bagian={bagian} index={idx} />
              ))}
            </div>
          </section>
        )}

        {jadwal.length > 0 && (
          <section>
            <SectionHead title="Jadwal Latihan" />
            <div className="overflow-hidden rounded-md border border-ink/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-paper text-xs font-bold text-ink/60 uppercase">
                  <tr>
                    <th className="px-3 py-2.5 sm:px-4">Hari</th>
                    <th className="px-3 py-2.5 sm:px-4">Waktu</th>
                    <th className="px-3 py-2.5 sm:px-4">Tempat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {jadwal.map(([hari, jam, tempat], i) => (
                    <tr key={i}>
                      <td className="px-3 py-3 align-top sm:px-4 font-semibold">{hari}</td>
                      <td className="px-3 py-3 align-top sm:px-4 text-ink/75">{jam}</td>
                      <td className="px-3 py-3 align-top sm:px-4 text-ink/75">{tempat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-6">
        <div className="rounded-md border border-ink/10 p-5 text-center">
          <Image src={logoPNDarma} alt="Logo Pagar Nusa Darul Ma'arif" sizes="128px" loading="eager" className="mx-auto h-28 w-28 object-contain" />
          <p className="mt-3 font-bold text-ink">PR. Pagar Nusa PP. Darul Ma&apos;arif</p>
          <p className="text-sm text-ink/60">{s.namaOrganisasi}</p>
        </div>
        {s.statistik.length > 0 && (
          <ul className="grid grid-cols-2 gap-3">
            {s.statistik.map((st, i) => (
              <li key={i} className="rounded-md bg-paper p-4 text-center">
                <p className="text-2xl font-bold text-brand-700">{st.nilai}</p>
                <p className="text-xs font-semibold text-ink/60">{st.label}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="rounded-md bg-brand-800 p-5 text-white">
          <p className="font-bold">Ingin bergabung?</p>
          <p className="mt-1 text-sm text-white/80">Santri yang sudah menjadi anggota dapat mengisi formulir pendataan.</p>
          <Link href="/formulir/anggota" className="btn-gold mt-4 w-full">Isi Formulir Pendataan</Link>
          {s.kontakWa && (
            <a href={waLink(s.kontakWa)} target="_blank" rel="noopener noreferrer" className="btn mt-2 w-full border border-white/30 text-white hover:bg-white/10">
              Tanya via WhatsApp
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}

function BagianSection({ bagian, index }: { bagian: BagianPengurus; index: number }) {
  return (
    <Reveal delay={index * 50} className="relative">
      <div className="mb-3.5 flex items-start gap-2.5">
        <span className="mt-1 h-5 w-1.5 shrink-0 rounded-full bg-gold-400" />
        <div>
          <h3 className="text-lg leading-snug font-bold text-brand-900">{bagian.namaBagian}</h3>
          {bagian.deskripsi && <p className="text-xs text-ink/55">{bagian.deskripsi}</p>}
        </div>
      </div>

      {bagian.gaya === "utama" ? (
        <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {bagian.anggota.map((m) => (
            <li key={m.id}>
              <KartuPengurusUtama m={m} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {bagian.anggota.map((m) => (
            <li key={m.id}>
              <KartuPengurusGrid m={m} />
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

function getInitials(nama: string) {
  return (
    nama
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "PN"
  );
}

function KartuPengurusUtama({ m }: { m: AnggotaPengurus }) {
  return (
    <div className="group relative flex h-full flex-col items-center overflow-hidden rounded-xl border border-ink/10 bg-white px-4 pt-6 pb-5 text-center shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-800 via-brand-600 to-gold-400" />
      {m.foto ? (
        <img
          src={cloudinaryThumb(m.foto, 320)}
          alt={m.nama}
          loading="lazy"
          className="h-20 w-20 rounded-full object-cover shadow-sm ring-3 ring-gold-400/60"
        />
      ) : (
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-700 to-brand-900 text-xl font-bold text-white shadow-sm ring-3 ring-gold-400/50">
          {getInitials(m.nama)}
        </span>
      )}
      <span className="mt-3.5 inline-block rounded-full bg-brand-50 px-3 py-0.5 text-[11px] font-bold tracking-wider text-brand-800 uppercase">
        {m.jabatan}
      </span>
      <p className="mt-1.5 text-[15px] leading-snug font-bold text-ink">{m.nama}</p>
    </div>
  );
}

function KartuPengurusGrid({ m }: { m: AnggotaPengurus }) {
  return (
    <div className="flex h-full items-center gap-3.5 rounded-xl border border-ink/10 bg-white p-3.5 shadow-2xs transition duration-200 hover:border-brand-300 hover:shadow-sm">
      {m.foto ? (
        <img
          src={cloudinaryThumb(m.foto, 200)}
          alt={m.nama}
          loading="lazy"
          className="h-13 w-13 shrink-0 rounded-full object-cover ring-2 ring-brand-100"
        />
      ) : (
        <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-700 to-brand-900 text-sm font-bold text-white ring-2 ring-brand-100">
          {getInitials(m.nama)}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-bold tracking-wider text-brand-700 uppercase">{m.jabatan}</p>
        <p className="mt-0.5 text-sm leading-snug font-bold text-ink">{m.nama}</p>
      </div>
    </div>
  );
}
