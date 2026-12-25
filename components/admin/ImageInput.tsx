"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau URL Cloudinary / gambar */
import { useRef, useState } from "react";
import { IconTrash, IconUpload, Spinner } from "@/components/icons";
import { cloudinaryThumb, uploadImageToCloudinary, type UploadScope } from "@/lib/cloudinary";

/** Pilih gambar -> dioptimalkan di browser -> diunggah ke Cloudinary -> mengembalikan URL HTTPS. */
export default function ImageInput({
  value,
  onChange,
  scope = "pengaturan",
  maxDim = 1400,
  quality = 0.82,
  aspect = "aspect-[16/10]",
  label = "Pilih gambar",
  disabled = false,
  contain = false,
}: {
  value: string;
  onChange: (v: string) => void;
  scope?: UploadScope;
  maxDim?: number;
  quality?: number;
  aspect?: string;
  label?: string;
  disabled?: boolean;
  /** Tampilkan gambar utuh (tidak dipotong), mis. tanda tangan */
  contain?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file?: File) => {
    if (!file || disabled) return;
    setBusy(true);
    setError(null);
    try {
      const url = await uploadImageToCloudinary(file, { scope, maxDim, quality });
      onChange(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div>
      <div className={`relative overflow-hidden rounded-md border border-dashed border-ink/25 bg-paper ${aspect}`}>
        {value ? (
          <img
            src={cloudinaryThumb(value, 900)}
            alt=""
            className={`absolute inset-0 h-full w-full ${contain ? "object-contain p-2" : "object-cover"}`}
          />
        ) : (
          <button
            type="button"
            disabled={busy || disabled}
            onClick={() => ref.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-sm font-semibold text-ink/55 hover:bg-paper-2/60 disabled:opacity-60"
          >
            {busy ? <Spinner /> : <IconUpload width={26} height={26} />}
            {busy ? "Mengunggah ke Sistem…" : label}
          </button>
        )}
      </div>
      {value && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-outline min-h-9 py-1.5"
            onClick={() => ref.current?.click()}
            disabled={busy || disabled}
          >
            {busy ? <Spinner className="h-4 w-4" /> : <IconUpload width={16} height={16} />} Ganti
          </button>
          <button
            type="button"
            className="btn-ghost min-h-9 py-1.5 text-red-700"
            onClick={() => onChange("")}
            disabled={busy || disabled}
          >
            <IconTrash width={16} height={16} /> Hapus
          </button>
        </div>
      )}
      {error && <p className="mt-1.5 text-sm font-medium text-red-700">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={busy || disabled}
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
