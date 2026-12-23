"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau foto anggota dari Cloudinary */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { IconDownload, IconForm, IconSearch, Spinner } from "@/components/icons";
import { cloudinaryThumb, extractFileName } from "@/lib/cloudinary";
import { findByNia, firebaseErrorMessage, formatValue, normalizeNia } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useFormFields } from "@/lib/hooks";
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
  const lastAuto = useRef<string | null>(null);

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

  const visibleFields = (fields ?? []).filter(
    (f) => f.type !== "heading" && f.showInSearch && f.id !== "nia" && f.id !== "nama",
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
            {state.kind === "loading" ? <Spinner /> : <IconSearch />} Cari Data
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

      {state.kind === "found" && (
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-3 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-700 text-2xl font-bold text-white">
                {state.data.nama.charAt(0).toUpperCase() || "?"}
              </span>
              <div className="min-w-0">
                <h2 className="text-2xl leading-none font-bold break-words text-ink">{state.data.nama}</h2>
                <p className="text-sm font-semibold text-brand-700">NIA {state.data.nia}</p>
              </div>
            </div>
            <StatusBadge status={state.data.status} />
          </div>
          {visibleFields.length > 0 && (
            <dl className="divide-y divide-ink/10">
              {visibleFields.map((f) => (
                <div key={f.id} className="grid grid-cols-5 gap-3 px-5 py-3.5 text-sm sm:px-6">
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
          <p className="border-t border-ink/10 px-5 py-3 text-xs text-ink/55 sm:px-6">
            Jika terdapat kesalahan data, silakan hubungi pengurus PR. Pagar Nusa PP. Darul Ma&apos;arif.
          </p>
        </div>
      )}
    </div>
  );
}
