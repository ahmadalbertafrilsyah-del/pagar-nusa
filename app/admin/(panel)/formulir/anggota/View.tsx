"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FieldEditor, { hasOptions, TYPE_LABEL } from "@/components/admin/FieldEditor";
import PageHeader from "@/components/admin/PageHeader";
import { IconLeft, IconPlus, Spinner } from "@/components/icons";
import { DEFAULT_FIELDS } from "@/lib/defaults";
import { firebaseErrorMessage, getFormFields, saveFormFields, syncPublicData } from "@/lib/data";
import { findKtaField } from "@/lib/kta";
import { clearConfigCache } from "@/lib/hooks";
import type { FieldType, FormField } from "@/lib/types";

/** ID unik untuk kolom baru (dipanggil hanya dari event handler). */
function newFieldId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}


export default function FormBuilderPage() {
  const [fields, setFields] = useState<FormField[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    getFormFields()
      .then(setFields)
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (!fields) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-600">{msg.text}</span> : <><Spinner /> Memuat formulir…</>}
      </div>
    );
  }

  const update = (id: string, patch: Partial<FormField>) => {
    setFields((fs) => fs!.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    setDirty(true);
    setMsg(null);
  };
  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[idx], next[j]] = [next[j], next[idx]];
    setFields(next);
    setDirty(true);
  };
  const remove = (id: string) => {
    setFields(fields.filter((f) => f.id !== id));
    setDirty(true);
  };
  const add = (type: FieldType) => {
    const id = newFieldId(type === "heading" ? "_h" : "k");
    const f: FormField = {
      id,
      label: "",
      type,
      required: false,
      options: hasOptions(type) ? ["Pilihan 1", "Pilihan 2"] : undefined,
      scaleMax: type === "scale" ? 5 : undefined,
    };
    setFields([...fields, f]);
    setOpenId(id);
    setDirty(true);
  };

  const save = async () => {
    for (const f of fields) {
      if (!f.label.trim()) return setMsg({ ok: false, text: "Setiap kolom harus memiliki label." });
      if (hasOptions(f.type) && !(f.options ?? []).filter(Boolean).length)
        return setMsg({ ok: false, text: `Kolom "${f.label}" harus memiliki minimal 1 pilihan.` });
    }
    setBusy(true);
    setMsg(null);
    try {
      const cleaned = fields.map((f) => ({
        ...f,
        label: f.label.trim(),
        options: hasOptions(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
      }));
      await saveFormFields(cleaned);
      clearConfigCache();
      // Selalu perbarui data Cek Data agar isian kartu tanda pengenal (foto, angkatan, asal latihan) ikut terbaru
      const n = await syncPublicData(cleaned);
      const text = `Formulir berhasil disimpan. Data Cek Data ${n} anggota telah diperbarui.`;
      setFields(cleaned);
      setDirty(false);
      setMsg({ ok: true, text });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const resync = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const n = await syncPublicData(fields);
      setMsg({ ok: true, text: `Data Cek Data ${n} anggota telah diperbarui.` });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Formulir Pendataan Anggota"
        description="Susun sendiri kolom isian pendataan. NIA, Nama, dan Pas Foto selalu ada karena dipakai fitur Cek Data."
        actions={
          <>
            <Link href="/admin/formulir" className="btn-ghost">
              <IconLeft width={18} height={18} /> Semua Formulir
            </Link>
            <a href="/formulir/anggota" target="_blank" className="btn-outline">
              Pratinjau
            </a>
            <Link href="/admin/santri" className="btn-primary">
              Lihat Database
            </Link>
          </>
        }
      />

      <ul className="space-y-2.5">
        {fields.map((f, i) => (
          <FieldEditor
            key={f.id}
            field={f}
            number={fields.slice(0, i + 1).filter((x) => x.type !== "heading").length}
            open={openId === f.id}
            onToggleOpen={() => setOpenId(openId === f.id ? null : f.id)}
            onChange={(patch) => update(f.id, patch)}
            onMove={(dir) => move(i, dir)}
            onRemove={f.locked ? undefined : () => remove(f.id)}
            canUp={i > 0}
            canDown={i < fields.length - 1}
            searchToggle
          />
        ))}
      </ul>

      <div className="mt-4 card p-4">
        <p className="label">Tambah Kolom</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TYPE_LABEL) as FieldType[]).map((t) => (
            <button key={t} className="btn-outline min-h-10 py-2 text-xs sm:text-sm" onClick={() => add(t)}>
              <IconPlus width={16} height={16} /> {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink/55">
          Kolom <b>NIA</b>, <b>Nama Lengkap</b>, dan <b>Pas Foto 3x4</b> adalah kolom inti dan tidak dapat dihapus. Data yang sudah masuk tidak
          hilang ketika sebuah kolom dihapus.
        </p>
        <button
          className="mt-3 text-xs font-semibold text-ink/55 underline hover:text-ink"
          onClick={() => {
            if (confirm("Kosongkan formulir? Semua kolom selain NIA, Nama, dan Pas Foto akan dihapus dari susunan (data yang sudah masuk tetap aman).")) {
              setFields(DEFAULT_FIELDS.map((f) => ({ ...f })));
              setOpenId(null);
              setDirty(true);
            }
          }}
        >
          Kosongkan formulir
        </button>
      </div>

      <div className="mt-4 card p-4">
        <p className="label">Kartu Tanda Pengenal di Cek Data</p>
        <p className="text-sm leading-relaxed text-ink/65">
          Hasil Cek Data tampil sebagai kartu berisi <b>Pas Foto</b>, <b>Nama Lengkap</b>, <b>NIA</b>, serta kolom berlabel{" "}
          <b>Angkatan</b>{" "}
          {findKtaField(fields, "angkatan") ? <span className="text-brand-700">(ditemukan)</span> : <span className="text-red-600">(belum ada)</span>} dan{" "}
          <b>Asal Latihan</b>{" "}
          {findKtaField(fields, "asalLatihan") ? <span className="text-brand-700">(ditemukan)</span> : <span className="text-red-600">(belum ada)</span>}.
          Kolom-kolom ini otomatis ikut ditampilkan, dan data semua anggota diperbarui setiap kali formulir disimpan. Tombol di bawah melakukan pembaruan yang sama tanpa mengubah formulir.
        </p>
        <button className="btn-outline mt-3" onClick={resync} disabled={busy || dirty}>
          {busy && <Spinner />} Perbarui Data Cek Data
        </button>
        {dirty && <p className="mt-1.5 text-xs text-amber-700">Simpan formulir terlebih dahulu.</p>}
      </div>

      {/* Bar simpan */}
      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm font-medium ${msg ? (msg.ok ? "text-brand-700" : "text-red-600") : dirty ? "text-amber-700" : "text-ink/55"}`}>
            {msg?.text ?? (dirty ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan.")}
          </p>
          <button className="btn-primary" onClick={save} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Formulir
          </button>
        </div>
      </div>
    </>
  );
}
