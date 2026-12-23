"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import FieldEditor, { hasOptions, TYPE_LABEL } from "@/components/admin/FieldEditor";
import ImageInput from "@/components/admin/ImageInput";
import PageHeader from "@/components/admin/PageHeader";
import Toggle from "@/components/admin/Toggle";
import { IconDown, IconExternal, IconLeft, IconPlus, IconTrash, IconUp, Spinner } from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { adminSaveFormulir, formulirKosong, getFormulir, idBaru, type FormulirInput } from "@/lib/formulir";
import type { BagianFormulir, FieldType, FormField, KategoriPeserta, TipeBiaya, TipeHarga } from "@/lib/types";

const BIAYA: { id: TipeBiaya; judul: string; ket: string }[] = [
  { id: "gratis", judul: "Gratis", ket: "Tanpa biaya pendaftaran." },
  { id: "ikhlas", judul: "Seikhlasnya", ket: "Peserta mengisi nominal sendiri (infaq)." },
  { id: "tetap", judul: "Satu Harga", ket: "Nominal sama untuk semua peserta." },
  { id: "berjenjang", judul: "Anggota & Umum", ket: "Beda biaya untuk anggota dan peserta umum." },
];

const TIPE_HARGA: Record<TipeHarga, string> = { gratis: "Gratis", ikhlas: "Seikhlasnya", tetap: "Nominal tetap" };

function Langkah({ no, judul, ket, children }: { no: number; judul: string; ket?: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white">{no}</span>
        <div>
          <h2 className="text-lg font-bold text-ink">{judul}</h2>
          {ket && <p className="mt-0.5 text-sm text-ink/55">{ket}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Rupiah({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-ink/45">Rp</span>
      <input
        className="input pl-10 font-semibold"
        inputMode="numeric"
        value={value ? value.toLocaleString("id-ID") : ""}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 0)}
      />
    </div>
  );
}

function KategoriEditor({ judul, k, onChange }: { judul: string; k: KategoriPeserta; onChange: (k: KategoriPeserta) => void }) {
  return (
    <div className="space-y-3 rounded-xl border border-ink/10 bg-paper/60 p-4">
      <p className="text-xs font-bold tracking-wide text-ink/50 uppercase">{judul}</p>
      <div>
        <label className="label">Nama kategori (dilihat peserta)</label>
        <input className="input" value={k.label} onChange={(e) => onChange({ ...k, label: e.target.value })} />
      </div>
      <div>
        <label className="label">Biaya</label>
        <select className="input" value={k.tipe} onChange={(e) => onChange({ ...k, tipe: e.target.value as TipeHarga })}>
          {(Object.keys(TIPE_HARGA) as TipeHarga[]).map((t) => (
            <option key={t} value={t}>{TIPE_HARGA[t]}</option>
          ))}
        </select>
      </div>
      {k.tipe === "tetap" && (
        <div>
          <label className="label">Nominal</label>
          <Rupiah value={k.harga} onChange={(harga) => onChange({ ...k, harga })} />
        </div>
      )}
    </div>
  );
}

export default function FormulirEditor({ id }: { id: string | null }) {
  const router = useRouter();
  const [form, setForm] = useState<FormulirInput | null>(id ? null : formulirKosong());
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getFormulir(id)
      .then((f) => {
        if (!active) return;
        if (!f) return setNotFound(true);
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = f;
        void _id;
        void _c;
        void _u;
        setForm(rest);
      })
      .catch((e) => active && setMsg({ ok: false, text: firebaseErrorMessage(e) }));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (notFound) {
    return (
      <div className="card p-10 text-center">
        <p className="font-semibold">Formulir tidak ditemukan.</p>
        <Link href="/admin/formulir" className="btn-primary mt-4">Kembali</Link>
      </div>
    );
  }
  if (!form) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-600">{msg.text}</span> : <><Spinner /> Memuat formulir…</>}
      </div>
    );
  }

  const set = (patch: Partial<FormulirInput>) => {
    setForm((f) => ({ ...f!, ...patch }));
    setDirty(true);
    setMsg(null);
  };
  const setBagian = (bagian: BagianFormulir[]) => set({ bagian });
  const ubahBagian = (bi: number, patch: Partial<BagianFormulir>) =>
    setBagian(form.bagian.map((b, i) => (i === bi ? { ...b, ...patch } : b)));
  const ubahField = (bi: number, fid: string, patch: Partial<FormField>) =>
    ubahBagian(bi, { fields: form.bagian[bi].fields.map((f) => (f.id === fid ? { ...f, ...patch } : f)) });
  const geserField = (bi: number, fi: number, dir: -1 | 1) => {
    const fields = [...form.bagian[bi].fields];
    const j = fi + dir;
    if (j < 0 || j >= fields.length) return;
    [fields[fi], fields[j]] = [fields[j], fields[fi]];
    ubahBagian(bi, { fields });
  };
  const tambahField = (bi: number, type: FieldType) => {
    const fid = idBaru(type === "heading" ? "_h" : "q");
    const f: FormField = {
      id: fid,
      label: "",
      type,
      required: false,
      options: hasOptions(type) ? ["Pilihan 1", "Pilihan 2"] : undefined,
      scaleMax: type === "scale" ? 5 : undefined,
    };
    ubahBagian(bi, { fields: [...form.bagian[bi].fields, f] });
    setOpenId(fid);
  };
  const duplikatField = (bi: number, fi: number) => {
    const src = form.bagian[bi].fields[fi];
    const fid = idBaru("q");
    const fields = [...form.bagian[bi].fields];
    fields.splice(fi + 1, 0, { ...src, id: fid, label: src.label ? `${src.label} (salinan)` : "" });
    ubahBagian(bi, { fields });
    setOpenId(fid);
  };
  const tambahBagian = () =>
    setBagian([...form.bagian, { id: idBaru("hal"), judul: "", deskripsi: "", linkGrup: "", fields: [] }]);
  const geserBagian = (bi: number, dir: -1 | 1) => {
    const j = bi + dir;
    if (j < 0 || j >= form.bagian.length) return;
    const next = [...form.bagian];
    [next[bi], next[j]] = [next[j], next[bi]];
    setBagian(next);
  };
  const hapusBagian = (bi: number) => {
    const b = form.bagian[bi];
    if (b.fields.length && !confirm(`Hapus halaman ${bi + 1} beserta ${b.fields.length} pertanyaannya?`)) return;
    setBagian(form.bagian.filter((_, i) => i !== bi));
  };

  const berbayar = form.biaya.tipe !== "gratis" &&
    !(form.biaya.tipe === "berjenjang" && form.biaya.internal.tipe === "gratis" && form.biaya.eksternal.tipe === "gratis");

  const simpan = async () => {
    if (!form.judul.trim()) return setMsg({ ok: false, text: "Judul formulir wajib diisi." });
    for (const [bi, b] of form.bagian.entries()) {
      for (const f of b.fields) {
        if (!f.label.trim()) return setMsg({ ok: false, text: `Ada pertanyaan tanpa teks di halaman ${bi + 1}.` });
        if (hasOptions(f.type) && !(f.options ?? []).filter((o) => o.trim()).length)
          return setMsg({ ok: false, text: `Pertanyaan "${f.label}" belum memiliki pilihan.` });
      }
    }
    if (form.grup.aktif && !/^https?:\/\//i.test(form.grup.url.trim()))
      return setMsg({ ok: false, text: "Tautan undangan grup harus diawali https://" });
    if (berbayar && !form.metode.tunai && !form.metode.transfer && !form.metode.qris)
      return setMsg({ ok: false, text: "Pilih minimal satu metode pembayaran." });
    if (berbayar && form.metode.transfer && (!form.bank.nama.trim() || !form.bank.rekening.trim()))
      return setMsg({ ok: false, text: "Lengkapi nama bank dan nomor rekening." });
    if (berbayar && form.metode.qris && !form.qrisGambar)
      return setMsg({ ok: false, text: "Unggah gambar QRIS terlebih dahulu." });

    setBusy(true);
    setMsg(null);
    try {
      const cleaned: FormulirInput = {
        ...form,
        judul: form.judul.trim(),
        grup: { ...form.grup, url: form.grup.url.trim() },
        bagian: form.bagian.map((b) => ({
          ...b,
          judul: b.judul.trim(),
          linkGrup: b.linkGrup.trim(),
          fields: b.fields.map((f) => ({
            ...f,
            label: f.label.trim(),
            options: hasOptions(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
          })),
        })),
      };
      const newId = await adminSaveFormulir(id, cleaned);
      setForm(cleaned);
      setDirty(false);
      setMsg({ ok: true, text: "Formulir tersimpan." });
      if (!id) router.replace(`/admin/formulir/${newId}`);
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const totalTanya = form.bagian.reduce((n, b) => n + b.fields.filter((f) => f.type !== "heading").length, 0);

  return (
    <>
      <PageHeader
        title={id ? "Ubah Formulir" : "Formulir Baru"}
        description="Susun formulir dari kosong. Bagi pertanyaan ke beberapa halaman agar peserta mengisi bertahap."
        actions={
          <>
            <Link href="/admin/formulir" className="btn-ghost">
              <IconLeft width={18} height={18} /> Semua Formulir
            </Link>
            {id && (
              <a href={`/formulir/${id}`} target="_blank" rel="noreferrer" className="btn-outline">
                <IconExternal width={17} height={17} /> Pratinjau
              </a>
            )}
          </>
        }
      />

      <div className="space-y-5">
        {/* 1. Informasi */}
        <Langkah no={1} judul="Informasi Kegiatan" ket="Ditampilkan di bagian atas formulir dan di daftar formulir publik.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Judul Formulir / Kegiatan <span className="text-red-500">*</span></label>
              <input
                className="input text-base font-semibold"
                placeholder="Contoh: Pendaftaran Ujian Kenaikan Tingkat 2027"
                value={form.judul}
                onChange={(e) => set({ judul: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Waktu Pelaksanaan</label>
              <input className="input" placeholder="Contoh: Ahad, 12 Januari 2027 · 07.00 WIB" value={form.waktu} onChange={(e) => set({ waktu: e.target.value })} />
            </div>
            <div>
              <label className="label">Lokasi</label>
              <input className="input" placeholder="Contoh: Halaman PP. Darul Ma'arif" value={form.lokasi} onChange={(e) => set({ lokasi: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Deskripsi</label>
              <textarea
                className="input"
                rows={4}
                placeholder="Jelaskan tujuan kegiatan, syarat peserta, perlengkapan yang dibawa, dan informasi penting lainnya."
                value={form.deskripsi}
                onChange={(e) => set({ deskripsi: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Banner / Pamflet (opsional)</label>
              <ImageInput value={form.cover} onChange={(cover) => set({ cover })} scope="formulir" maxDim={1600} />
            </div>
            <div className="space-y-2.5 self-start">
              <Toggle label="Tampilkan di halaman Formulir situs" checked={form.tampil} onChange={(tampil) => set({ tampil })} />
              <Toggle label="Terima pendaftar baru" checked={form.buka} onChange={(buka) => set({ buka })} />
              <p className="text-xs leading-relaxed text-ink/50">
                Formulir yang tidak ditampilkan tetap bisa dibuka lewat tautan langsung oleh admin untuk dicoba.
              </p>
            </div>
          </div>
        </Langkah>

        {/* 2. Halaman & pertanyaan */}
        <Langkah
          no={2}
          judul="Halaman & Pertanyaan"
          ket={`${form.bagian.length} halaman · ${totalTanya} pertanyaan. Peserta mengisi satu halaman per langkah.`}
        >
          <div className="space-y-5">
            {form.bagian.map((b, bi) => (
              <div key={b.id} className="overflow-hidden rounded-2xl border-2 border-ink/10 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 bg-brand-50/60 px-4 py-2.5">
                  <span className="rounded-md bg-brand-700 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
                    Halaman {bi + 1} dari {form.bagian.length}
                  </span>
                  <div className="flex gap-1">
                    <button type="button" className="btn-ghost min-h-8 px-2" disabled={bi === 0} onClick={() => geserBagian(bi, -1)} aria-label="Halaman naik">
                      <IconUp width={16} height={16} />
                    </button>
                    <button type="button" className="btn-ghost min-h-8 px-2" disabled={bi === form.bagian.length - 1} onClick={() => geserBagian(bi, 1)} aria-label="Halaman turun">
                      <IconDown width={16} height={16} />
                    </button>
                    {form.bagian.length > 1 && (
                      <button type="button" className="btn-ghost min-h-8 px-2 text-red-600 hover:bg-red-50" onClick={() => hapusBagian(bi)} aria-label="Hapus halaman">
                        <IconTrash width={16} height={16} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid gap-3 border-b border-ink/10 p-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Judul Halaman</label>
                    <input className="input" placeholder={`Contoh: Data Diri Peserta`} value={b.judul} onChange={(e) => ubahBagian(bi, { judul: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Tautan Grup di Halaman Ini (opsional)</label>
                    <input
                      className="input font-mono text-sm"
                      placeholder="https://chat.whatsapp.com/…"
                      value={b.linkGrup}
                      onChange={(e) => ubahBagian(bi, { linkGrup: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Deskripsi Halaman (opsional)</label>
                    <input className="input" value={b.deskripsi} onChange={(e) => ubahBagian(bi, { deskripsi: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-2.5 p-4">
                  {b.fields.length === 0 && (
                    <p className="rounded-lg border border-dashed border-ink/15 px-4 py-6 text-center text-sm text-ink/45">
                      Halaman ini belum memiliki pertanyaan. Tambahkan dari tombol di bawah.
                    </p>
                  )}
                  <ul className="space-y-2.5">
                    {b.fields.map((f, fi) => (
                      <FieldEditor
                        key={f.id}
                        field={f}
                        number={b.fields.slice(0, fi + 1).filter((x) => x.type !== "heading").length}
                        open={openId === f.id}
                        onToggleOpen={() => setOpenId(openId === f.id ? null : f.id)}
                        onChange={(patch) => ubahField(bi, f.id, patch)}
                        onMove={(dir) => geserField(bi, fi, dir)}
                        onRemove={() => ubahBagian(bi, { fields: b.fields.filter((x) => x.id !== f.id) })}
                        onDuplicate={f.type === "heading" ? undefined : () => duplikatField(bi, fi)}
                        canUp={fi > 0}
                        canDown={fi < b.fields.length - 1}
                      />
                    ))}
                  </ul>
                  <div className="rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-3">
                    <p className="mb-2 text-xs font-bold tracking-wide text-brand-800 uppercase">+ Tambah pertanyaan</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(TYPE_LABEL) as FieldType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink/75 transition hover:border-brand-400 hover:text-brand-800"
                          onClick={() => tambahField(bi, t)}
                        >
                          {TYPE_LABEL[t]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={tambahBagian} className="btn-outline w-full border-dashed py-3">
              <IconPlus /> Tambah Halaman Baru
            </button>
          </div>
        </Langkah>

        {/* 3. Halaman gabung grup */}
        <Langkah
          no={3}
          judul="Halaman Gabung Grup"
          ket="Halaman khusus sebelum tombol Kirim: peserta diminta masuk grup WhatsApp/Telegram terlebih dahulu."
        >
          <Toggle label="Aktifkan halaman gabung grup" checked={form.grup.aktif} onChange={(aktif) => set({ grup: { ...form.grup, aktif } })} />
          {form.grup.aktif && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Judul</label>
                <input className="input" value={form.grup.judul} onChange={(e) => set({ grup: { ...form.grup, judul: e.target.value } })} />
              </div>
              <div>
                <label className="label">Tautan Undangan Grup <span className="text-red-500">*</span></label>
                <input
                  className="input font-mono text-sm"
                  placeholder="https://chat.whatsapp.com/…"
                  value={form.grup.url}
                  onChange={(e) => set({ grup: { ...form.grup, url: e.target.value } })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Pesan untuk Peserta</label>
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Silakan bergabung ke grup koordinasi peserta sebelum menyelesaikan pendaftaran."
                  value={form.grup.deskripsi}
                  onChange={(e) => set({ grup: { ...form.grup, deskripsi: e.target.value } })}
                />
              </div>
              <div className="sm:col-span-2">
                <Toggle
                  label="Wajib centang “Saya sudah masuk grup” sebelum bisa mengirim"
                  checked={form.grup.wajibKonfirmasi}
                  onChange={(wajibKonfirmasi) => set({ grup: { ...form.grup, wajibKonfirmasi } })}
                />
              </div>
            </div>
          )}
        </Langkah>

        {/* 4. Biaya */}
        <Langkah no={4} judul="Biaya & Pembayaran" ket="Atur biaya pendaftaran / infaq beserta cara pembayarannya.">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {BIAYA.map((x) => {
              const aktif = form.biaya.tipe === x.id;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => set({ biaya: { ...form.biaya, tipe: x.id } })}
                  className={`rounded-xl border-2 p-3.5 text-left transition ${
                    aktif ? "border-brand-600 bg-brand-50 shadow-sm" : "border-ink/10 bg-white hover:border-ink/25"
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-sm font-bold text-ink">{x.judul}</span>
                    <span className={`h-4 w-4 rounded-full border-2 ${aktif ? "border-brand-600 bg-brand-600 shadow-[inset_0_0_0_2px_white]" : "border-ink/25"}`} />
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-ink/55">{x.ket}</span>
                </button>
              );
            })}
          </div>

          {form.biaya.tipe === "tetap" && (
            <div className="mt-4 max-w-xs">
              <label className="label">Nominal per peserta</label>
              <Rupiah value={form.biaya.harga} onChange={(harga) => set({ biaya: { ...form.biaya, harga } })} />
            </div>
          )}
          {form.biaya.tipe === "berjenjang" && (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <KategoriEditor judul="Kategori 1" k={form.biaya.internal} onChange={(internal) => set({ biaya: { ...form.biaya, internal } })} />
              <KategoriEditor judul="Kategori 2" k={form.biaya.eksternal} onChange={(eksternal) => set({ biaya: { ...form.biaya, eksternal } })} />
              <p className="text-xs text-ink/55 md:col-span-2">Peserta memilih kategorinya sendiri pada langkah pembayaran; tagihan menyesuaikan otomatis.</p>
            </div>
          )}

          {berbayar && (
            <div className="mt-5 space-y-4 border-t border-ink/10 pt-5">
              <div>
                <p className="label">Metode pembayaran yang diterima</p>
                <div className="flex flex-wrap gap-2">
                  {([
                    ["tunai", "Bayar di tempat (tunai)"],
                    ["transfer", "Transfer bank"],
                    ["qris", "QRIS"],
                  ] as const).map(([k, l]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-sm font-medium text-ink/80">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-brand-700"
                        checked={form.metode[k]}
                        onChange={(e) => set({ metode: { ...form.metode, [k]: e.target.checked } })}
                      />
                      {l}
                    </label>
                  ))}
                </div>
              </div>
              {form.metode.transfer && (
                <div className="grid gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 sm:grid-cols-3">
                  <div>
                    <label className="label">Nama Bank</label>
                    <input className="input" placeholder="BSI / BRI / …" value={form.bank.nama} onChange={(e) => set({ bank: { ...form.bank, nama: e.target.value } })} />
                  </div>
                  <div>
                    <label className="label">Nomor Rekening</label>
                    <input className="input font-mono" value={form.bank.rekening} onChange={(e) => set({ bank: { ...form.bank, rekening: e.target.value } })} />
                  </div>
                  <div>
                    <label className="label">Atas Nama</label>
                    <input className="input" value={form.bank.atasNama} onChange={(e) => set({ bank: { ...form.bank, atasNama: e.target.value } })} />
                  </div>
                </div>
              )}
              {form.metode.qris && (
                <div className="max-w-xs">
                  <label className="label">Gambar QRIS</label>
                  <ImageInput
                    value={form.qrisGambar}
                    onChange={(qrisGambar) => set({ qrisGambar })}
                    scope="formulir"
                    maxDim={1200}
                    quality={0.9}
                    aspect="aspect-[3/4]"
                    label="Unggah QRIS"
                  />
                </div>
              )}
              <p className="text-xs text-ink/55">
                Untuk transfer dan QRIS, peserta wajib mengunggah bukti pembayaran. Status pembayaran dikonfirmasi admin di halaman Data Pendaftar.
              </p>
            </div>
          )}
        </Langkah>

        {/* 5. Pesan sukses */}
        <Langkah no={5} judul="Setelah Formulir Dikirim">
          <label className="label">Pesan untuk peserta</label>
          <textarea className="input" rows={3} value={form.pesanSukses} onChange={(e) => set({ pesanSukses: e.target.value })} />
        </Langkah>
      </div>

      {/* Bar simpan */}
      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm font-medium ${msg ? (msg.ok ? "text-brand-700" : "text-red-600") : dirty ? "text-amber-700" : "text-ink/55"}`}>
            {msg?.text ?? (dirty ? "Ada perubahan yang belum disimpan." : id ? "Semua perubahan tersimpan." : "Formulir belum disimpan.")}
          </p>
          <button className="btn-primary" onClick={simpan} disabled={busy || (!dirty && !!id)}>
            {busy && <Spinner />} {id ? "Simpan Perubahan" : "Simpan Formulir"}
          </button>
        </div>
      </div>
    </>
  );
}
