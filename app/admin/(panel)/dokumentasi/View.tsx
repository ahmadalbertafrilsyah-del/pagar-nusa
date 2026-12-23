"use client";

/* eslint-disable @next/next/no-img-element -- foto dari Cloudinary */
import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import { IconImage, IconPlus, IconStar, IconTrash, IconUpload, Spinner } from "@/components/icons";
import { cloudinaryThumb, uploadImageToCloudinary } from "@/lib/cloudinary";
import {
  adminAddFoto,
  adminDeleteFoto,
  adminDeleteKegiatan,
  adminSaveKegiatan,
  adminSetCover,
  adminUpdateFoto,
  formatTanggal,
  listFoto,
  listKegiatan,
  toInputDate,
} from "@/lib/content";
import { firebaseErrorMessage } from "@/lib/data";
import type { Foto, Kegiatan } from "@/lib/types";

export default function AdminDokumentasiPage() {
  const [items, setItems] = useState<Kegiatan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ k: Kegiatan | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listKegiatan());
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Dokumentasi Kegiatan"
        description={items ? `${items.length} album` : "Memuat…"}
        actions={
          <button className="btn-primary" onClick={() => setEditing({ k: null })}>
            <IconPlus /> Album Baru
          </button>
        }
      />
      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!items ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/50"><Spinner /> Memuat album…</div>
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/55">Belum ada album. Buat album untuk mulai mengunggah foto kegiatan.</div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {items.map((k) => (
            <li key={k.id}>
              <button onClick={() => setEditing({ k })} className="card group block w-full overflow-hidden text-left transition hover:border-brand-400">
                <div className="relative aspect-[4/3] bg-paper-2">
                  {k.cover ? (
                    <img src={cloudinaryThumb(k.cover, 640)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <IconImage className="absolute inset-0 m-auto text-ink/25" width={32} height={32} />
                  )}
                  <span className="absolute top-2 right-2 rounded-sm bg-ink/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">{k.jumlahFoto} foto</span>
                </div>
                <div className="p-3">
                  <p className="text-xs text-ink/50">{formatTanggal(k.tanggal, { short: true })}</p>
                  <p className="mt-0.5 line-clamp-2 text-lg leading-tight font-bold">{k.judul}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AlbumEditor
          key={editing.k?.id ?? "__baru"}
          kegiatan={editing.k}
          onClose={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function AlbumEditor({ kegiatan, onClose }: { kegiatan: Kegiatan | null; onClose: () => void }) {
  const [id, setId] = useState<string | null>(kegiatan?.id ?? null);
  const [judul, setJudul] = useState(kegiatan?.judul ?? "");
  const [tanggal, setTanggal] = useState(kegiatan?.tanggal || toInputDate(new Date()));
  const [lokasi, setLokasi] = useState(kegiatan?.lokasi ?? "");
  const [deskripsi, setDeskripsi] = useState(kegiatan?.deskripsi ?? "");
  const [cover, setCover] = useState(kegiatan?.cover ?? "");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [loadingFotos, setLoadingFotos] = useState(!!kegiatan);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!kegiatan) return;
    listFoto(kegiatan.id)
      .then(setFotos)
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }))
      .finally(() => setLoadingFotos(false));
  }, [kegiatan]);

  const saveMeta = async () => {
    if (!judul.trim()) {
      setMsg({ ok: false, text: "Judul kegiatan wajib diisi." });
      return null;
    }
    setBusy(true);
    setMsg(null);
    try {
      const newId = await adminSaveKegiatan(id, { judul: judul.trim(), tanggal, lokasi: lokasi.trim(), deskripsi: deskripsi.trim() });
      setId(newId);
      setMsg({ ok: true, text: id ? "Informasi album disimpan." : "Album dibuat. Sekarang unggah foto-fotonya." });
      return newId;
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const albumId = id ?? (await saveMeta());
    if (!albumId) return;
    setBusy(true);
    setMsg(null);
    const list = Array.from(files);
    let order = fotos.reduce((m, f) => Math.max(m, f.order), 0);
    let currentCover = cover;
    let gagal = 0;
    let lastError = "";
    for (let i = 0; i < list.length; i++) {
      setProgress(`Mengunggah ${i + 1} dari ${list.length}…`);
      try {
        const src = await uploadImageToCloudinary(list[i], { scope: "dokumentasi", maxDim: 1800, quality: 0.84 });
        const thumb = cloudinaryThumb(src, 720);
        const setAsCover = !currentCover;
        const f = await adminAddFoto(albumId, { src, thumb, caption: "", order: ++order }, setAsCover);
        if (setAsCover) {
          currentCover = thumb;
          setCover(thumb);
        }
        setFotos((p) => [...p, f]);
      } catch (e) {
        gagal++;
        lastError = (e as Error).message;
      }
    }
    setProgress(null);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    setMsg(
      gagal
        ? { ok: false, text: `${gagal} foto gagal diunggah.${lastError ? ` (${lastError})` : ""}` }
        : { ok: true, text: `${list.length} foto berhasil diunggah ke Cloudinary.` },
    );
  };

  const makeCover = async (f: Foto) => {
    if (!id) return;
    setBusy(true);
    try {
      const thumb = cloudinaryThumb(f.src, 720);
      await adminSetCover(id, thumb);
      setCover(thumb);
      setMsg({ ok: true, text: "Sampul album diperbarui." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const removeFoto = async (f: Foto) => {
    if (!id || !confirm("Hapus foto ini?")) return;
    try {
      await adminDeleteFoto(id, f.id, f.src);
      setFotos((p) => p.filter((x) => x.id !== f.id));
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    }
  };

  const removeAlbum = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await adminDeleteKegiatan(id);
      onClose();
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      wide
      title={id ? "Kelola Album" : "Album Baru"}
      onClose={busy ? () => {} : onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 pb-1 sm:flex-row sm:items-center sm:justify-between">
          {id ? (
            confirmDel ? (
              <div className="flex gap-2">
                <button className="btn-danger flex-1" onClick={removeAlbum} disabled={busy}>Hapus album &amp; semua foto</button>
                <button className="btn-outline" onClick={() => setConfirmDel(false)}>Batal</button>
              </div>
            ) : (
              <button className="btn-ghost text-red-700" onClick={() => setConfirmDel(true)} disabled={busy}>
                <IconTrash /> Hapus album
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button className="btn-outline flex-1 sm:flex-none" onClick={onClose} disabled={busy}>Selesai</button>
            <button className="btn-primary flex-1 sm:flex-none" onClick={saveMeta} disabled={busy}>
              {busy && !progress && <Spinner />} {id ? "Simpan Info" : "Buat Album"}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="k_judul">Nama Kegiatan</label>
          <input id="k_judul" className="input font-semibold" value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Ujian Kenaikan Tingkat 2026" />
        </div>
        <div>
          <label className="label" htmlFor="k_tgl">Tanggal</label>
          <input id="k_tgl" type="date" className="input" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="k_lok">Lokasi</label>
          <input id="k_lok" className="input" value={lokasi} onChange={(e) => setLokasi(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="k_desk">Deskripsi (opsional)</label>
          <textarea id="k_desk" className="input" rows={2} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} />
        </div>
      </div>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xl font-bold">Foto <span className="text-ink/40">({fotos.length})</span></p>
          <button className="btn-primary" onClick={() => fileRef.current?.click()} disabled={busy}>
            {progress ? <Spinner /> : <IconUpload width={18} height={18} />} {progress ?? "Unggah Foto"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        </div>
        <p className="mb-4 text-xs text-ink/50">Bisa memilih banyak foto sekaligus. Foto disimpan otomatis ke CDN Cloudinary.</p>

        {msg && <p className={`mb-4 rounded-md px-4 py-2.5 text-sm font-medium ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}

        {loadingFotos ? (
          <div className="flex items-center justify-center gap-2 p-8 text-ink/50"><Spinner /> Memuat foto…</div>
        ) : fotos.length === 0 ? (
          <button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-ink/25 p-10 text-sm font-semibold text-ink/50 hover:bg-paper"
          >
            <IconUpload width={28} height={28} /> Pilih foto kegiatan
          </button>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {fotos.map((f) => (
              <li key={f.id} className="overflow-hidden rounded-md border border-ink/10 bg-white">
                <div className="relative aspect-square bg-paper-2">
                  <img src={cloudinaryThumb(f.src, 520)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute top-1.5 right-1.5 flex gap-1">
                    <button onClick={() => makeCover(f)} disabled={busy} title="Jadikan sampul" aria-label="Jadikan sampul" className="flex h-8 w-8 items-center justify-center rounded-md bg-white/90 text-gold-600 shadow hover:bg-white">
                      <IconStar width={16} height={16} />
                    </button>
                    <button onClick={() => removeFoto(f)} disabled={busy} title="Hapus" aria-label="Hapus foto" className="flex h-8 w-8 items-center justify-center rounded-md bg-white/90 text-red-700 shadow hover:bg-white">
                      <IconTrash width={16} height={16} />
                    </button>
                  </div>
                </div>
                <input
                  className="w-full border-t border-ink/10 px-2.5 py-2 text-xs outline-none focus:bg-paper"
                  placeholder="Tulis keterangan…"
                  defaultValue={f.caption}
                  onBlur={(e) => {
                    const caption = e.target.value.trim();
                    if (id && caption !== f.caption) {
                      adminUpdateFoto(id, f.id, { caption }).catch(() => setMsg({ ok: false, text: "Gagal menyimpan keterangan." }));
                      setFotos((p) => p.map((x) => (x.id === f.id ? { ...x, caption } : x)));
                    }
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
