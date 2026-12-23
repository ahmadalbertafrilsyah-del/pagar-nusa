"use client";

import { useMemo, useRef, useState } from "react";
import Modal from "@/components/admin/Modal";
import { IconCheck, IconFile, IconUpload, Spinner } from "@/components/icons";
import { adminImportSantri, firebaseErrorMessage } from "@/lib/data";
import { parseImportFile, type ImportRow } from "@/lib/excel-anggota";
import type { FormField, Santri } from "@/lib/types";

type Parsed = { fileName: string; rows: ImportRow[]; unknownHeaders: string[]; missingRequired: string[] };

export default function ImportExcelModal({
  fields,
  existing,
  onDownloadTemplate,
  onClose,
  onDone,
}: {
  fields: FormField[];
  existing: Santri[];
  onDownloadTemplate: () => void;
  onClose: () => void;
  onDone: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [overwrite, setOverwrite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const existingNia = useMemo(() => new Set(existing.map((s) => s.nia).filter(Boolean)), [existing]);
  const valid = parsed?.rows.filter((r) => !r.errors.length) ?? [];
  const invalid = parsed?.rows.filter((r) => r.errors.length) ?? [];
  const duplikat = valid.filter((r) => existingNia.has(r.values.nia)).length;
  const akanDisimpan = overwrite ? valid.length : valid.length - duplikat;

  const pilihFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setParsed(null);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setError("Format file harus .xlsx, .xls, atau .csv.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file maksimal 10 MB.");
      return;
    }
    setReading(true);
    try {
      const r = await parseImportFile(file, fields);
      if (!r.rows.length) setError("Tidak ada baris data yang ditemukan. Isi data mulai baris ke-2.");
      setParsed({ fileName: file.name, ...r });
    } catch (e) {
      setError((e as Error).message || "File tidak dapat dibaca.");
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const simpan = async () => {
    if (!valid.length) return;
    setBusy(true);
    setError(null);
    try {
      const r = await adminImportSantri(fields, valid, existing, overwrite);
      const parts = [`${r.added} data baru ditambahkan`];
      if (r.updated) parts.push(`${r.updated} diperbarui`);
      if (r.skipped) parts.push(`${r.skipped} dilewati (NIA sudah ada)`);
      if (invalid.length) parts.push(`${invalid.length} baris bermasalah tidak diimpor`);
      setResult(parts.join(", ") + ".");
      setParsed(null);
      onDone();
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      wide
      title="Import Data Anggota dari Excel"
      onClose={busy ? () => {} : onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 pb-1 sm:flex-row sm:justify-end">
          <button className="btn-outline" onClick={onClose} disabled={busy}>
            {result ? "Tutup" : "Batal"}
          </button>
          {parsed && (
            <button className="btn-primary" onClick={simpan} disabled={busy || akanDisimpan <= 0}>
              {busy && <Spinner />} Impor {akanDisimpan} Data
            </button>
          )}
        </div>
      }
    >
      <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-ink/70">
        <li>
          Unduh{" "}
          <button type="button" onClick={onDownloadTemplate} className="font-semibold text-brand-700 underline">
            template Excel
          </button>{" "}
          (kolomnya mengikuti susunan Formulir Pendataan Anggota).
        </li>
        <li>Isi data anggota mulai baris ke-2, satu baris untuk satu anggota.</li>
        <li>Unggah file di bawah, periksa pratinjau, lalu klik Impor.</li>
      </ol>

      <label
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/20 bg-paper/60 p-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pilihFile(e.dataTransfer.files?.[0]);
        }}
      >
        {reading ? <Spinner /> : <IconUpload width={26} height={26} className="text-brand-700" />}
        <span className="text-sm font-semibold text-ink">
          {parsed ? parsed.fileName : "Pilih atau seret file Excel ke sini"}
        </span>
        <span className="text-xs text-ink/50">.xlsx, .xls, atau .csv &middot; maks. 10 MB</span>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
          className="sr-only"
          disabled={busy || reading}
          onChange={(e) => pilihFile(e.target.files?.[0])}
        />
      </label>

      {result && (
        <p className="mt-4 flex items-start gap-2 rounded-md bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <IconCheck width={18} height={18} className="mt-0.5 shrink-0" /> {result}
        </p>
      )}
      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      {parsed && parsed.rows.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-paper p-3">
              <p className="text-2xl font-extrabold text-ink">{parsed.rows.length}</p>
              <p className="text-xs text-ink/55">Baris terbaca</p>
            </div>
            <div className="rounded-lg bg-brand-50 p-3">
              <p className="text-2xl font-extrabold text-brand-800">{valid.length}</p>
              <p className="text-xs text-ink/55">Siap diimpor</p>
            </div>
            <div className={`rounded-lg p-3 ${invalid.length ? "bg-red-50" : "bg-paper"}`}>
              <p className={`text-2xl font-extrabold ${invalid.length ? "text-red-700" : "text-ink"}`}>{invalid.length}</p>
              <p className="text-xs text-ink/55">Bermasalah</p>
            </div>
          </div>

          {parsed.unknownHeaders.length > 0 && (
            <p className="rounded-md bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
              Kolom berikut tidak dikenali dan diabaikan: <b>{parsed.unknownHeaders.join(", ")}</b>
            </p>
          )}
          {parsed.missingRequired.length > 0 && (
            <p className="rounded-md bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
              Kolom wajib tidak ada di file: <b>{parsed.missingRequired.join(", ")}</b>
            </p>
          )}

          {duplikat > 0 && (
            <label className="flex items-start gap-2.5 rounded-md bg-paper px-4 py-3 text-sm text-ink/80">
              <input type="checkbox" className="mt-1" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
              <span>
                <b>{duplikat}</b> NIA sudah ada di database. Centang untuk <b>memperbarui</b> data tersebut; jika tidak, baris
                itu dilewati.
              </span>
            </label>
          )}

          {invalid.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-md border border-red-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-red-50 text-red-800">
                  <tr>
                    <th className="px-3 py-2">Baris</th>
                    <th className="px-3 py-2">NIA / Nama</th>
                    <th className="px-3 py-2">Masalah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-100">
                  {invalid.map((r) => (
                    <tr key={r.baris}>
                      <td className="px-3 py-2 font-semibold">{r.baris}</td>
                      <td className="px-3 py-2">
                        {r.values.nia || "-"} / {r.values.nama || "-"}
                      </td>
                      <td className="px-3 py-2 text-red-700">{r.errors.join(" ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {valid.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-md border border-ink/10">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-paper text-ink/60">
                  <tr>
                    <th className="px-3 py-2">Baris</th>
                    <th className="px-3 py-2">NIA</th>
                    <th className="px-3 py-2">Nama</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {valid.map((r) => (
                    <tr key={r.baris}>
                      <td className="px-3 py-2">{r.baris}</td>
                      <td className="px-3 py-2 font-semibold text-brand-700">{r.values.nia}</td>
                      <td className="px-3 py-2">{r.values.nama}</td>
                      <td className="px-3 py-2">{r.status}</td>
                      <td className="px-3 py-2 text-ink/55">
                        {existingNia.has(r.values.nia) ? (overwrite ? "Diperbarui" : "Dilewati") : "Baru"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="flex items-center gap-1.5 text-xs text-ink/50">
            <IconFile width={14} height={14} /> Foto/berkas tidak ikut diimpor; tambahkan lewat tombol Ubah setelah impor.
          </p>
        </div>
      )}
    </Modal>
  );
}
