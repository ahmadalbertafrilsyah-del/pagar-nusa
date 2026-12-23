"use client";

/* eslint-disable @next/next/no-img-element -- sampul dari Cloudinary */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ImageInput from "@/components/admin/ImageInput";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import Toggle from "@/components/admin/Toggle";
import RichText from "@/components/site/RichText";
import { clearLatestBeritaCache } from "@/components/site/useLatest";
import { IconFile, IconImage, IconPlus, IconSearch, IconTrash, IconUpload, Spinner } from "@/components/icons";
import {
  cloudinaryThumb,
  formatFileSize,
  uploadFileToCloudinary,
  uploadImageToCloudinary,
} from "@/lib/cloudinary";
import {
  adminDeleteBerita,
  adminListBerita,
  adminSaveBerita,
  formatTanggal,
  toInputDate,
} from "@/lib/content";
import { firebaseErrorMessage, getSiteSettings } from "@/lib/data";
import type { Berita, LampiranBerita } from "@/lib/types";

export default function AdminBeritaPage() {
  const [items, setItems] = useState<Berita[] | null>(null);
  const [kategori, setKategori] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ b: Berita | null } | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([adminListBerita(), getSiteSettings()]);
      setItems(list);
      setKategori(s.kategoriBerita);
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (items ?? []).filter((b) => !t || b.judul.toLowerCase().includes(t) || b.kategori.toLowerCase().includes(t));
  }, [items, q]);

  return (
    <>
      <PageHeader
        title="Berita"
        description={items ? `${items.length} berita · ${items.filter((b) => b.published).length} terbit` : "Memuat…"}
        actions={
          <button className="btn-primary" onClick={() => setEditing({ b: null })}>
            <IconPlus /> Tulis Berita
          </button>
        }
      />

      <div className="relative mb-4">
        <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" />
        <input className="input pl-11" placeholder="Cari judul atau kategori…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!items ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/50"><Spinner /> Memuat berita…</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/55">
          {items.length ? "Tidak ada berita yang cocok." : "Belum ada berita. Mulai dengan menulis berita pertama."}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((b) => (
            <li key={b.id}>
              <button onClick={() => setEditing({ b })} className="card group flex h-full w-full flex-col overflow-hidden text-left transition hover:border-brand-400">
                <div className="relative aspect-[16/9] bg-paper-2">
                  {b.cover && <img src={cloudinaryThumb(b.cover, 640)} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                  <span className={`absolute top-2 left-2 rounded-sm px-2 py-0.5 text-[11px] font-bold uppercase ${b.published ? "bg-brand-700 text-white" : "bg-gold-400 text-ink"}`}>
                    {b.published ? "Terbit" : "Draf"}
                  </span>
                  {b.lampiran.length > 0 && (
                    <span className="absolute top-2 right-2 flex items-center gap-1 rounded-sm bg-ink/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      <IconFile width={12} height={12} /> {b.lampiran.length}
                    </span>
                  )}
                </div>
                <div className="flex-1 p-4">
                  <p className="text-xs font-semibold text-ink/50">
                    {b.kategori && <span className="text-brand-700">{b.kategori} · </span>}
                    {formatTanggal(b.tanggal, { short: true })}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xl leading-tight font-bold">{b.judul}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <BeritaEditor
          key={editing.b?.id ?? "__baru"}
          berita={editing.b}
          kategori={kategori}
          onClose={() => setEditing(null)}
          onSaved={() => {
            clearLatestBeritaCache();
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function BeritaEditor({
  berita,
  kategori,
  onClose,
  onSaved,
}: {
  berita: Berita | null;
  kategori: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [judul, setJudul] = useState(berita?.judul ?? "");
  const [kat, setKat] = useState(berita?.kategori ?? kategori[0] ?? "");
  const [tanggal, setTanggal] = useState(() => toInputDate(berita?.tanggal ?? new Date()));
  const [penulis, setPenulis] = useState(berita?.penulis ?? "");
  const [ringkasan, setRingkasan] = useState(berita?.ringkasan ?? "");
  const [cover, setCover] = useState(berita?.cover ?? "");
  const [lampiran, setLampiran] = useState<LampiranBerita[]>(berita?.lampiran ?? []);
  const [isi, setIsi] = useState(berita?.isi ?? "");
  const [published, setPublished] = useState(berita?.published ?? false);
  const [tab, setTab] = useState<"tulis" | "pratinjau">("tulis");
  const [busy, setBusy] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingInlineImg, setUploadingInlineImg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const lampiranInputRef = useRef<HTMLInputElement>(null);
  const inlineImgInputRef = useRef<HTMLInputElement>(null);

  const onPickLampiran = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadingFile(true);
    setError(null);
    try {
      const added: LampiranBerita[] = [];
      for (const f of Array.from(files)) {
        const uploaded = await uploadFileToCloudinary(f, { scope: "lampiran" });
        added.push({
          nama: uploaded.nama,
          url: uploaded.url,
          ukuran: uploaded.ukuran,
          tipe: uploaded.tipe,
        });
      }
      setLampiran((prev) => [...prev, ...added]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploadingFile(false);
      if (lampiranInputRef.current) lampiranInputRef.current.value = "";
    }
  };

  const onInsertInlineImage = async (file?: File) => {
    if (!file) return;
    setUploadingInlineImg(true);
    setError(null);
    try {
      const url = await uploadImageToCloudinary(file, { scope: "berita", maxDim: 1400, quality: 0.82 });
      const tag = `\n\n![Gambar berita](${url})\n\n`;
      setIsi((prev) => (prev.trim() ? `${prev.trimEnd()}${tag}` : `![Gambar berita](${url})\n\n`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploadingInlineImg(false);
      if (inlineImgInputRef.current) inlineImgInputRef.current.value = "";
    }
  };

  const save = async () => {
    setError(null);
    if (!judul.trim()) return setError("Judul wajib diisi.");
    if (!isi.trim()) return setError("Isi berita wajib diisi.");
    const d = new Date((tanggal || toInputDate(new Date())) + "T08:00:00");
    setBusy(true);
    try {
      await adminSaveBerita(berita?.id ?? null, {
        judul: judul.trim(),
        kategori: kat.trim(),
        penulis: penulis.trim(),
        ringkasan: ringkasan.trim(),
        cover,
        lampiran: lampiran.map((l) => ({
          ...l,
          nama: l.nama.trim() || "Lampiran",
        })),
        isi: isi.trim(),
        published,
        tanggal: d,
      });
      onSaved();
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!berita) return;
    setBusy(true);
    try {
      await adminDeleteBerita(berita.id);
      onSaved();
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  const anyBusy = busy || uploadingFile || uploadingInlineImg;

  return (
    <Modal
      open
      wide
      title={berita ? "Ubah Berita" : "Tulis Berita"}
      onClose={anyBusy ? () => {} : onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 pb-1 sm:flex-row sm:items-center sm:justify-between">
          {berita ? (
            confirmDel ? (
              <div className="flex gap-2">
                <button className="btn-danger flex-1" onClick={remove} disabled={anyBusy}>Ya, hapus</button>
                <button className="btn-outline flex-1" onClick={() => setConfirmDel(false)}>Batal</button>
              </div>
            ) : (
              <button className="btn-ghost text-red-700" onClick={() => setConfirmDel(true)} disabled={anyBusy}>
                <IconTrash /> Hapus
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button className="btn-outline flex-1 sm:flex-none" onClick={onClose} disabled={anyBusy}>Batal</button>
            <button className="btn-primary flex-1 sm:flex-none" onClick={save} disabled={anyBusy}>
              {busy && <Spinner />} {published ? "Simpan & Terbitkan" : "Simpan Draf"}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div>
            <label className="label" htmlFor="b_judul">Judul</label>
            <input id="b_judul" className="input font-semibold" value={judul} onChange={(e) => setJudul(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="b_ringkasan">Ringkasan <span className="font-normal text-ink/45">(tampil di daftar berita &amp; hasil pencarian Google)</span></label>
            <textarea id="b_ringkasan" className="input" rows={2} maxLength={300} value={ringkasan} onChange={(e) => setRingkasan(e.target.value)} />
          </div>
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Isi Berita</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inlineImgInputRef.current?.click()}
                  disabled={anyBusy}
                  className="btn-outline min-h-8 px-2.5 py-1 text-xs"
                >
                  {uploadingInlineImg ? <Spinner className="h-3.5 w-3.5" /> : <IconImage width={14} height={14} />}
                  Sisipkan Gambar
                </button>
                <input
                  ref={inlineImgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onInsertInlineImage(e.target.files?.[0])}
                />
                <div className="flex rounded-md border border-ink/15 p-0.5 text-xs font-semibold">
                  {(["tulis", "pratinjau"] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setTab(t)} className={`rounded px-3 py-1 capitalize ${tab === t ? "bg-ink text-white" : "text-ink/60"}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {tab === "tulis" ? (
              <>
                <textarea className="input min-h-72 font-[inherit] leading-relaxed" value={isi} onChange={(e) => setIsi(e.target.value)} />
                <p className="mt-1.5 text-xs leading-relaxed text-ink/50">
                  Pisahkan paragraf dengan baris kosong. Format: <code>## Subjudul</code>, <code>**tebal**</code>, <code>*miring*</code>,{" "}
                  <code>- daftar</code>, <code>&gt; kutipan</code>, <code>[teks](https://tautan)</code>, <code>![keterangan](https://gambar)</code>
                </p>
              </>
            ) : (
              <div className="min-h-72 rounded-md border border-ink/15 bg-white p-4">
                {isi.trim() ? <RichText text={isi} /> : <p className="text-sm text-ink/40">Belum ada isi.</p>}
              </div>
            )}
          </div>

          {/* Lampiran File / Dokumen */}
          <div className="rounded-md border border-ink/15 bg-paper/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-ink">Lampiran File / Dokumen (opsional)</p>
                <p className="text-xs text-ink/55">Lampirkan PDF surat edaran, juknis, brosur, atau dokumen unduhan (maks. 10 MB/berkas).</p>
              </div>
              <button
                type="button"
                onClick={() => lampiranInputRef.current?.click()}
                disabled={anyBusy}
                className="btn-outline min-h-9 px-3 py-1.5 text-xs"
              >
                {uploadingFile ? <Spinner className="h-4 w-4" /> : <IconUpload width={15} height={15} />}
                {uploadingFile ? "Mengunggah…" : "Tambah File"}
              </button>
              <input
                ref={lampiranInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt,.csv,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => onPickLampiran(e.target.files)}
              />
            </div>

            {lampiran.length > 0 && (
              <ul className="mt-3 space-y-2">
                {lampiran.map((item, idx) => (
                  <li key={`${item.url}-${idx}`} className="flex items-center gap-2 rounded-md border border-ink/10 bg-white p-2.5">
                    <IconFile width={18} height={18} className="shrink-0 text-brand-700" />
                    <input
                      className="min-w-0 flex-1 rounded border border-transparent px-2 py-1 text-sm font-medium outline-none focus:border-brand-500 focus:bg-paper"
                      value={item.nama}
                      placeholder="Nama dokumen"
                      onChange={(e) =>
                        setLampiran((prev) =>
                          prev.map((x, j) => (j === idx ? { ...x, nama: e.target.value } : x)),
                        )
                      }
                    />
                    {item.ukuran ? (
                      <span className="hidden shrink-0 text-xs text-ink/50 sm:inline">{formatFileSize(item.ukuran)}</span>
                    ) : null}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Buka
                    </a>
                    <button
                      type="button"
                      className="rounded p-1 text-red-700 hover:bg-red-50"
                      aria-label="Hapus lampiran"
                      onClick={() => setLampiran((prev) => prev.filter((_, j) => j !== idx))}
                    >
                      <IconTrash width={15} height={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Toggle label={published ? "Status: TERBIT" : "Status: DRAF"} checked={published} onChange={setPublished} />
          <div>
            <span className="label">Gambar Sampul</span>
            <ImageInput value={cover} onChange={setCover} scope="berita" maxDim={1400} quality={0.82} />
          </div>
          <div>
            <label className="label" htmlFor="b_kat">Kategori</label>
            <input id="b_kat" className="input" list="kategori-list" value={kat} onChange={(e) => setKat(e.target.value)} />
            <datalist id="kategori-list">
              {kategori.map((k) => <option key={k} value={k} />)}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="b_tgl">Tanggal</label>
            <input id="b_tgl" type="date" className="input" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="b_penulis">Penulis</label>
            <input id="b_penulis" className="input" value={penulis} onChange={(e) => setPenulis(e.target.value)} placeholder="Contoh: Tim Media PN Darma" />
          </div>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
    </Modal>
  );
}
