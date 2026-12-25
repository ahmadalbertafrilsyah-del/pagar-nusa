"use client";

import { useEffect, useMemo, useState } from "react";
import BlankoEditor from "@/components/admin/BlankoEditor";
import ImageInput from "@/components/admin/ImageInput";
import PageHeader from "@/components/admin/PageHeader";
import { IconPlus, IconTrash, Spinner } from "@/components/icons";
import {
  getDaftarBlanko,
  labelRentang,
  newBlanko,
  saveDaftarBlanko,
  type BlankoKartu,
  type DaftarBlanko,
  type ElemenKartu,
  type ElemenKey,
} from "@/lib/blanko";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { firebaseErrorMessage } from "@/lib/data";
import { clearConfigCache, useSiteSettings } from "@/lib/hooks";
import { formatTanggalIndo, isiBarcode, type IsiKartu } from "@/lib/kta";

function uid() {
  return `blanko_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

const CONTOH_NIA = "86160108000100";

function contohIsi(b: BlankoKartu): IsiKartu {
  return {
    nia: CONTOH_NIA,
    nama: "Ahmad Fulan bin Fulan",
    ttl: "Lamongan, 20 April 2004",
    alamat: "Jl. KH. Abdurrohman Musthofa No.21, Payaman, Solokuro, Lamongan",
    angkatan: String(b.mulai ?? b.sampai ?? new Date().getFullYear()),
    asalLatihan: "",
    tanggal: formatTanggalIndo(new Date()),
  };
}

const urlsOf = (d: DaftarBlanko) => d.daftar.flatMap((b) => [b.gambar, b.ttd, b.stempel]).filter(Boolean);

/** Pasangan blanko yang rentang angkatannya saling tumpang tindih. */
function cariTumpangTindih(list: BlankoKartu[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const lo = Math.max(a.mulai ?? -Infinity, b.mulai ?? -Infinity);
      const hi = Math.min(a.sampai ?? Infinity, b.sampai ?? Infinity);
      if (lo <= hi) out.push(`"${a.nama || "Tanpa nama"}" dan "${b.nama || "Tanpa nama"}"`);
    }
  }
  return out;
}

export default function AdminBlankoPage() {
  const [data, setData] = useState<DaftarBlanko | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getDaftarBlanko()
      .then((d) => {
        setData(d);
        setSaved(urlsOf(d));
      })
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const overlap = useMemo(() => (data ? cariTumpangTindih(data.daftar) : []), [data]);
  const { settings } = useSiteSettings();

  if (!data) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-600">{msg.text}</span> : <><Spinner /> Memuat blanko kartu…</>}
      </div>
    );
  }

  const change = (next: BlankoKartu[]) => {
    setData({ daftar: next });
    setDirty(true);
    setMsg(null);
  };
  const update = (id: string, patch: Partial<BlankoKartu>) =>
    change(data.daftar.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const updateElemen = (id: string, key: ElemenKey, patch: Partial<ElemenKartu>) =>
    setData((prev) => {
      if (!prev) return prev;
      return {
        daftar: prev.daftar.map((b) =>
          b.id === id ? { ...b, elemen: { ...b.elemen, [key]: { ...b.elemen[key], ...patch } } } : b,
        ),
      };
    });
  const origin = (settings?.siteUrl || window.location.origin).replace(/\/+$/, "");

  const add = () => {
    const last = Math.max(0, ...data.daftar.map((b) => b.sampai ?? b.mulai ?? 0));
    const mulai = last ? last + 1 : new Date().getFullYear();
    change([...data.daftar, newBlanko(uid(), `Blanko ${data.daftar.length + 1}`, mulai)]);
  };

  const remove = (b: BlankoKartu) => {
    if (!confirm(`Hapus "${b.nama || "blanko"}"? Kartu angkatan ${labelRentang(b)} akan kembali memakai desain bawaan.`)) return;
    change(data.daftar.filter((x) => x.id !== b.id));
  };

  const saveAll = async () => {
    for (const b of data.daftar) {
      if (!b.nama.trim()) return setMsg({ ok: false, text: "Setiap blanko harus memiliki nama." });
      if (!b.gambar) return setMsg({ ok: false, text: `Gambar untuk "${b.nama}" belum diunggah.` });
      if (b.mulai !== null && b.sampai !== null && b.mulai > b.sampai)
        return setMsg({ ok: false, text: `Rentang angkatan "${b.nama}" tidak valid (tahun awal melebihi tahun akhir).` });
    }
    setBusy(true);
    setMsg(null);
    try {
      await saveDaftarBlanko(data);
      clearConfigCache();
      // Bersihkan gambar lama yang sudah tidak dipakai
      const now = urlsOf(data);
      const unused = saved.filter((u) => !now.includes(u));
      if (unused.length) void deleteFromCloudinary(unused);
      setSaved(now);
      setDirty(false);
      setMsg({ ok: true, text: "Blanko kartu berhasil disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const year = (v: string) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <div>
      <PageHeader
        title="Blanko Kartu Anggota"
        description="Unggah blanko per rentang angkatan, lalu atur posisi foto, data, tanda tangan, dan barcode di atasnya."
        actions={
          <button type="button" className="btn-primary min-h-10" onClick={add}>
            <IconPlus width={18} height={18} /> Tambah Blanko
          </button>
        }
      />

      {overlap.length > 0 && (
        <div role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Rentang angkatan saling tumpang tindih: {overlap.join("; ")}. Untuk angkatan yang sama, blanko dengan tahun
          awal terbaru yang dipakai.
        </div>
      )}

      {data.daftar.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink/20 bg-white px-6 py-14 text-center">
          <p className="text-[15px] font-semibold text-ink">Belum ada blanko</p>
          <p className="mx-auto mt-1 max-w-md text-[14px] text-ink/55">
            Semua kartu di Cek Data memakai desain bawaan. Tambahkan blanko untuk memakai desain resmi beserta tanda
            tangan ketua.
          </p>
          <button type="button" className="btn-primary mt-5" onClick={add}>
            <IconPlus width={18} height={18} /> Tambah Blanko Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {data.daftar.map((b) => (
            <section key={b.id} className="overflow-hidden rounded-xl border border-ink/[0.08] bg-white">
              <header className="flex items-center justify-between gap-3 border-b border-ink/[0.07] px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <h2 className="truncate text-[15px] font-semibold text-ink">{b.nama || "Tanpa nama"}</h2>
                  <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[12px] font-medium text-brand-800 ring-1 ring-brand-700/15 ring-inset">
                    Angkatan {labelRentang(b)}
                  </span>
                </div>
                <button type="button" className="btn-ghost min-h-8 px-2.5 py-1 text-[13px] text-red-700" onClick={() => remove(b)}>
                  <IconTrash width={15} height={15} /> Hapus
                </button>
              </header>

              <div className="space-y-6 p-5">
                {/* Pengaturan */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="Nama blanko" id={`${b.id}-nama`}>
                    <input
                      id={`${b.id}-nama`}
                      className="input py-2.5 text-[15px]"
                      value={b.nama}
                      placeholder="mis. Ketua 2019–2022"
                      onChange={(e) => update(b.id, { nama: e.target.value })}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Dari angkatan" id={`${b.id}-mulai`}>
                      <input
                        id={`${b.id}-mulai`}
                        className="input py-2.5 text-[15px] tabular-nums"
                        type="number"
                        inputMode="numeric"
                        placeholder="Awal"
                        value={b.mulai ?? ""}
                        onChange={(e) => update(b.id, { mulai: year(e.target.value) })}
                      />
                    </Field>
                    <Field label="Sampai" id={`${b.id}-sampai`}>
                      <input
                        id={`${b.id}-sampai`}
                        className="input py-2.5 text-[15px] tabular-nums"
                        type="number"
                        inputMode="numeric"
                        placeholder="Sekarang"
                        value={b.sampai ?? ""}
                        onChange={(e) => update(b.id, { sampai: year(e.target.value) })}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
                    <Field label="Nama ketua" id={`${b.id}-ketua`}>
                      <input
                        id={`${b.id}-ketua`}
                        className="input py-2.5 text-[15px]"
                        value={b.namaKetua}
                        placeholder="Penanda tangan"
                        onChange={(e) => update(b.id, { namaKetua: e.target.value })}
                      />
                    </Field>
                    <Field label="NIA ketua" id={`${b.id}-nia-ketua`}>
                      <input
                        id={`${b.id}-nia-ketua`}
                        className="input py-2.5 text-[15px] tabular-nums"
                        value={b.niaKetua}
                        placeholder="NIA"
                        onChange={(e) => update(b.id, { niaKetua: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label="Isi barcode">
                    <div className="grid grid-cols-2 gap-1 rounded-md border border-ink/15 p-1">
                      {(
                        [
                          ["tautan", "Tautan Cek Data"],
                          ["nia", "NIA saja"],
                        ] as const
                      ).map(([v, l]) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={b.isiBarcode === v}
                          onClick={() => update(b.id, { isiBarcode: v })}
                          className={`rounded px-2 py-1.5 text-[13px] font-medium transition ${
                            b.isiBarcode === v ? "bg-ink text-white" : "text-ink/65 hover:bg-ink/5"
                          }`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-[260px_200px_150px_1fr]">
                  <Field label="Gambar blanko">
                    <ImageInput
                      value={b.gambar}
                      onChange={(gambar) => update(b.id, { gambar })}
                      scope="pengaturan"
                      maxDim={2400}
                      quality={0.92}
                      aspect="aspect-[85.6/53.98]"
                      label="Unggah blanko (landscape)"
                    />
                  </Field>
                  <Field label="Tanda tangan ketua">
                    <ImageInput
                      value={b.ttd}
                      onChange={(ttd) => update(b.id, { ttd })}
                      scope="pengaturan"
                      maxDim={1200}
                      quality={0.95}
                      aspect="aspect-[85.6/53.98]"
                      label="Unggah TTD (PNG transparan)"
                      contain
                    />
                  </Field>
                  <Field label="Stempel (1:1)">
                    <ImageInput
                      value={b.stempel}
                      onChange={(stempel) => update(b.id, { stempel })}
                      scope="pengaturan"
                      maxDim={900}
                      quality={0.95}
                      aspect="aspect-square"
                      label="Unggah stempel"
                      contain
                    />
                  </Field>
                  <ul className="space-y-1.5 self-start rounded-lg bg-paper/70 px-4 py-3 text-[13px] leading-relaxed text-ink/60 sm:col-span-3 lg:col-span-1">
                    <li>
                      <b className="font-semibold text-ink/80">Blanko</b>: rasio KTA 85,6 × 54 mm, disarankan 2022 × 1276 px.
                      Biarkan kolom isian kosong (hanya label &amp; titik dua).
                    </li>
                    <li>
                      <b className="font-semibold text-ink/80">TTD &amp; stempel</b>: PNG berlatar transparan agar menyatu
                      dengan blanko. Stempel berbentuk persegi 1:1.
                    </li>
                    <li>
                      Data diambil dari kolom formulir berlabel <i>Tempat Lahir</i>, <i>Tanggal Lahir</i>, <i>Alamat</i>,
                      dan <i>Angkatan</i>. Tanggal terbit = tanggal anggota diverifikasi.
                    </li>
                  </ul>
                </div>

                {/* Editor tata letak */}
                <div>
                  <h3 className="mb-3 text-[14px] font-semibold text-ink">Tata letak isian</h3>
                  {b.gambar ? (
                    <BlankoEditor
                      blanko={b}
                      isi={contohIsi(b)}
                      barcode={isiBarcode(CONTOH_NIA, b.isiBarcode, origin)}
                      onElemen={(key, patch) => {
                        updateElemen(b.id, key, patch);
                        setDirty(true);
                        setMsg(null);
                      }}
                    />
                  ) : (
                    <div className="flex aspect-[85.6/53.98] max-w-xl items-center justify-center rounded-lg border border-dashed border-ink/20 bg-paper/60 px-6 text-center text-[14px] text-ink/50">
                      Unggah gambar blanko — kotak posisi foto, data, TTD, stempel, tanggal, dan barcode akan muncul otomatis di sini.
                    </div>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm font-medium ${msg ? (msg.ok ? "text-brand-700" : "text-red-600") : dirty ? "text-amber-700" : "text-ink/55"}`}>
            {msg?.text ?? (dirty ? "Ada perubahan blanko yang belum disimpan." : "Semua perubahan tersimpan.")}
          </p>
          <button type="button" className="btn-primary" onClick={saveAll} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Blanko
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id?: string; children: React.ReactNode }) {
  return (
    <div>
      {id ? (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink/70">
          {label}
        </label>
      ) : (
        <span className="mb-1.5 block text-[13px] font-medium text-ink/70">{label}</span>
      )}
      {children}
    </div>
  );
}
