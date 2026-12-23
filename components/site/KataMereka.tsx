"use client";

/* eslint-disable @next/next/no-img-element -- foto data URL dari Firestore */
import { useEffect, useState } from "react";
import ImageInput from "@/components/admin/ImageInput";
import Modal from "@/components/admin/Modal";
import { IconCheck, IconEdit, Spinner } from "@/components/icons";
import { cloudinaryThumb } from "@/lib/cloudinary";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { BATAS_KATA, kirimTestimoni, listTestimoniTampil, PERAN_SARAN } from "@/lib/testimoni";
import type { Testimoni } from "@/lib/types";
import Reveal from "./Reveal";

export default function KataMereka() {
  const [items, setItems] = useState<Testimoni[] | null>(isFirebaseConfigured ? null : []);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    listTestimoniTampil()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  const list = items ?? [];
  const twoRows = list.length >= 6;
  const rowA = twoRows ? list.filter((_, i) => i % 2 === 0) : list;
  const rowB = twoRows ? list.filter((_, i) => i % 2 === 1) : [];

  return (
    <section className="relative overflow-hidden border-y border-brand-100 bg-gradient-to-b from-brand-50 to-white py-12 sm:py-16">
      {/* ornamen lingkaran halus */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-gold-300/30 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="section-title">Kata Mereka</h2>
            <p className="mt-3 max-w-xl text-[15px] text-ink/65">
              Kesan dan pesan dari anggota, pelatih, alumni, dan wali santri tentang PR. Pagar Nusa PP. Darul Ma&apos;arif.
            </p>
          </div>
          {isFirebaseConfigured && (
            <button onClick={() => setFormOpen(true)} className="btn-primary shrink-0 self-start sm:self-auto">
              <IconEdit width={17} height={17} /> Tulis Kesan Anda
            </button>
          )}
        </Reveal>
      </div>

      <div className="relative mt-8">
        {!items ? (
          <div className="mx-auto flex max-w-6xl gap-4 overflow-hidden px-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-52 w-[300px] shrink-0 animate-pulse rounded-xl bg-white/80" />)}
          </div>
        ) : list.length === 0 ? (
          <div className="mx-auto max-w-6xl px-4">
            <p className="rounded-xl border border-dashed border-brand-300 bg-white/70 p-8 text-center text-sm text-ink/60">
              Belum ada kesan yang ditampilkan. Jadilah yang pertama menuliskan kesan Anda.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Marquee items={rowA} />
            {rowB.length > 0 && <Marquee items={rowB} reverse />}
          </div>
        )}
      </div>

      {formOpen && <FormKesan onClose={() => setFormOpen(false)} />}
    </section>
  );
}

/** Baris kartu yang mengalir terus ke samping; berhenti saat disentuh/diarahkan kursor. */
export function Marquee({ items, reverse }: { items: Testimoni[]; reverse?: boolean }) {
  // Ulangi agar baris cukup panjang untuk layar lebar, lalu gandakan untuk loop mulus.
  let base = items;
  while (base.length < 6) base = [...base, ...items];
  const loop = [...base, ...base];
  const duration = `${base.length * 9}s`;

  return (
    <div className="group relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <ul
        className={`flex shrink-0 gap-4 py-2 pr-4 group-hover:[animation-play-state:paused] ${reverse ? "animate-marquee-rev" : "animate-marquee"}`}
        style={{ animationDuration: duration }}
      >
        {loop.map((t, i) => (
          <li key={`${t.id}-${i}`} aria-hidden={i >= base.length} className="w-[290px] shrink-0 sm:w-[360px]">
            <KartuKesan t={t} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function KartuKesan({ t }: { t: Testimoni }) {
  const initials = t.nama.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return (
    <figure className="flex h-full flex-col rounded-xl border border-ink/10 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-brand-900/10">
      <svg viewBox="0 0 24 24" width="26" height="26" className="text-gold-500" fill="currentColor" aria-hidden>
        <path d="M9.5 6C6.5 6.6 4.5 9 4.5 12.3V18h5.6v-5.6H7.4c0-2.2 1-3.6 2.6-4.1L9.5 6Zm9 0c-3 .6-5 3-5 6.3V18h5.6v-5.6h-2.7c0-2.2 1-3.6 2.6-4.1L18.5 6Z" />
      </svg>
      <blockquote className="mt-3 line-clamp-5 flex-1 font-serif text-[15px] leading-relaxed text-ink/85">{t.kata}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3 border-t border-ink/10 pt-4">
        {t.foto ? (
          <img src={cloudinaryThumb(t.foto, 160)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-brand-100" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white ring-2 ring-brand-100">
            {initials || "?"}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-ink">{t.nama}</span>
          {t.peran && <span className="block truncate text-xs font-semibold text-brand-700">{t.peran}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

function FormKesan({ onClose }: { onClose: () => void }) {
  const [nama, setNama] = useState("");
  const [peran, setPeran] = useState("");
  const [kata, setKata] = useState("");
  const [foto, setFoto] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError(null);
    if (trap) return setDone(true); // bot
    if (nama.trim().length < 2) return setError("Nama wajib diisi.");
    if (!peran.trim()) return setError("Isi peran Anda di Pagar Nusa, misalnya Anggota atau Pelatih.");
    if (kata.trim().length < 10) return setError("Kesan minimal 10 karakter.");
    setBusy(true);
    try {
      await kirimTestimoni({ nama, peran, kata, foto });
      setDone(true);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Tulis Kesan Anda"
      onClose={busy ? () => {} : onClose}
      footer={
        done ? (
          <div className="pb-1">
            <button className="btn-primary w-full" onClick={onClose}>Tutup</button>
          </div>
        ) : (
          <div className="flex gap-2 pb-1 sm:justify-end">
            <button className="btn-outline flex-1 sm:flex-none" onClick={onClose} disabled={busy}>Batal</button>
            <button className="btn-primary flex-1 sm:flex-none" onClick={submit} disabled={busy}>
              {busy && <Spinner />} Kirim Kesan
            </button>
          </div>
        )
      }
    >
      {done ? (
        <div className="py-6 text-center">
          <span className="mx-auto flex h-14 w-14 animate-rise items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <IconCheck width={28} height={28} />
          </span>
          <p className="mt-4 text-lg font-bold">Terima kasih!</p>
          <p className="mt-1 text-sm text-ink/65">Kesan Anda sudah terkirim dan akan tampil setelah disetujui pengurus.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <div>
            <span className="label">Foto (opsional)</span>
            <ImageInput value={foto} onChange={setFoto} scope="testimoni" maxDim={400} quality={0.82} aspect="aspect-square" label="Pilih foto" />
          </div>
          <div className="space-y-4">
            <div>
              <label htmlFor="km_nama" className="label">Nama</label>
              <input id="km_nama" className="input" maxLength={80} value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label htmlFor="km_peran" className="label">Sebagai apa di Pagar Nusa?</label>
              <input id="km_peran" className="input" maxLength={80} list="km_peran_list" placeholder="Contoh: Pelatih, Alumni 2020" value={peran} onChange={(e) => setPeran(e.target.value)} />
              <datalist id="km_peran_list">
                {PERAN_SARAN.map((p) => <option key={p} value={p} />)}
              </datalist>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="km_kata" className="label">Kesan &amp; pesan</label>
            <textarea id="km_kata" className="input" rows={4} maxLength={BATAS_KATA} value={kata} onChange={(e) => setKata(e.target.value)} />
            <p className="mt-1 text-right text-xs text-ink/45">{kata.length}/{BATAS_KATA}</p>
          </div>
          {/* jebakan bot — tidak terlihat oleh manusia */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={trap} onChange={(e) => setTrap(e.target.value)} />
          {error && <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:col-span-2">{error}</p>}
        </div>
      )}
    </Modal>
  );
}
