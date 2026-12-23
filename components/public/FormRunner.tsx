"use client";

/* eslint-disable @next/next/no-img-element -- banner & QRIS dari Cloudinary */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import DynamicField, { validateValues } from "@/components/DynamicField";
import ImageInput from "@/components/admin/ImageInput";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconCopy,
  IconExternal,
  IconForm,
  IconLeft,
  IconPin,
  IconShield,
  IconUsers,
  IconWhatsapp,
  Spinner,
} from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { getFormulir, kirimRespon, ringkasBiaya, rupiah, tagihanUntuk } from "@/lib/formulir";
import type { FieldValues, Formulir, MetodeBayar } from "@/lib/types";

type Step = { kind: "bagian"; index: number } | { kind: "grup" } | { kind: "bayar" };
type Load = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; msg: string } | { kind: "ok"; f: Formulir };

function langkahDari(f: Formulir): Step[] {
  const steps: Step[] = f.bagian
    .map((b, index) => ({ b, index }))
    .filter(({ b }) => b.fields.length > 0 || b.deskripsi.trim() || b.linkGrup.trim())
    .map(({ index }) => ({ kind: "bagian" as const, index }));
  if (f.grup.aktif && f.grup.url) steps.push({ kind: "grup" });
  if (f.biaya.tipe !== "gratis") steps.push({ kind: "bayar" });
  return steps;
}

function judulLangkah(f: Formulir, s: Step, i: number) {
  if (s.kind === "grup") return f.grup.judul || "Gabung Grup";
  if (s.kind === "bayar") return "Pembayaran";
  return f.bagian[s.index].judul || `Halaman ${i + 1}`;
}

function TombolGrup({ url, onClick, label = "Gabung Grup" }: { url: string; onClick?: () => void; label?: string }) {
  const wa = /whatsapp/i.test(url);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`btn w-full rounded-md py-3 text-white shadow-sm sm:w-auto ${wa ? "bg-[#1fa855] hover:bg-[#178f47]" : "bg-sky-600 hover:bg-sky-700"}`}
    >
      {wa ? <IconWhatsapp width={19} height={19} /> : <IconUsers width={19} height={19} />} {label}
      <IconExternal width={15} height={15} className="opacity-70" />
    </a>
  );
}

function Salin({ teks }: { teks: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-white px-2.5 py-1 text-xs font-semibold text-ink/70 hover:border-brand-400 hover:text-brand-700"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(teks);
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        } catch {
          /* papan klip ditolak */
        }
      }}
    >
      {ok ? <IconCheck width={13} height={13} /> : <IconCopy width={13} height={13} />} {ok ? "Disalin" : "Salin"}
    </button>
  );
}

export default function FormRunner() {
  const { id: raw } = useParams<{ id: string }>();
  const id = decodeURIComponent(raw);
  const [load, setLoad] = useState<Load>(
    isFirebaseConfigured ? { kind: "loading" } : { kind: "error", msg: "Firebase belum dikonfigurasi." },
  );
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FieldValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [grupDiklik, setGrupDiklik] = useState(false);
  const [grupOk, setGrupOk] = useState(false);
  const [kategori, setKategori] = useState<"" | "internal" | "eksternal">("");
  const [ikhlas, setIkhlas] = useState(0);
  const [metode, setMetode] = useState<"" | MetodeBayar>("");
  const [bukti, setBukti] = useState("");
  const [stepError, setStepError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ nominal: number; metode: string } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    // Tunggu sesi login dipulihkan agar admin bisa mencoba formulir yang masih draf.
    auth()
      .authStateReady()
      .then(() => getFormulir(id))
      .then((f) => {
        if (!active) return;
        if (f) document.title = `${f.judul} | PR. Pagar Nusa PP. Darul Ma'arif`;
        setLoad(f ? { kind: "ok", f } : { kind: "notfound" });
      })
      .catch((e) => active && setLoad({ kind: "error", msg: firebaseErrorMessage(e) }));
    return () => {
      active = false;
    };
  }, [id]);

  if (load.kind === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-ink/50">
        <Spinner /> Memuat formulir…
      </div>
    );
  }
  if (load.kind !== "ok") {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <IconForm width={28} height={28} />
        </span>
        <h1 className="mt-4 text-2xl font-bold">{load.kind === "notfound" ? "Formulir tidak ditemukan" : "Gagal memuat formulir"}</h1>
        <p className="mt-2 text-sm text-ink/60">
          {load.kind === "error" ? load.msg : "Formulir mungkin sudah dihapus atau tautannya salah."}
        </p>
        <Link href="/formulir" className="btn-primary mt-6">
          <IconLeft width={18} height={18} /> Lihat formulir lain
        </Link>
      </div>
    );
  }

  const f = load.f;
  const steps = langkahDari(f);
  const cur = steps[step];
  const last = step === steps.length - 1;
  const tagihan = tagihanUntuk(f, kategori);
  const perluKategori = f.biaya.tipe === "berjenjang";
  const nominal = tagihan.tipe === "tetap" ? tagihan.harga : tagihan.tipe === "ikhlas" ? ikhlas : 0;
  const metodeAktif = (["tunai", "transfer", "qris"] as MetodeBayar[]).filter((m) => f.metode[m]);

  const naik = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const cekLangkah = (s: Step | undefined): boolean => {
    setStepError(null);
    if (!s) return true;
    if (s.kind === "bagian") {
      const fields = f.bagian[s.index].fields;
      const trimmed: FieldValues = {};
      for (const fl of fields) trimmed[fl.id] = (values[fl.id] ?? "").trim();
      const errs = validateValues(fields, trimmed);
      setErrors(errs);
      const first = fields.find((x) => errs[x.id]);
      if (first) {
        document.getElementById(`f_${first.id}_lbl`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return false;
      }
    }
    if (s.kind === "grup" && f.grup.wajibKonfirmasi && !grupOk) {
      setStepError("Silakan bergabung ke grup lalu centang konfirmasi terlebih dahulu.");
      return false;
    }
    if (s.kind === "bayar") {
      if (perluKategori && !kategori) return setStepError("Pilih kategori peserta."), false;
      if (nominal > 0 && !metode) return setStepError("Pilih metode pembayaran."), false;
      if (nominal > 0 && (metode === "transfer" || metode === "qris") && !bukti)
        return setStepError("Unggah bukti pembayaran terlebih dahulu."), false;
    }
    return true;
  };

  const lanjut = () => {
    if (!cekLangkah(cur)) return;
    setStep((n) => n + 1);
    naik();
  };
  const kembali = () => {
    setStepError(null);
    setStep((n) => Math.max(0, n - 1));
    naik();
  };

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!last) return lanjut();
    if (!cekLangkah(cur)) return;
    setSending(true);
    try {
      const data: FieldValues = {};
      for (const b of f.bagian)
        for (const fl of b.fields) if (fl.type !== "heading" && values[fl.id]?.trim()) data[fl.id] = values[fl.id].trim();
      const m = nominal > 0 ? metode : "";
      await kirimRespon(f.id, { data, kategori, nominal, metode: m, bukti: m && m !== "tunai" ? bukti : "" });
      setDone({ nominal, metode: m });
      naik();
    } catch (err) {
      setStepError(
        (err as { code?: string }).code === "permission-denied"
          ? "Pendaftaran ditolak. Formulir mungkin sudah ditutup."
          : firebaseErrorMessage(err),
      );
    } finally {
      setSending(false);
    }
  };

  const ulang = () => {
    setValues({});
    setErrors({});
    setStep(0);
    setGrupDiklik(false);
    setGrupOk(false);
    setKategori("");
    setIkhlas(0);
    setMetode("");
    setBukti("");
    setDone(null);
    naik();
  };

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-brand-50 to-transparent" />
      <div ref={topRef} className="relative mx-auto max-w-3xl scroll-mt-28 px-3 py-5 sm:px-4 sm:py-8">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-ink/45 uppercase">
          <Link href="/" className="hover:text-brand-700">Beranda</Link>
          <span>/</span>
          <Link href="/formulir" className="hover:text-brand-700">Formulir</Link>
        </nav>

        {/* Kepala formulir */}
        <header className="card animate-rise overflow-hidden">
          {f.cover ? (
            <img src={f.cover} alt={f.judul} className="max-h-[420px] w-full object-cover" />
          ) : (
            <div className="h-3 bg-gradient-to-r from-brand-700 via-brand-500 to-gold-400" />
          )}
          <div className="p-4 sm:p-7">
            <div className="flex flex-wrap gap-1.5">
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${f.buka ? "bg-brand-100 text-brand-800" : "bg-red-50 text-red-700"}`}>
                {f.buka ? "Pendaftaran dibuka" : "Pendaftaran ditutup"}
              </span>
              <span className="rounded-full bg-gold-300/30 px-2.5 py-1 text-[10px] font-bold tracking-wider text-gold-600 uppercase">{ringkasBiaya(f)}</span>
              {!f.tampil && <span className="rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">Draf · hanya admin</span>}
            </div>
            <h1 className="mt-3 font-serif text-2xl leading-tight font-bold text-ink sm:text-[2rem]">{f.judul}</h1>
            {(f.waktu || f.lokasi) && (
              <div className="mt-3 flex flex-col gap-1.5 text-sm text-ink/65 sm:flex-row sm:gap-5">
                {f.waktu && <p className="flex items-center gap-2"><IconCalendar width={16} height={16} className="text-brand-600" /> {f.waktu}</p>}
                {f.lokasi && <p className="flex items-center gap-2"><IconPin width={16} height={16} className="text-brand-600" /> {f.lokasi}</p>}
              </div>
            )}
            {f.deskripsi && <p className="mt-4 border-t border-ink/10 pt-4 text-[15px] leading-relaxed whitespace-pre-line text-ink/75">{f.deskripsi}</p>}
          </div>
        </header>

        {done ? (
          <div className="card mt-5 animate-rise p-6 text-center sm:p-10">
            <span className="mx-auto flex h-16 w-16 animate-[rise_0.6s_var(--ease-out-expo)] items-center justify-center rounded-full bg-brand-100 text-brand-700 ring-8 ring-brand-50">
              <IconCheck width={34} height={34} />
            </span>
            <h2 className="mt-5 text-2xl font-bold text-ink">Pendaftaran Terkirim</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed whitespace-pre-line text-ink/70">{f.pesanSukses}</p>
            {done.nominal > 0 && (
              <div className="mx-auto mt-5 w-fit rounded-xl border border-dashed border-brand-300 bg-brand-50 px-5 py-3 text-sm">
                <p className="text-ink/60">Pembayaran {rupiah(done.nominal)} via <b className="text-ink">{done.metode === "tunai" ? "tunai di tempat" : done.metode.toUpperCase()}</b></p>
                <p className="mt-0.5 font-bold text-amber-700">Menunggu konfirmasi pengurus</p>
              </div>
            )}
            {f.grup.aktif && f.grup.url && (
              <div className="mt-6 flex justify-center">
                <TombolGrup url={f.grup.url} label="Buka Grup Peserta" />
              </div>
            )}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button type="button" className="btn-outline" onClick={ulang}>Isi Formulir Lagi</button>
              <Link href="/formulir" className="btn-ghost">Formulir lainnya</Link>
            </div>
          </div>
        ) : !f.buka ? (
          <div className="card mt-5 p-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-paper-2 text-ink/60"><IconShield width={26} height={26} /></span>
            <h2 className="mt-4 text-xl font-bold text-ink">Pendaftaran Ditutup</h2>
            <p className="mt-2 text-sm text-ink/60">Formulir ini sudah tidak menerima pendaftar baru. Hubungi pengurus untuk informasi lebih lanjut.</p>
            <Link href="/formulir" className="btn-primary mt-6">Lihat formulir lain</Link>
          </div>
        ) : steps.length === 0 ? (
          <div className="card mt-5 p-8 text-center text-sm text-ink/55">Formulir ini belum memiliki pertanyaan.</div>
        ) : (
          <form onSubmit={kirim} noValidate className="mt-5">
            {/* Indikator langkah */}
            {steps.length > 1 && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs font-semibold text-ink/55">
                  <span>Langkah {step + 1} dari {steps.length}</span>
                  <span className="truncate pl-3 text-brand-700">{judulLangkah(f, cur, step)}</span>
                </div>
                <div className="mt-2 flex gap-1.5">
                  {steps.map((s, i) => (
                    <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                      <span
                        className="block h-full rounded-full bg-brand-600 transition-all duration-500 ease-out-expo"
                        style={{ width: i <= step ? "100%" : "0%" }}
                      />
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div key={step} className="card animate-rise overflow-hidden">
              <div className="h-1 bg-brand-600" />
              <div className="p-4 sm:p-7">
                {cur.kind === "bagian" && (() => {
                  const b = f.bagian[cur.index];
                  return (
                    <>
                      {(b.judul || b.deskripsi) && (
                        <div className="mb-6 border-b border-ink/10 pb-4">
                          {b.judul && <h2 className="text-xl font-bold text-ink">{b.judul}</h2>}
                          {b.deskripsi && <p className="mt-1 text-sm whitespace-pre-line text-ink/60">{b.deskripsi}</p>}
                        </div>
                      )}
                      {b.linkGrup && (
                        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#1fa855]/30 bg-[#1fa855]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-ink/75">Bergabunglah ke grup peserta melalui tombol berikut.</p>
                          <TombolGrup url={b.linkGrup} />
                        </div>
                      )}
                      {b.fields.some((x) => x.required) && (
                        <p className="mb-5 text-xs text-ink/50">Pertanyaan bertanda <span className="font-bold text-red-500">*</span> wajib diisi.</p>
                      )}
                      <div className="grid gap-5 sm:grid-cols-2">
                        {b.fields.map((fl) => (
                          <DynamicField
                            key={fl.id}
                            field={fl}
                            value={values[fl.id] ?? ""}
                            error={errors[fl.id]}
                            disabled={sending}
                            onChange={(v) => {
                              setValues((p) => ({ ...p, [fl.id]: v }));
                              if (errors[fl.id]) setErrors((p) => ({ ...p, [fl.id]: "" }));
                            }}
                          />
                        ))}
                      </div>
                    </>
                  );
                })()}

                {cur.kind === "grup" && (
                  <div className="text-center">
                    <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1fa855]/10 text-[#178f47]">
                      <IconWhatsapp width={32} height={32} />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-ink">{f.grup.judul || "Gabung Grup Peserta"}</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed whitespace-pre-line text-ink/65">
                      {f.grup.deskripsi || "Silakan bergabung ke grup koordinasi peserta sebelum menyelesaikan pendaftaran."}
                    </p>
                    <div className="mt-5 flex justify-center">
                      <TombolGrup url={f.grup.url} onClick={() => setGrupDiklik(true)} />
                    </div>
                    {f.grup.wajibKonfirmasi && (
                      <label
                        className={`mx-auto mt-5 flex max-w-sm items-center gap-3 rounded-xl border p-4 text-left text-sm transition ${
                          grupDiklik ? "cursor-pointer border-brand-300 bg-brand-50 text-ink" : "border-ink/10 bg-paper text-ink/45"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="h-5 w-5 shrink-0 accent-brand-700"
                          disabled={!grupDiklik}
                          checked={grupOk}
                          onChange={(e) => setGrupOk(e.target.checked)}
                        />
                        <span>
                          Saya sudah masuk grup peserta
                          {!grupDiklik && <span className="block text-xs">Klik tombol gabung grup terlebih dahulu.</span>}
                        </span>
                      </label>
                    )}
                  </div>
                )}

                {cur.kind === "bayar" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-bold text-ink">Pembayaran</h2>
                      <p className="mt-1 text-sm text-ink/60">Selesaikan pembayaran pendaftaran kegiatan ini.</p>
                    </div>

                    {perluKategori && (
                      <div>
                        <p className="label">Kategori Peserta <span className="text-red-500">*</span></p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(["internal", "eksternal"] as const).map((k) => {
                            const kat = f.biaya[k];
                            const aktif = kategori === k;
                            return (
                              <button
                                key={k}
                                type="button"
                                onClick={() => {
                                  setKategori(k);
                                  setStepError(null);
                                }}
                                className={`rounded-xl border-2 p-4 text-left transition ${aktif ? "border-brand-600 bg-brand-50" : "border-ink/12 bg-white hover:border-ink/25"}`}
                              >
                                <span className="block text-sm font-bold text-ink">{kat.label}</span>
                                <span className="mt-1 block text-sm font-semibold text-brand-700">
                                  {kat.tipe === "gratis" ? "Gratis" : kat.tipe === "ikhlas" ? "Seikhlasnya" : rupiah(kat.harga)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(!perluKategori || kategori) && (
                      <>
                        {tagihan.tipe === "gratis" && (
                          <p className="rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-800">
                            Kategori ini tidak dikenakan biaya. Silakan lanjut kirim pendaftaran.
                          </p>
                        )}
                        {tagihan.tipe === "tetap" && (
                          <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-800 to-brand-700 p-5 text-white">
                            <span className="text-sm text-white/75">Total tagihan</span>
                            <span className="text-2xl font-extrabold">{rupiah(tagihan.harga)}</span>
                          </div>
                        )}
                        {tagihan.tipe === "ikhlas" && (
                          <div>
                            <label className="label" htmlFor="ikhlas">Nominal Infaq (seikhlasnya)</label>
                            <div className="relative max-w-xs">
                              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-ink/45">Rp</span>
                              <input
                                id="ikhlas"
                                className="input pl-10 text-lg font-bold"
                                inputMode="numeric"
                                placeholder="0"
                                value={ikhlas ? ikhlas.toLocaleString("id-ID") : ""}
                                onChange={(e) => setIkhlas(Number(e.target.value.replace(/\D/g, "")) || 0)}
                              />
                            </div>
                            <p className="mt-1.5 text-xs text-ink/50">Boleh dikosongkan bila tidak berinfaq.</p>
                          </div>
                        )}

                        {nominal > 0 && (
                          <div>
                            <p className="label">Metode Pembayaran <span className="text-red-500">*</span></p>
                            <div className="grid gap-2 sm:grid-cols-3">
                              {metodeAktif.map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setMetode(m);
                                    setStepError(null);
                                  }}
                                  className={`rounded-xl border-2 px-4 py-3 text-sm font-bold transition ${
                                    metode === m ? "border-brand-600 bg-brand-50 text-brand-800" : "border-ink/12 bg-white text-ink/70 hover:border-ink/25"
                                  }`}
                                >
                                  {m === "tunai" ? "Tunai di tempat" : m === "transfer" ? "Transfer Bank" : "QRIS"}
                                </button>
                              ))}
                            </div>

                            {metode === "tunai" && (
                              <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-ink/70">
                                Bayar langsung kepada panitia saat kegiatan / daftar ulang. Status akan dikonfirmasi setelah pembayaran diterima.
                              </p>
                            )}
                            {metode === "transfer" && (
                              <div className="mt-4 rounded-xl border border-ink/10 bg-paper/70 p-4">
                                <p className="text-xs font-semibold text-ink/50 uppercase">{f.bank.nama}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-3">
                                  <p className="font-mono text-xl font-bold tracking-wide text-ink">{f.bank.rekening}</p>
                                  <Salin teks={f.bank.rekening} />
                                </div>
                                {f.bank.atasNama && <p className="mt-1 text-sm text-ink/65">a.n. {f.bank.atasNama}</p>}
                                <p className="mt-3 text-sm text-ink/70">Transfer tepat <b>{rupiah(nominal)}</b>.</p>
                              </div>
                            )}
                            {metode === "qris" && f.qrisGambar && (
                              <div className="mt-4 flex flex-col items-center rounded-xl border border-ink/10 bg-white p-4">
                                <img src={f.qrisGambar} alt="QRIS pembayaran" className="w-full max-w-[280px] rounded-lg" />
                                <p className="mt-3 text-center text-sm text-ink/70">
                                  Pindai dengan m-banking / e-wallet, lalu masukkan nominal <b>{rupiah(nominal)}</b>.
                                </p>
                              </div>
                            )}
                            {(metode === "transfer" || metode === "qris") && (
                              <div className="mt-4 max-w-xs">
                                <p className="label">Bukti Pembayaran <span className="text-red-500">*</span></p>
                                <ImageInput
                                  value={bukti}
                                  onChange={(v) => {
                                    setBukti(v);
                                    setStepError(null);
                                  }}
                                  scope="formulir"
                                  maxDim={1400}
                                  aspect="aspect-[3/4]"
                                  label="Unggah bukti"
                                  disabled={sending}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {stepError && (
                  <p role="alert" className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{stepError}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-ink/10 bg-paper/60 px-4 py-3.5 sm:px-7 sm:py-4">
                {step > 0 ? (
                  <button type="button" className="btn-ghost" onClick={kembali} disabled={sending}>
                    <IconLeft width={18} height={18} /> Kembali
                  </button>
                ) : (
                  <span />
                )}
                <button type="submit" className="btn-primary min-w-36 flex-1 sm:flex-none" disabled={sending}>
                  {sending ? (
                    <><Spinner /> Mengirim…</>
                  ) : last ? (
                    <>Kirim Pendaftaran <IconCheck width={18} height={18} /></>
                  ) : (
                    <>Berikutnya <IconArrowRight width={18} height={18} /></>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
