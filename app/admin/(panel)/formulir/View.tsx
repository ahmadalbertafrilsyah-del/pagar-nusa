"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import {
  IconCalendar,
  IconCheck,
  IconEdit,
  IconExternal,
  IconForm,
  IconLink,
  IconPin,
  IconPlus,
  IconTrash,
  IconUsers,
  Spinner,
} from "@/components/icons";
import Cover from "@/components/site/Cover";
import { firebaseErrorMessage } from "@/lib/data";
import {
  adminDeleteFormulir,
  adminHitungRespon,
  adminListFormulir,
  adminSetFormulir,
  ringkasBiaya,
  semuaPertanyaan,
} from "@/lib/formulir";
import type { Formulir } from "@/lib/types";

export default function FormulirHubView() {
  const [items, setItems] = useState<Formulir[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminListFormulir()
      .then((list) => {
        if (!active) return;
        setItems(list);
        list.forEach((f) =>
          adminHitungRespon(f.id)
            .then((n) => active && setCounts((c) => ({ ...c, [f.id]: n })))
            .catch(() => {}),
        );
      })
      .catch((e) => {
        if (!active) return;
        setError(firebaseErrorMessage(e));
        setItems([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const patch = async (f: Formulir, p: Partial<Pick<Formulir, "tampil" | "buka">>) => {
    setItems((list) => list!.map((x) => (x.id === f.id ? { ...x, ...p } : x)));
    try {
      await adminSetFormulir(f.id, p);
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setItems((list) => list!.map((x) => (x.id === f.id ? f : x)));
    }
  };

  const hapus = async (f: Formulir) => {
    const n = counts[f.id] ?? 0;
    if (!confirm(`Hapus formulir "${f.judul}"${n ? ` beserta ${n} data pendaftar` : ""}? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await adminDeleteFormulir(f.id);
      setItems((list) => list!.filter((x) => x.id !== f.id));
    } catch (e) {
      setError(firebaseErrorMessage(e));
    }
  };

  const salin = async (f: Formulir) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/formulir/${f.id}`);
      setCopied(f.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* papan klip ditolak */
    }
  };

  return (
    <>
      <PageHeader
        title="Formulir & Pendaftaran"
        description="Buat formulir terpisah untuk tiap kegiatan: ujian kenaikan tingkat, pendaftaran lomba, pelatihan, dan lainnya."
        actions={
          <Link href="/admin/formulir/baru" className="btn-primary">
            <IconPlus /> Buat Formulir
          </Link>
        }
      />

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Formulir tetap: pendataan anggota */}
      <Link
        href="/admin/formulir/anggota"
        className="card group mb-6 flex items-center gap-4 border-l-4 border-l-gold-400 p-4 transition hover:shadow-md sm:p-5"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-300/30 text-gold-600">
          <IconUsers width={24} height={24} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">Formulir Pendataan Anggota</p>
          <p className="mt-0.5 text-sm text-ink/60">Formulir tetap untuk data keanggotaan &amp; Cek Data NIA. Data masuk ke menu Database Anggota.</p>
        </div>
        <span className="hidden text-sm font-semibold text-brand-700 group-hover:underline sm:block">Atur kolom &rsaquo;</span>
      </Link>

      <h2 className="mb-3 text-sm font-bold tracking-wide text-ink/50 uppercase">Formulir Kegiatan</h2>

      {!items ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
          <Spinner /> Memuat formulir…
        </div>
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <IconForm width={26} height={26} />
          </span>
          <p className="mt-3 font-semibold text-ink">Belum ada formulir kegiatan</p>
          <p className="mt-1 max-w-sm text-sm text-ink/55">
            Buat formulir pertama, susun pertanyaannya dari kosong, lalu bagikan tautannya ke peserta.
          </p>
          <Link href="/admin/formulir/baru" className="btn-primary mt-5">
            <IconPlus /> Buat Formulir
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((f) => {
            const jumlahTanya = semuaPertanyaan(f).length;
            return (
              <div key={f.id} className="card flex flex-col overflow-hidden">
                <div className="flex gap-4 p-4">
                  <Cover src={f.cover} alt={f.judul} className="aspect-square w-20 shrink-0 rounded-lg sm:w-24" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.tampil ? "bg-brand-100 text-brand-800" : "bg-paper-2 text-ink/55"}`}>
                        {f.tampil ? "Tampil" : "Draf"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.buka ? "bg-sky-100 text-sky-800" : "bg-red-50 text-red-700"}`}>
                        {f.buka ? "Dibuka" : "Ditutup"}
                      </span>
                      <span className="rounded-full bg-gold-300/30 px-2 py-0.5 text-[10px] font-bold text-gold-600 uppercase">{ringkasBiaya(f)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 font-bold leading-snug text-ink">{f.judul || "(tanpa judul)"}</p>
                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink/55">
                      {f.waktu && (
                        <span className="inline-flex items-center gap-1"><IconCalendar width={12} height={12} /> {f.waktu}</span>
                      )}
                      {f.lokasi && (
                        <span className="inline-flex items-center gap-1"><IconPin width={12} height={12} /> {f.lokasi}</span>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-ink/45">
                      {f.bagian.length} halaman · {jumlahTanya} pertanyaan
                    </p>
                  </div>
                </div>

                <Link
                  href={`/admin/formulir/${f.id}/respon`}
                  className="mx-4 flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-100"
                >
                  <span className="inline-flex items-center gap-2"><IconUsers width={17} height={17} /> Data Pendaftar</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold">{counts[f.id] ?? "…"}</span>
                </Link>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ink/10 bg-paper/50 p-3 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-ink/70">
                    <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={f.tampil} onChange={(e) => patch(f, { tampil: e.target.checked })} />
                    Tampilkan di situs
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-ink/70">
                    <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={f.buka} onChange={(e) => patch(f, { buka: e.target.checked })} />
                    Terima pendaftar
                  </label>
                </div>
                <div className="mt-auto flex flex-wrap gap-1 border-t border-ink/10 p-2">
                  <Link href={`/admin/formulir/${f.id}`} className="btn-ghost min-h-9 flex-1 px-2 text-xs">
                    <IconEdit width={15} height={15} /> Ubah
                  </Link>
                  <a href={`/formulir/${f.id}`} target="_blank" rel="noreferrer" className="btn-ghost min-h-9 flex-1 px-2 text-xs">
                    <IconExternal width={15} height={15} /> Buka
                  </a>
                  <button className="btn-ghost min-h-9 flex-1 px-2 text-xs" onClick={() => salin(f)}>
                    {copied === f.id ? <IconCheck width={15} height={15} /> : <IconLink width={15} height={15} />}
                    {copied === f.id ? "Disalin" : "Salin tautan"}
                  </button>
                  <button className="btn-ghost min-h-9 px-2.5 text-xs text-red-600 hover:bg-red-50" onClick={() => hapus(f)} aria-label="Hapus formulir">
                    <IconTrash width={15} height={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
