"use client";

/* eslint-disable @next/next/no-img-element -- foto data URL */
import { useCallback, useEffect, useMemo, useState } from "react";
import ImageInput from "@/components/admin/ImageInput";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import { IconCheck, IconEdit, IconPlus, IconTrash, IconX, Spinner } from "@/components/icons";
import { cloudinaryThumb } from "@/lib/cloudinary";
import { firebaseErrorMessage, formatDateTime } from "@/lib/data";
import {
  adminDeleteTestimoni,
  adminListTestimoni,
  adminSaveTestimoni,
  adminSetStatusTestimoni,
  BATAS_KATA,
  PERAN_SARAN,
} from "@/lib/testimoni";
import type { StatusTestimoni, Testimoni } from "@/lib/types";

export default function AdminTestimoniPage() {
  const [items, setItems] = useState<Testimoni[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<StatusTestimoni>("menunggu");
  const [editing, setEditing] = useState<{ t: Testimoni | null } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await adminListTestimoni());
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      menunggu: (items ?? []).filter((t) => t.status === "menunggu").length,
      tampil: (items ?? []).filter((t) => t.status === "tampil").length,
    }),
    [items],
  );
  const list = (items ?? []).filter((t) => t.status === tab);

  const setStatus = async (t: Testimoni, status: StatusTestimoni) => {
    setBusyId(t.id);
    try {
      await adminSetStatusTestimoni(t.id, status);
      setItems((p) => (p ?? []).map((x) => (x.id === t.id ? { ...x, status } : x)));
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (t: Testimoni) => {
    if (!confirm(`Hapus kesan dari ${t.nama}?`)) return;
    setBusyId(t.id);
    try {
      await adminDeleteTestimoni(t.id, t.foto);
      setItems((p) => (p ?? []).filter((x) => x.id !== t.id));
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Kata Mereka"
        description="Kesan dari pengunjung masuk ke antrean dan baru tampil di beranda setelah Anda setujui."
        actions={
          <button className="btn-primary" onClick={() => setEditing({ t: null })}>
            <IconPlus /> Tambah Kesan
          </button>
        }
      />

      <div className="mb-5 flex gap-1 border-b border-ink/10">
        {(
          [
            ["menunggu", "Menunggu Persetujuan"],
            ["tampil", "Ditampilkan"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`-mb-px flex items-center gap-2 border-b-[3px] px-3 py-2.5 text-sm font-semibold ${
              tab === k ? "border-brand-700 text-brand-700" : "border-transparent text-ink/55"
            }`}
          >
            {label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${k === "menunggu" && counts.menunggu ? "bg-gold-400 text-ink" : "bg-paper-2 text-ink/60"}`}>
              {counts[k]}
            </span>
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!items ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/50"><Spinner /> Memuat…</div>
      ) : list.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/55">
          {tab === "menunggu" ? "Tidak ada kesan yang menunggu persetujuan." : "Belum ada kesan yang ditampilkan."}
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => (
            <li key={t.id} className="card flex flex-col p-4">
              <div className="flex items-center gap-3">
                {t.foto ? (
                  <img src={cloudinaryThumb(t.foto, 160)} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white">
                    {t.nama.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold">{t.nama}</p>
                  <p className="truncate text-xs font-semibold text-brand-700">{t.peran}</p>
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed whitespace-pre-line text-ink/80">&ldquo;{t.kata}&rdquo;</p>
              <p className="mt-3 text-xs text-ink/45">{formatDateTime(t.createdAt)}</p>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
                {t.status === "menunggu" ? (
                  <button className="btn-primary min-h-9 flex-1 py-1.5" disabled={busyId === t.id} onClick={() => setStatus(t, "tampil")}>
                    {busyId === t.id ? <Spinner className="h-4 w-4" /> : <IconCheck width={16} height={16} />} Setujui
                  </button>
                ) : (
                  <button className="btn-outline min-h-9 flex-1 py-1.5" disabled={busyId === t.id} onClick={() => setStatus(t, "menunggu")}>
                    <IconX width={16} height={16} /> Sembunyikan
                  </button>
                )}
                <button className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => setEditing({ t })} aria-label="Ubah">
                  <IconEdit width={16} height={16} />
                </button>
                <button className="btn-ghost min-h-9 px-3 py-1.5 text-red-700" disabled={busyId === t.id} onClick={() => remove(t)} aria-label="Hapus">
                  <IconTrash width={16} height={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Editor
          key={editing.t?.id ?? "__baru"}
          t={editing.t}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function Editor({ t, onClose, onSaved }: { t: Testimoni | null; onClose: () => void; onSaved: () => void }) {
  const [nama, setNama] = useState(t?.nama ?? "");
  const [peran, setPeran] = useState(t?.peran ?? "");
  const [kata, setKata] = useState(t?.kata ?? "");
  const [foto, setFoto] = useState(t?.foto ?? "");
  const [tampil, setTampil] = useState(t ? t.status === "tampil" : true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!nama.trim() || !kata.trim()) return setError("Nama dan kesan wajib diisi.");
    setBusy(true);
    try {
      await adminSaveTestimoni(t?.id ?? null, { nama, peran, kata, foto, status: tampil ? "tampil" : "menunggu" });
      onSaved();
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={t ? "Ubah Kesan" : "Tambah Kesan"}
      onClose={busy ? () => {} : onClose}
      footer={
        <div className="flex gap-2 pb-1 sm:justify-end">
          <button className="btn-outline flex-1 sm:flex-none" onClick={onClose} disabled={busy}>Batal</button>
          <button className="btn-primary flex-1 sm:flex-none" onClick={save} disabled={busy}>
            {busy && <Spinner />} Simpan
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <div>
          <span className="label">Foto</span>
          <ImageInput value={foto} onChange={setFoto} scope="testimoni" maxDim={400} quality={0.82} aspect="aspect-square" label="Pilih foto" />
        </div>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="t_nama">Nama</label>
            <input id="t_nama" className="input" value={nama} onChange={(e) => setNama(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="t_peran">Sebagai</label>
            <input id="t_peran" className="input" list="t_peran_list" value={peran} onChange={(e) => setPeran(e.target.value)} />
            <datalist id="t_peran_list">
              {PERAN_SARAN.map((p) => <option key={p} value={p} />)}
            </datalist>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="t_kata">Kesan &amp; pesan</label>
          <textarea id="t_kata" className="input" rows={4} maxLength={BATAS_KATA} value={kata} onChange={(e) => setKata(e.target.value)} />
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" className="h-5 w-5 accent-brand-700" checked={tampil} onChange={(e) => setTampil(e.target.checked)} />
          Langsung tampilkan di beranda
        </label>
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{error}</p>}
      </div>
    </Modal>
  );
}
