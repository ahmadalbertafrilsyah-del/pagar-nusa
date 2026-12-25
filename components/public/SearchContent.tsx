"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau foto anggota dari Cloudinary */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconDownload, IconForm, IconSearch, Spinner } from "@/components/icons";
import { cloudinaryThumb, extractFileName } from "@/lib/cloudinary";
import { findByNia, firebaseErrorMessage, formatValue, normalizeNia } from "@/lib/data";
import { pilihBlanko } from "@/lib/blanko";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useDaftarBlanko, useFormFields, useSiteSettings } from "@/lib/hooks";
import { isiBarcode, isKtaField, ktaValue } from "@/lib/kta";
import KartuAnggota from "./KartuAnggota";
import type { PublicSantri } from "@/lib/types";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; data: PublicSantri }
  | { kind: "notfound"; nia: string }
  | { kind: "error"; message: string };

export default function SearchContent() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("nia") ?? "";
  const [nia, setNia] = useState(initial);
  const [state, setState] = useState<State>({ kind: "idle" });
  const { fields } = useFormFields();
  const { settings } = useSiteSettings();
  const blankoList = useDaftarBlanko();
  const lastAuto = useRef<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const search = useCallback(async (raw: string) => {
    const q = normalizeNia(raw);
    if (!q) return;
    if (!isFirebaseConfigured) {
      setState({ kind: "error", message: "Firebase belum dikonfigurasi." });
      return;
    }
    setState({ kind: "loading" });
    try {
      const data = await findByNia(q);
      setState(data ? { kind: "found", data } : { kind: "notfound", nia: q });
    } catch (e) {
      setState({ kind: "error", message: firebaseErrorMessage(e) });
    }
  }, []);

  useEffect(() => {
    if (initial && lastAuto.current !== initial) {
      lastAuto.current = initial;
      search(initial);
    }
  }, [initial, search]);

  const found = state.kind === "found" ? state.data : null;
  const blanko = found && fields && blankoList ? pilihBlanko(blankoList.daftar, ktaValue(fields, found.data, "angkatan")) : null;
  const origin = (settings?.siteUrl || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  const barcode = found?.nia ? isiBarcode(found.nia, blanko?.isiBarcode ?? "tautan", origin) : "";

  const downloadPdf = async () => {
    if (!cardRef.current || !found) return;
    setPdf({ busy: true, error: null });
    try {
      const { downloadKartuPdf } = await import("@/lib/kta-pdf");
      const safe = `${found.nia}-${found.nama}`.replace(/[^a-z0-9-]+/gi, "-").replace(/-+/g, "-");
      await downloadKartuPdf(cardRef.current, `Kartu-Anggota-${safe}.pdf`);
      setPdf({ busy: false, error: null });
    } catch {
      setPdf({ busy: false, error: "Gagal membuat PDF. Periksa koneksi lalu coba lagi." });
    }
  };

  // Kolom tambahan yang diizinkan admin tampil di Cek Data, selain isian kartu
  const visibleFields = (fields ?? []).filter(
    (f) => f.type !== "heading" && f.showInSearch && f.id !== "nia" && f.id !== "nama" && !isKtaField(f),
  );

  return (
    <div className="space-y-5">
      <form
        className="card p-4 shadow-xl shadow-ink/10 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const q = nia.trim();
          if (!q) return;
          lastAuto.current = q;
          router.replace(`/cek-data?nia=${encodeURIComponent(q)}`, { scroll: false });
          search(q);
        }}
      >
        <label htmlFor="nia" className="label">
          Nomor Induk Anggota (NIA)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="nia"
            className="input text-lg font-semibold tracking-wide"
            placeholder="Masukkan NIA Anda"
            autoCapitalize="characters"
            autoComplete="off"
            enterKeyHint="search"
            value={nia}
            onChange={(e) => setNia(e.target.value)}
          />
          <button type="submit" className="btn-primary px-6 py-3" disabled={state.kind === "loading"}>
            {state.kind === "loading" ? <Spinner /> : <IconSearch />} Cari
          </button>
        </div>
      </form>

      {state.kind === "loading" && (
        <div className="card flex items-center justify-center gap-3 p-8 text-ink/55">
          <Spinner /> Mencari data…
        </div>
      )}

      {state.kind === "error" && (
        <div role="alert" className="card border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700">
          {state.message}
        </div>
      )}

      {state.kind === "notfound" && (
        <div className="card p-6 text-center sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper-2 text-ink/60"><IconSearch width={26} height={26} /></span>
          <h2 className="mt-4 text-2xl font-bold text-ink">Data tidak ditemukan</h2>
          <p className="mt-1 text-sm text-ink/70">
            Tidak ada data dengan NIA <b className="text-ink">{state.nia}</b>. Periksa kembali NIA Anda atau
            lakukan pendataan terlebih dahulu.
          </p>
          <Link href="/formulir/anggota" className="btn-primary mt-5">
            <IconForm /> Isi Formulir
          </Link>
        </div>
      )}

      {state.kind === "found" && (!fields || !blankoList) && (
        <div className="card flex items-center justify-center gap-3 p-8 text-ink/55">
          <Spinner /> Menyiapkan tanda pengenal…
        </div>
      )}

      {state.kind === "found" && fields && blankoList && (
        <div className="animate-rise space-y-4">
          <KartuAnggota data={state.data} fields={fields} blanko={blanko} barcode={barcode} cardRef={cardRef} />

          {state.data.status === "Terverifikasi" && (
            <div className="mx-auto flex max-w-[440px] flex-col items-center gap-1.5">
              <button type="button" className="btn-primary px-6" onClick={downloadPdf} disabled={pdf.busy}>
                {pdf.busy ? <Spinner /> : <IconDownload />} {pdf.busy ? "Menyiapkan PDF…" : "Download PDF"}
              </button>
              {pdf.error && (
                <p role="alert" className="text-center text-xs font-medium text-red-700">
                  {pdf.error}
                </p>
              )}
            </div>
          )}

          {visibleFields.length > 0 && (
            <dl className="card mx-auto max-w-[440px] divide-y divide-ink/10 overflow-hidden">
              {visibleFields.map((f) => (
                <div key={f.id} className="grid grid-cols-5 gap-3 px-4 py-3 text-sm sm:px-5">
                  <dt className="col-span-2 text-ink/55">{f.label}</dt>
                  <dd className="col-span-3 font-semibold break-words text-ink">
                    {f.type === "image" && state.data.data[f.id] ? (
                      <a href={state.data.data[f.id]} target="_blank" rel="noopener noreferrer" className="inline-block">
                        <img
                          src={cloudinaryThumb(state.data.data[f.id], 240)}
                          alt={f.label}
                          className="h-20 w-20 rounded-md border border-ink/10 object-cover"
                        />
                      </a>
                    ) : f.type === "file" && state.data.data[f.id] ? (
                      <a
                        href={state.data.data[f.id]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-brand-700 hover:underline"
                      >
                        <IconDownload width={15} height={15} /> {extractFileName(state.data.data[f.id])}
                      </a>
                    ) : (
                      formatValue(f, state.data.data[f.id])
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <p className="mx-auto max-w-[440px] text-center text-xs text-ink/55">
            Jika terdapat kesalahan data, silakan hubungi pengurus Pagar Nusa Darul Ma&apos;arif.
          </p>
        </div>
      )}
    </div>
  );
}
