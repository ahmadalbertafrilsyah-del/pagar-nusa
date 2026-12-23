"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau foto pengurus dari Cloudinary */
import { useEffect, useState } from "react";
import ImageInput from "@/components/admin/ImageInput";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import {
  IconDown,
  IconEdit,
  IconPlus,
  IconStructure,
  IconTrash,
  IconUp,
  Spinner,
} from "@/components/icons";
import { cloudinaryThumb, deleteFromCloudinary } from "@/lib/cloudinary";
import { firebaseErrorMessage } from "@/lib/data";
import { clearConfigCache } from "@/lib/hooks";
import {
  getStrukturPengurus,
  saveStrukturPengurus,
  TEMPLATE_BAGIAN_KOSONG,
} from "@/lib/pengurus";
import type {
  AnggotaPengurus,
  BagianPengurus,
  GayaBagianPengurus,
  StrukturPengurus,
} from "@/lib/types";

function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

type EditingMember = {
  bagianId: string;
  namaBagian: string;
  member: AnggotaPengurus | null;
};

export default function AdminPengurusPage() {
  const [struktur, setStruktur] = useState<StrukturPengurus | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingMember, setEditingMember] = useState<EditingMember | null>(null);

  useEffect(() => {
    getStrukturPengurus()
      .then(setStruktur)
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (!struktur) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-600">{msg.text}</span> : <><Spinner /> Memuat struktural pengurus…</>}
      </div>
    );
  }

  const markChanged = (next: StrukturPengurus) => {
    setStruktur(next);
    setDirty(true);
    setMsg(null);
  };

  const addBagian = (preset?: Omit<BagianPengurus, "id">) => {
    const newBagian: BagianPengurus = preset
      ? { ...preset, id: uid("bag"), anggota: [] }
      : {
          id: uid("bag"),
          namaBagian: "Bagian Baru",
          deskripsi: "",
          gaya: struktur.bagian.length === 0 ? "utama" : "grid",
          anggota: [],
        };
    markChanged({ ...struktur, bagian: [...struktur.bagian, newBagian] });
  };

  const applyTemplate = () => {
    const created: BagianPengurus[] = TEMPLATE_BAGIAN_KOSONG.map((t) => ({
      ...t,
      id: uid("bag"),
      anggota: [],
    }));
    markChanged({ ...struktur, bagian: [...struktur.bagian, ...created] });
  };

  const updateBagian = (id: string, patch: Partial<BagianPengurus>) => {
    markChanged({
      ...struktur,
      bagian: struktur.bagian.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const moveBagian = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= struktur.bagian.length) return;
    const next = [...struktur.bagian];
    [next[idx], next[j]] = [next[j], next[idx]];
    markChanged({ ...struktur, bagian: next });
  };

  const removeBagian = (b: BagianPengurus) => {
    if (b.anggota.length > 0 && !confirm(`Hapus bagian "${b.namaBagian}" beserta ${b.anggota.length} pengurus di dalamnya?`)) {
      return;
    }
    const urls = b.anggota.map((a) => a.foto).filter(Boolean);
    if (urls.length) void deleteFromCloudinary(urls);
    markChanged({
      ...struktur,
      bagian: struktur.bagian.filter((x) => x.id !== b.id),
    });
  };

  const saveMember = (bagianId: string, item: AnggotaPengurus, isNew: boolean) => {
    markChanged({
      ...struktur,
      bagian: struktur.bagian.map((b) => {
        if (b.id !== bagianId) return b;
        return {
          ...b,
          anggota: isNew
            ? [...b.anggota, item]
            : b.anggota.map((a) => (a.id === item.id ? item : a)),
        };
      }),
    });
    setEditingMember(null);
  };

  const moveMember = (bagianId: string, idx: number, dir: -1 | 1) => {
    markChanged({
      ...struktur,
      bagian: struktur.bagian.map((b) => {
        if (b.id !== bagianId) return b;
        const j = idx + dir;
        if (j < 0 || j >= b.anggota.length) return b;
        const next = [...b.anggota];
        [next[idx], next[j]] = [next[j], next[idx]];
        return { ...b, anggota: next };
      }),
    });
  };

  const removeMember = (bagianId: string, m: AnggotaPengurus) => {
    if (!confirm(`Hapus ${m.nama} (${m.jabatan}) dari daftar pengurus?`)) return;
    if (m.foto) void deleteFromCloudinary(m.foto);
    markChanged({
      ...struktur,
      bagian: struktur.bagian.map((b) =>
        b.id === bagianId ? { ...b, anggota: b.anggota.filter((a) => a.id !== m.id) } : b,
      ),
    });
  };

  const saveAll = async () => {
    for (const b of struktur.bagian) {
      if (!b.namaBagian.trim()) {
        setMsg({ ok: false, text: "Setiap bagian harus memiliki Nama Bagian." });
        return;
      }
    }
    setBusy(true);
    setMsg(null);
    try {
      await saveStrukturPengurus(struktur);
      clearConfigCache();
      setDirty(false);
      setMsg({ ok: true, text: "Struktural pengurus berhasil disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const totalAnggota = struktur.bagian.reduce((acc, b) => acc + b.anggota.length, 0);

  return (
    <>
      <PageHeader
        title="Struktural Pengurus"
        description={`${struktur.bagian.length} bagian · ${totalAnggota} pengurus. Susun bagian kepengurusan secara bebas sesuai struktur rayon Anda.`}
        actions={
          <>
            <a href="/profil#struktural" target="_blank" className="btn-outline">
              Lihat di Profil
            </a>
            <button type="button" className="btn-primary" onClick={() => addBagian()}>
              <IconPlus /> Tambah Bagian
            </button>
          </>
        }
      />

      {/* Masa Khidmat / Periode */}
      <div className="card mb-5 p-4 sm:p-5">
        <label htmlFor="st_periode" className="label">
          Masa Khidmat / Periode Kepengurusan <span className="font-normal text-ink/45">(opsional)</span>
        </label>
        <input
          id="st_periode"
          className="input max-w-md"
          placeholder="Contoh: Masa Khidmat 2026 – 2027"
          value={struktur.periode}
          onChange={(e) => markChanged({ ...struktur, periode: e.target.value })}
        />
      </div>

      {/* Daftar Bagian */}
      {struktur.bagian.length === 0 ? (
        <div className="card p-8 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <IconStructure width={26} height={26} />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">Belum Ada Bagian Struktural</h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-ink/60">
            Anda bebas membuat bagian sendiri (seperti Pelindung &amp; Pembina, Pengurus Harian, Dewan Pelatih, Bidang Kaderisasi, Bidang Humas &amp; Media, dll.) lalu menambahkan nama dan foto pengurus di dalamnya.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button type="button" className="btn-primary" onClick={applyTemplate}>
              <IconStructure width={18} height={18} /> Buat Kerangka Bagian Standar
            </button>
            <button type="button" className="btn-outline" onClick={() => addBagian()}>
              <IconPlus width={18} height={18} /> Buat Bagian Manual
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {struktur.bagian.map((b, idx) => (
            <section key={b.id} className="card overflow-hidden">
              {/* Kepala Bagian */}
              <div className="border-b border-ink/10 bg-paper/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="flex flex-col rounded-md border border-ink/10 bg-white">
                    <button
                      type="button"
                      className="p-1.5 text-ink/50 hover:bg-paper hover:text-ink disabled:opacity-30"
                      onClick={() => moveBagian(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Geser bagian ke atas"
                    >
                      <IconUp width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      className="border-t border-ink/10 p-1.5 text-ink/50 hover:bg-paper hover:text-ink disabled:opacity-30"
                      onClick={() => moveBagian(idx, 1)}
                      disabled={idx === struktur.bagian.length - 1}
                      aria-label="Geser bagian ke bawah"
                    >
                      <IconDown width={16} height={16} />
                    </button>
                  </div>

                  <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-xs font-semibold text-ink/60">Nama Bagian</label>
                      <input
                        className="input py-2 font-bold"
                        placeholder="Contoh: Pengurus Harian"
                        value={b.namaBagian}
                        onChange={(e) => updateBagian(b.id, { namaBagian: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-semibold text-ink/60">Keterangan Bagian (opsional)</label>
                      <input
                        className="input py-2 text-sm"
                        placeholder="Contoh: Ketua, Sekretaris, Bendahara"
                        value={b.deskripsi ?? ""}
                        onChange={(e) => updateBagian(b.id, { deskripsi: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-ink/60">Gaya Tampilan</label>
                      <select
                        className="input py-2 text-sm font-medium"
                        value={b.gaya}
                        onChange={(e) => updateBagian(b.id, { gaya: e.target.value as GayaBagianPengurus })}
                      >
                        <option value="utama">Kartu Utama (Pimpinan)</option>
                        <option value="grid">Grid Anggota / Bidang</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeBagian(b)}
                    className="btn-ghost min-h-9 px-2.5 text-red-700 hover:bg-red-50"
                    title="Hapus bagian ini"
                    aria-label="Hapus bagian"
                  >
                    <IconTrash width={17} height={17} />
                  </button>
                </div>
              </div>

              {/* Daftar Anggota di Bagian ini */}
              <div className="p-4 sm:p-5">
                {b.anggota.length === 0 ? (
                  <p className="rounded-md border border-dashed border-ink/20 bg-paper/50 p-5 text-center text-sm text-ink/55">
                    Belum ada pengurus di bagian <b>{b.namaBagian || "ini"}</b>.
                  </p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {b.anggota.map((m, mIdx) => {
                      const initials = m.nama
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase())
                        .join("");
                      return (
                        <li
                          key={m.id}
                          className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white p-3 shadow-2xs"
                        >
                          {m.foto ? (
                            <img
                              src={cloudinaryThumb(m.foto, 200)}
                              alt={m.nama}
                              className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-brand-100"
                            />
                          ) : (
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white ring-2 ring-brand-100">
                              {initials || "?"}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold tracking-wide text-brand-700 uppercase">
                              {m.jabatan}
                            </p>
                            <p className="truncate text-sm font-bold text-ink">{m.nama}</p>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <div className="flex flex-col">
                              <button
                                type="button"
                                className="rounded p-0.5 text-ink/40 hover:bg-paper hover:text-ink disabled:opacity-25"
                                disabled={mIdx === 0}
                                onClick={() => moveMember(b.id, mIdx, -1)}
                                aria-label="Geser naik"
                              >
                                <IconUp width={14} height={14} />
                              </button>
                              <button
                                type="button"
                                className="rounded p-0.5 text-ink/40 hover:bg-paper hover:text-ink disabled:opacity-25"
                                disabled={mIdx === b.anggota.length - 1}
                                onClick={() => moveMember(b.id, mIdx, 1)}
                                aria-label="Geser turun"
                              >
                                <IconDown width={14} height={14} />
                              </button>
                            </div>
                            <button
                              type="button"
                              className="rounded p-1.5 text-ink/65 hover:bg-paper hover:text-ink"
                              onClick={() =>
                                setEditingMember({
                                  bagianId: b.id,
                                  namaBagian: b.namaBagian,
                                  member: m,
                                })
                              }
                              aria-label="Ubah pengurus"
                            >
                              <IconEdit width={15} height={15} />
                            </button>
                            <button
                              type="button"
                              className="rounded p-1.5 text-red-700 hover:bg-red-50"
                              onClick={() => removeMember(b.id, m)}
                              aria-label="Hapus pengurus"
                            >
                              <IconTrash width={15} height={15} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-3">
                  <button
                    type="button"
                    className="btn-outline min-h-9 py-1.5 text-xs sm:text-sm"
                    onClick={() =>
                      setEditingMember({
                        bagianId: b.id,
                        namaBagian: b.namaBagian || "Bagian",
                        member: null,
                      })
                    }
                  >
                    <IconPlus width={16} height={16} /> Tambah Pengurus di {b.namaBagian || "Bagian Ini"}
                  </button>
                </div>
              </div>
            </section>
          ))}

          <button type="button" className="btn-outline w-full border-dashed py-3" onClick={() => addBagian()}>
            <IconPlus width={18} height={18} /> Tambah Bagian Struktural Baru
          </button>
        </div>
      )}

      {/* Bar Simpan */}
      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm font-medium ${msg ? (msg.ok ? "text-brand-700" : "text-red-600") : dirty ? "text-amber-700" : "text-ink/55"}`}>
            {msg?.text ?? (dirty ? "Ada perubahan struktural yang belum disimpan." : "Semua perubahan tersimpan.")}
          </p>
          <button type="button" className="btn-primary" onClick={saveAll} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Struktural
          </button>
        </div>
      </div>

      {editingMember && (
        <MemberModal
          key={editingMember.member?.id ?? "__new"}
          namaBagian={editingMember.namaBagian}
          initial={editingMember.member}
          onClose={() => setEditingMember(null)}
          onSave={(item) =>
            saveMember(editingMember.bagianId, item, editingMember.member === null)
          }
        />
      )}
    </>
  );
}

function MemberModal({
  namaBagian,
  initial,
  onClose,
  onSave,
}: {
  namaBagian: string;
  initial: AnggotaPengurus | null;
  onClose: () => void;
  onSave: (item: AnggotaPengurus) => void;
}) {
  const [jabatan, setJabatan] = useState(initial?.jabatan ?? "");
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [foto, setFoto] = useState(initial?.foto ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!jabatan.trim()) return setError("Jabatan wajib diisi (misalnya: Ketua Rayon, Sekretaris, Anggota).");
    if (!nama.trim()) return setError("Nama pengurus wajib diisi.");
    onSave({
      id: initial?.id ?? uid("agt"),
      jabatan: jabatan.trim(),
      nama: nama.trim(),
      foto,
    });
  };

  return (
    <Modal
      open
      title={initial ? `Ubah Pengurus — ${namaBagian}` : `Tambah Pengurus — ${namaBagian}`}
      onClose={onClose}
      footer={
        <div className="flex gap-2 pb-1 sm:justify-end">
          <button type="button" className="btn-outline flex-1 sm:flex-none" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={submit}>
            {initial ? "Perbarui" : "Tambahkan"}
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
        <div>
          <span className="label">Foto (opsional)</span>
          <ImageInput
            value={foto}
            onChange={setFoto}
            scope="pengurus"
            maxDim={600}
            quality={0.84}
            aspect="aspect-square"
            label="Unggah foto"
          />
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="m_jabatan" className="label">
              Jabatan <span className="text-red-500">*</span>
            </label>
            <input
              id="m_jabatan"
              className="input"
              placeholder="Contoh: Ketua Rayon / Koordinator / Pelatih"
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="m_nama" className="label">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              id="m_nama"
              className="input font-semibold"
              placeholder="Nama lengkap beserta gelar (bila ada)"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 sm:col-span-2">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
