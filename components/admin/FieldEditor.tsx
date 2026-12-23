"use client";

import Toggle from "@/components/admin/Toggle";
import { IconCopy, IconDown, IconEdit, IconTrash, IconUp } from "@/components/icons";
import type { FieldType, FormField } from "@/lib/types";

export const TYPE_LABEL: Record<FieldType, string> = {
  heading: "Judul Bagian",
  text: "Jawaban Singkat",
  textarea: "Paragraf",
  number: "Angka",
  tel: "No. HP / WhatsApp",
  email: "Email",
  date: "Tanggal",
  radio: "Pilihan Ganda",
  checkbox: "Kotak Centang",
  select: "Dropdown",
  scale: "Skala Linier",
  image: "Unggah Foto",
  file: "Unggah File / Dokumen",
};

export const hasOptions = (t: FieldType) => t === "select" || t === "radio" || t === "checkbox";

/** Patch saat jenis isian diganti: siapkan pilihan bawaan bila perlu. */
export function patchForType(f: FormField, type: FieldType): Partial<FormField> {
  return {
    type,
    options: hasOptions(type) ? (f.options?.length ? f.options : ["Pilihan 1", "Pilihan 2"]) : f.options,
    scaleMax: type === "scale" ? f.scaleMax ?? 5 : f.scaleMax,
  };
}

/** Kartu satu pertanyaan: ringkas saat tertutup, lengkap saat dibuka. */
export default function FieldEditor({
  field: f,
  open,
  onToggleOpen,
  onChange,
  onMove,
  onRemove,
  onDuplicate,
  canUp,
  canDown,
  number,
  searchToggle,
}: {
  field: FormField;
  open: boolean;
  onToggleOpen: () => void;
  onChange: (patch: Partial<FormField>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove?: () => void;
  onDuplicate?: () => void;
  canUp: boolean;
  canDown: boolean;
  number?: number;
  /** Tampilkan sakelar "tampil di pencarian NIA" (khusus formulir anggota) */
  searchToggle?: boolean;
}) {
  const heading = f.type === "heading";
  return (
    <li
      className={`card overflow-hidden transition-shadow ${open ? "shadow-md ring-1 ring-brand-200" : ""} ${
        heading ? "border-l-4 border-l-gold-400" : open ? "border-l-4 border-l-brand-600" : ""
      }`}
    >
      <div className="flex items-center gap-2 p-3 sm:p-3.5">
        <div className="flex flex-col">
          <button type="button" className="rounded-md p-1 text-ink/40 hover:bg-ink/5 hover:text-ink/80 disabled:opacity-30" onClick={() => onMove(-1)} disabled={!canUp} aria-label="Naik">
            <IconUp width={17} height={17} />
          </button>
          <button type="button" className="rounded-md p-1 text-ink/40 hover:bg-ink/5 hover:text-ink/80 disabled:opacity-30" onClick={() => onMove(1)} disabled={!canDown} aria-label="Turun">
            <IconDown width={17} height={17} />
          </button>
        </div>
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onToggleOpen}>
          <p className={`truncate font-semibold ${heading ? "text-brand-800" : "text-ink"}`}>
            {number !== undefined && !heading && <span className="mr-1.5 text-ink/35">{number}.</span>}
            {f.label || <span className="text-ink/40 italic">(pertanyaan belum ditulis)</span>}
            {f.required && <span className="ml-1 text-red-500">*</span>}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-1.5 text-xs text-ink/55">
            <span>{TYPE_LABEL[f.type]}</span>
            {f.locked && <span className="rounded bg-paper-2 px-1.5 font-medium">Kolom inti</span>}
            {searchToggle && f.showInSearch && !heading && (
              <span className="rounded bg-brand-50 px-1.5 font-medium text-brand-700">Tampil di hasil Cek Data</span>
            )}
          </p>
        </button>
        <button type="button" className="btn-ghost min-h-9 px-2.5" onClick={onToggleOpen} aria-label="Ubah" title="Ubah">
          <IconEdit width={18} height={18} />
        </button>
        {onRemove && !f.locked && (
          <button
            type="button"
            className="btn-ghost min-h-9 px-2.5 text-red-600 hover:bg-red-50"
            aria-label="Hapus"
            title="Hapus"
            onClick={() => {
              if (confirm(`Hapus "${f.label || (heading ? "judul bagian" : "pertanyaan")}" dari formulir?`)) onRemove();
            }}
          >
            <IconTrash width={18} height={18} />
          </button>
        )}
      </div>

      {open && (
        <div className="grid gap-4 border-t border-ink/10 bg-paper/60 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">{heading ? "Judul Bagian" : "Pertanyaan"}</label>
            <input
              className="input"
              autoFocus={!f.label}
              placeholder={heading ? "Contoh: Data Orang Tua" : "Contoh: Asal Kamar / Asrama"}
              value={f.label}
              onChange={(e) => onChange({ label: e.target.value })}
            />
          </div>
          {!heading && (
            <div>
              <label className="label">Jenis Jawaban</label>
              <select
                className="input"
                value={f.type}
                disabled={f.locked}
                onChange={(e) => onChange(patchForType(f, e.target.value as FieldType))}
              >
                {(Object.keys(TYPE_LABEL) as FieldType[])
                  .filter((t) => t !== "heading")
                  .map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
              </select>
            </div>
          )}
          {!heading && !hasOptions(f.type) && f.type !== "scale" && (
            <div>
              <label className="label">Placeholder (contoh isian)</label>
              <input className="input" value={f.placeholder ?? ""} onChange={(e) => onChange({ placeholder: e.target.value })} />
            </div>
          )}
          {f.type === "select" && (
            <div>
              <label className="label">Teks awal dropdown</label>
              <input className="input" placeholder="— Pilih —" value={f.placeholder ?? ""} onChange={(e) => onChange({ placeholder: e.target.value })} />
            </div>
          )}
          {hasOptions(f.type) && (
            <div className="sm:col-span-2">
              <label className="label">Daftar Pilihan (satu per baris)</label>
              <textarea
                className="input"
                rows={4}
                value={(f.options ?? []).join("\n")}
                onChange={(e) => onChange({ options: e.target.value.split("\n") })}
              />
              {f.type !== "select" && (
                <div className="mt-2">
                  <Toggle label="Tambahkan pilihan “Lainnya” (isian bebas)" checked={!!f.allowOther} onChange={(v) => onChange({ allowOther: v })} />
                </div>
              )}
            </div>
          )}
          {f.type === "scale" && (
            <>
              <div>
                <label className="label">Rentang Skala</label>
                <select className="input" value={f.scaleMax === 10 ? 10 : 5} onChange={(e) => onChange({ scaleMax: Number(e.target.value) })}>
                  <option value={5}>1 sampai 5</option>
                  <option value={10}>1 sampai 10</option>
                </select>
              </div>
              <div className="hidden sm:block" />
              <div>
                <label className="label">Label nilai 1</label>
                <input className="input" placeholder="Contoh: Kurang" value={f.scaleMinLabel ?? ""} onChange={(e) => onChange({ scaleMinLabel: e.target.value })} />
              </div>
              <div>
                <label className="label">Label nilai tertinggi</label>
                <input className="input" placeholder="Contoh: Sangat Baik" value={f.scaleMaxLabel ?? ""} onChange={(e) => onChange({ scaleMaxLabel: e.target.value })} />
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <label className="label">Keterangan Tambahan (opsional)</label>
            <input className="input" value={f.helpText ?? ""} onChange={(e) => onChange({ helpText: e.target.value })} />
          </div>
          {!heading && (
            <>
              <Toggle
                label={f.id === "nia" ? "Wajib diisi (jika dimatikan, anggota tanpa NIA tidak bisa memakai Cek Data)" : "Wajib diisi"}
                checked={f.required}
                disabled={f.locked && f.id === "nama"}
                onChange={(v) => onChange({ required: v })}
              />
              {searchToggle && (
                <Toggle
                  label="Tampilkan jawaban ini di hasil Cek Data (dicari lewat NIA)"
                  checked={!!f.showInSearch}
                  disabled={f.locked}
                  onChange={(v) => onChange({ showInSearch: v })}
                />
              )}
            </>
          )}
          {!f.locked && (onRemove || onDuplicate) && (
            <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-3 sm:col-span-2">
              {onDuplicate && (
                <button type="button" className="btn-ghost" onClick={onDuplicate}>
                  <IconCopy width={17} height={17} /> Duplikat
                </button>
              )}
              {onRemove && (
                <button type="button" className="btn-ghost text-red-600 hover:bg-red-50" onClick={onRemove}>
                  <IconTrash /> Hapus
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
