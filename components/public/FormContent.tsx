"use client";

import Link from "next/link";
import { useState } from "react";
import DynamicField, { validateValues } from "@/components/DynamicField";
import { IconCheck, IconSearch, IconShield, Spinner } from "@/components/icons";
import { firebaseErrorMessage, isNiaRequired, normalizeNia, submitSantri, validateNia } from "@/lib/data";
import { useFormFields, useSiteSettings } from "@/lib/hooks";
import type { FieldValues } from "@/lib/types";

export default function FormContent() {
  const { settings } = useSiteSettings();
  const { fields, error: loadError } = useFormFields();
  const [values, setValues] = useState<FieldValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [doneNia, setDoneNia] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);

  if (loadError) {
    return (
      <div className="card p-6 text-center text-sm text-red-600">
        Gagal memuat formulir: {loadError}
      </div>
    );
  }

  if (!fields || !settings) {
    return (
      <div className="card flex items-center justify-center gap-3 p-10 text-ink/55">
        <Spinner /> Memuat formulir…
      </div>
    );
  }

  if (!settings.formOpen) {
    return (
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper-2 text-ink/60"><IconShield width={26} height={26} /></span>
        <h2 className="mt-4 text-2xl font-bold text-ink">Formulir Ditutup</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink/70">{settings.pesanFormTutup}</p>
        <Link href="/cek-data" className="btn-primary mt-6">
          <IconSearch /> Cek Data NIA
        </Link>
      </div>
    );
  }

  if (doneNia !== null) {
    return (
      <div className="card p-6 text-center sm:p-10">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <IconCheck width={34} height={34} />
        </span>
        <h2 className="mt-4 text-2xl font-bold text-ink">Data Terkirim</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed whitespace-pre-line text-ink/70">
          {settings.pesanSukses}
        </p>
        {doneNia && (
          <div className="mx-auto mt-5 w-fit rounded-md border border-dashed border-brand-300 bg-brand-50 px-5 py-3">
            <p className="text-xs font-medium text-ink/55">NIA Anda</p>
            <p className="text-2xl font-bold text-brand-800">{doneNia}</p>
          </div>
        )}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {doneNia && (
            <Link href={`/cek-data?nia=${encodeURIComponent(doneNia)}`} className="btn-primary">
              <IconSearch /> Cek Data Saya
            </Link>
          )}
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setValues({});
              setDoneNia(null);
              setAgree(false);
              window.scrollTo({ top: 0 });
            }}
          >
            Isi Formulir Lagi
          </button>
        </div>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const cleaned: FieldValues = {};
    for (const f of fields) if (f.type !== "heading") cleaned[f.id] = (values[f.id] ?? "").trim();
    cleaned.nia = normalizeNia(cleaned.nia ?? "");

    const errs = validateValues(fields, cleaned);
    const niaErr = validateNia(cleaned.nia, isNiaRequired(fields));
    if (niaErr) errs.nia = niaErr;
    else delete errs.nia;
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = fields.find((f) => errs[f.id]);
      document.getElementById(`f_${first?.id}`)?.focus();
      document.getElementById(`f_${first?.id}_lbl`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    try {
      await submitSantri(fields, cleaned);
      setDoneNia(cleaned.nia);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(firebaseErrorMessage(err, "submit-santri"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="card p-4 shadow-sm sm:p-8">
      <p className="mb-5 rounded-md bg-paper px-3.5 py-2.5 text-sm text-ink/70 sm:mb-6 sm:px-4 sm:py-3">
        Kolom bertanda <span className="font-bold text-red-500">*</span> wajib diisi.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((f) => (
          <DynamicField
            key={f.id}
            field={f}
            value={values[f.id] ?? ""}
            error={errors[f.id]}
            disabled={submitting}
            onChange={(v) => {
              setValues((prev) => ({ ...prev, [f.id]: v }));
              if (errors[f.id]) setErrors((prev) => ({ ...prev, [f.id]: "" }));
            }}
          />
        ))}
      </div>

      <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-md border border-ink/10 bg-paper p-4 text-sm text-ink/80">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        Saya menyatakan bahwa data yang saya isi adalah benar dan dapat dipertanggungjawabkan.
      </label>

      {submitError && (
        <p role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {submitError}
        </p>
      )}

      <button type="submit" className="btn-primary mt-6 w-full py-3.5 text-base" disabled={!agree || submitting}>
        {submitting ? (
          <>
            <Spinner /> Mengirim…
          </>
        ) : (
          <span className="text-base">Kirim Data</span>
        )}
      </button>
    </form>
  );
}
