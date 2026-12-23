"use client";

import { useRef, useState } from "react";
import { IconDownload, IconFile, IconTrash, IconUpload, Spinner } from "@/components/icons";
import {
  extractFileName,
  formatFileSize,
  uploadFileToCloudinary,
  type UploadedFile,
  type UploadScope,
} from "@/lib/cloudinary";

const DEFAULT_ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt,.csv,image/jpeg,image/png,image/webp";

/** Komponen unggah berkas/dokumen (PDF, Word, Excel, gambar, dll.) ke Cloudinary. */
export default function FileInput({
  value,
  onChange,
  onUploaded,
  scope = "formulir",
  accept = DEFAULT_ACCEPT,
  label = "Pilih berkas (PDF / Dokumen / Gambar)",
  disabled = false,
}: {
  value: string;
  onChange: (url: string) => void;
  onUploaded?: (meta: UploadedFile) => void;
  scope?: UploadScope;
  accept?: string;
  label?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState<{ nama: string; ukuran?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file?: File) => {
    if (!file || disabled) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadFileToCloudinary(file, { scope });
      setMeta({ nama: uploaded.nama, ukuran: uploaded.ukuran });
      onChange(uploaded.url);
      onUploaded?.(uploaded);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  const displayName = meta?.nama || extractFileName(value);
  const sizeText = formatFileSize(meta?.ukuran);

  return (
    <div>
      {value ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-200 bg-brand-50/60 p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand-700 text-white">
              <IconFile width={20} height={20} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{displayName}</p>
              <p className="text-xs text-ink/55">{sizeText ? `${sizeText} · Tersimpan di Cloudinary` : "Berkas terunggah"}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline min-h-9 px-3 py-1.5 text-xs"
            >
              <IconDownload width={15} height={15} /> Lihat
            </a>
            <button
              type="button"
              className="btn-outline min-h-9 px-3 py-1.5 text-xs"
              disabled={busy || disabled}
              onClick={() => ref.current?.click()}
            >
              {busy ? <Spinner className="h-3.5 w-3.5" /> : <IconUpload width={15} height={15} />} Ganti
            </button>
            <button
              type="button"
              className="btn-ghost min-h-9 px-2.5 py-1.5 text-xs text-red-700"
              disabled={busy || disabled}
              onClick={() => {
                setMeta(null);
                onChange("");
              }}
              aria-label="Hapus berkas"
            >
              <IconTrash width={15} height={15} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy || disabled}
          onClick={() => ref.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-ink/25 bg-paper px-4 py-5 text-center transition hover:bg-paper-2/60 disabled:opacity-60"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-ink/70">
            {busy ? <Spinner className="h-4 w-4" /> : <IconUpload width={20} height={20} className="text-brand-700" />}
            {busy ? "Mengunggah berkas ke Cloudinary…" : label}
          </span>
          <span className="text-xs text-ink/50">PDF, Word, Excel, ZIP, atau Gambar · Maks. 10 MB</span>
        </button>
      )}
      {error && <p className="mt-1.5 text-sm font-medium text-red-700">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        disabled={busy || disabled}
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
