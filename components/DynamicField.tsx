"use client";

import FileInput from "@/components/FileInput";
import ImageInput from "@/components/admin/ImageInput";
import { FOTO_FIELD_ID } from "@/lib/kta";
import type { FormField } from "@/lib/types";

/** Awalan nilai untuk pilihan "Lainnya" yang diisi teks bebas. */
export const LAINNYA = "Lainnya: ";

const isLainnya = (v: string) => v.startsWith(LAINNYA.trimEnd());
const teksLainnya = (v: string) => v.slice(LAINNYA.trimEnd().length).trimStart();

const inputMode: Partial<Record<FormField["type"], React.HTMLAttributes<HTMLInputElement>["inputMode"]>> = {
  number: "numeric",
  tel: "tel",
  email: "email",
};

export default function DynamicField({
  field,
  value,
  onChange,
  error,
  disabled,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  if (field.type === "heading") {
    return (
      <div className="col-span-full pt-2 first:pt-0">
        <h3 className="flex items-center gap-2 text-base font-bold text-brand-800">
          <span className="h-5 w-1.5 rounded-full bg-gold-400" />
          {field.label}
        </h3>
        {field.helpText && <p className="mt-1 text-sm text-ink/55">{field.helpText}</p>}
      </div>
    );
  }

  const id = `f_${field.id}`;
  const wide =
    field.type === "textarea" ||
    field.type === "radio" ||
    field.type === "checkbox" ||
    field.type === "scale" ||
    field.type === "file" ||
    field.id === "nia" ||
    field.id === FOTO_FIELD_ID ||
    field.id === "nama";
  const describedBy = error ? `${id}_err` : field.helpText ? `${id}_help` : undefined;
  const common = {
    id,
    name: field.id,
    required: field.required,
    disabled,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: `input ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : ""}`,
  };

  let control: React.ReactNode;
  switch (field.type) {
    case "image":
      if (field.id === FOTO_FIELD_ID) {
        control = (
          <PasFotoInput
            value={value}
            onChange={onChange}
            label={field.placeholder || "Unggah pas foto 3x4"}
            disabled={disabled}
          />
        );
        break;
      }
      control = (
        <div className="max-w-xs">
          <ImageInput
            value={value}
            onChange={onChange}
            scope="formulir"
            maxDim={1400}
            quality={0.82}
            aspect="aspect-[4/3]"
            label={field.placeholder || "Unggah foto"}
            disabled={disabled}
          />
        </div>
      );
      break;
    case "file":
      control = (
        <FileInput
          value={value}
          onChange={onChange}
          scope="formulir"
          label={field.placeholder || "Pilih berkas (PDF / Dokumen / Gambar)"}
          disabled={disabled}
        />
      );
      break;
    case "textarea":
      control = (
        <textarea
          {...common}
          rows={3}
          placeholder={field.placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "select":
      control = (
        <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.placeholder || "— Pilih —"}</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    case "checkbox": {
      const dipilih = value.split("\n").filter(Boolean);
      const lain = dipilih.find(isLainnya);
      const set = (next: string[]) => onChange(next.join("\n"));
      const toggle = (o: string) =>
        set(dipilih.includes(o) ? dipilih.filter((x) => x !== o) : [...dipilih, o]);
      control = (
        <div role="group" aria-labelledby={`${id}_lbl`} className="grid gap-2 sm:grid-cols-2">
          {(field.options ?? []).map((o) => (
            <Pilihan key={o} type="checkbox" checked={dipilih.includes(o)} disabled={disabled} onChange={() => toggle(o)}>
              {o}
            </Pilihan>
          ))}
          {field.allowOther && (
            <LainnyaInput
              type="checkbox"
              aktif={lain !== undefined}
              teks={lain ? teksLainnya(lain) : ""}
              disabled={disabled}
              onToggle={() => set(lain !== undefined ? dipilih.filter((x) => !isLainnya(x)) : [...dipilih, LAINNYA])}
              onText={(t) => set([...dipilih.filter((x) => !isLainnya(x)), LAINNYA + t])}
            />
          )}
        </div>
      );
      break;
    }
    case "scale": {
      const max = field.scaleMax === 10 ? 10 : 5;
      control = (
        <div>
          <div role="radiogroup" aria-labelledby={`${id}_lbl`} className="flex flex-wrap gap-1.5 sm:gap-2">
            {Array.from({ length: max }, (_, i) => String(i + 1)).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={value === n}
                disabled={disabled}
                onClick={() => onChange(value === n ? "" : n)}
                className={`h-11 min-w-11 flex-1 rounded-md border text-sm font-bold transition sm:flex-none ${
                  value === n
                    ? "border-brand-700 bg-brand-700 text-white shadow-sm"
                    : "border-ink/20 bg-white text-ink/70 hover:border-brand-400 hover:bg-brand-50"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          {(field.scaleMinLabel || field.scaleMaxLabel) && (
            <div className="mt-1.5 flex justify-between gap-4 text-xs text-ink/55">
              <span>1 = {field.scaleMinLabel || "-"}</span>
              <span className="text-right">{max} = {field.scaleMaxLabel || "-"}</span>
            </div>
          )}
        </div>
      );
      break;
    }
    case "radio":
      control = (
        <div role="radiogroup" aria-labelledby={`${id}_lbl`} className="grid gap-2 sm:flex sm:flex-wrap">
          {(field.options ?? []).map((o) => {
            const checked = value === o;
            return (
              <label
                key={o}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition ${
                  checked
                    ? "border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-600/20"
                    : "border-ink/20 bg-white text-ink/80 hover:bg-paper"
                }`}
              >
                <input
                  type="radio"
                  name={field.id}
                  value={o}
                  checked={checked}
                  disabled={disabled}
                  required={field.required}
                  onChange={() => onChange(o)}
                  className="h-4 w-4 shrink-0 accent-brand-700"
                />
                <span className="min-w-0 break-words">{o}</span>
              </label>
            );
          })}
          {field.allowOther && (
            <LainnyaInput
              type="radio"
              aktif={isLainnya(value)}
              teks={isLainnya(value) ? teksLainnya(value) : ""}
              disabled={disabled}
              onToggle={() => onChange(LAINNYA)}
              onText={(t) => onChange(LAINNYA + t)}
            />
          )}
        </div>
      );
      break;
    default:
      control = (
        <input
          {...common}
          type={field.type === "number" ? "text" : field.type}
          inputMode={inputMode[field.type]}
          pattern={field.type === "number" ? "[0-9]*" : undefined}
          autoComplete={field.id === "nama" ? "name" : "off"}
          autoCapitalize={field.id === "nia" ? "characters" : undefined}
          placeholder={field.placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }

  const nonFocusableLabel =
    field.type === "radio" ||
    field.type === "checkbox" ||
    field.type === "scale" ||
    field.type === "image" ||
    field.type === "file";

  return (
    <div className={wide ? "col-span-full" : ""}>
      <label id={`${id}_lbl`} htmlFor={nonFocusableLabel ? undefined : id} className="label">
        {field.label}
        {field.required && <span className="ml-0.5 text-red-500">*</span>}
        {!field.required && field.id === FOTO_FIELD_ID && (
          <span className="ml-2 rounded-full bg-paper-2 px-2 py-0.5 text-[11px] font-semibold text-ink/55">Opsional</span>
        )}
      </label>
      {control}
      {error ? (
        <p id={`${id}_err`} className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : (
        field.helpText && (
          <p id={`${id}_help`} className="mt-1.5 text-xs text-ink/55">
            {field.helpText}
          </p>
        )
      )}
    </div>
  );
}

export function validateValues(fields: FormField[], values: Record<string, string>) {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (f.type === "heading") continue;
    const v = (values[f.id] ?? "").trim();
    if (f.required && !v) {
      errors[f.id] =
        f.type === "image" || f.type === "file"
          ? `${f.label} wajib diunggah.`
          : `${f.label} wajib diisi.`;
      continue;
    }
    if (!v) continue;
    if ((f.type === "radio" || f.type === "checkbox") && f.allowOther) {
      const kosong = v.split("\n").some((x) => isLainnya(x) && !teksLainnya(x));
      if (kosong) {
        errors[f.id] = "Tuliskan isian untuk pilihan “Lainnya”.";
        continue;
      }
    }
    if (f.type === "number" && !/^\d+$/.test(v)) errors[f.id] = "Hanya boleh berisi angka.";
    if (f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) errors[f.id] = "Format email tidak valid.";
    if (f.type === "tel" && !/^\+?[0-9\s-]{8,16}$/.test(v)) errors[f.id] = "Nomor HP tidak valid.";
    if ((f.type === "image" || f.type === "file") && !/^https:\/\//i.test(v)) {
      errors[f.id] = "Tautan berkas tidak valid. Silakan unggah ulang.";
    }
    if (v.length > 3000) errors[f.id] = "Isian terlalu panjang.";
  }
  return errors;
}

function Pilihan({
  type,
  checked,
  disabled,
  onChange,
  children,
}: {
  type: "radio" | "checkbox";
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-4 py-2.5 text-sm font-medium transition ${
        checked
          ? "border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-600/20"
          : "border-ink/20 bg-white text-ink/80 hover:bg-paper"
      }`}
    >
      <input
        type={type}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="h-4 w-4 shrink-0 accent-brand-700"
      />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  );
}

function LainnyaInput({
  type,
  aktif,
  teks,
  disabled,
  onToggle,
  onText,
}: {
  type: "radio" | "checkbox";
  aktif: boolean;
  teks: string;
  disabled?: boolean;
  onToggle: () => void;
  onText: (t: string) => void;
}) {
  return (
    <div
      className={`col-span-full flex min-h-11 basis-full flex-wrap items-center gap-2.5 rounded-md border px-4 py-2 text-sm transition sm:flex-nowrap ${
        aktif ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600/20" : "border-ink/20 bg-white"
      }`}
    >
      <label className="flex cursor-pointer items-center gap-2.5 font-medium text-ink/80">
        <input
          type={type}
          checked={aktif}
          disabled={disabled}
          onChange={onToggle}
          className="h-4 w-4 shrink-0 accent-brand-700"
        />
        Lainnya:
      </label>
      <input
        className="min-w-0 flex-1 border-b border-ink/20 bg-transparent px-1 py-1 outline-none focus:border-brand-600"
        placeholder="Tulis jawaban Anda"
        value={teks}
        disabled={disabled}
        onFocus={() => !aktif && onToggle()}
        onChange={(e) => onText(e.target.value)}
      />
    </div>
  );
}

/** Unggah pas foto 3x4 beserta ketentuannya (latar merah, seragam Pagar Nusa). */
function PasFotoInput({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-ink/10 bg-paper/50 p-3.5 sm:flex-row sm:items-start sm:p-4">
      <div className="mx-auto w-36 shrink-0 sm:mx-0 sm:w-32">
        <ImageInput
          value={value}
          onChange={onChange}
          scope="formulir"
          maxDim={1000}
          quality={0.85}
          aspect="aspect-[3/4]"
          label={label}
          disabled={disabled}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <ContohPasFoto />
          <div className="min-w-0 text-sm">
            <p className="font-bold text-ink">Ketentuan pas foto</p>
            <ul className="mt-1.5 space-y-1 text-ink/70">
              <li className="flex gap-2"><Titik /><span>Ukuran 3x4, posisi tegak (portrait)</span></li>
              <li className="flex gap-2"><Titik /><span>Latar belakang <b className="text-red-700">merah</b></span></li>
              <li className="flex gap-2"><Titik /><span>Memakai seragam Pagar Nusa sesuai AD/ART</span></li>
              <li className="flex gap-2"><Titik /><span>Wajah terlihat jelas, menghadap ke depan</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Ilustrasi contoh pas foto berlatar merah. */
function ContohPasFoto() {
  return (
    <figure className="shrink-0 text-center">
      <svg viewBox="0 0 30 40" className="h-16 w-12 rounded-[3px] shadow-sm ring-1 ring-black/10" aria-hidden>
        <rect width="30" height="40" fill="#c8102e" />
        <circle cx="15" cy="15" r="6.2" fill="#f1c9a5" />
        <path d="M3 40c0-9 5.4-13.5 12-13.5S27 31 27 40Z" fill="#111" />
        <path d="M12.2 26.8 15 32l2.8-5.2" fill="none" stroke="#efc842" strokeWidth="1.1" />
      </svg>
      <figcaption className="mt-1 text-[10px] font-semibold text-ink/50">Contoh</figcaption>
    </figure>
  );
}

const Titik = () => <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />;
