"use client";

/* eslint-disable @next/next/no-img-element -- bukti bayar dari Cloudinary */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import { IconDownload, IconEdit, IconExternal, IconLeft, IconSearch, IconTrash, Spinner } from "@/components/icons";
import { firebaseErrorMessage, formatDateTime, formatValue } from "@/lib/data";
import {
  adminDeleteRespon,
  adminListRespon,
  adminSetStatusBayar,
  getFormulir,
  rupiah,
  semuaPertanyaan,
} from "@/lib/formulir";
import type { FormField, Formulir, ResponFormulir, StatusBayar } from "@/lib/types";

const METODE: Record<string, string> = { tunai: "Tunai", transfer: "Transfer", qris: "QRIS", "": "-" };

const STATUS_STYLE: Record<StatusBayar, string> = {
  Gratis: "bg-paper-2 text-ink/60",
  "Menunggu Konfirmasi": "bg-amber-100 text-amber-800",
  Lunas: "bg-brand-100 text-brand-800",
};

const isUrl = (v: string) => /^https:\/\//i.test(v);

function Jawaban({ f, v }: { f: FormField; v: string | undefined }) {
  if (!v) return <span className="text-ink/30">-</span>;
  if ((f.type === "image" || f.type === "file") && isUrl(v))
    return (
      <a href={v} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 underline">
        Lihat <IconExternal width={12} height={12} />
      </a>
    );
  return <>{formatValue(f, v)}</>;
}

function csvCell(v: string | number) {
  const s = String(v ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ResponView() {
  const { id: raw } = useParams<{ id: string }>();
  const id = decodeURIComponent(raw);
  const [form, setForm] = useState<Formulir | null>(null);
  const [rows, setRows] = useState<ResponFormulir[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<"" | StatusBayar>("");
  const [detail, setDetail] = useState<ResponFormulir | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getFormulir(id), adminListRespon(id)])
      .then(([f, r]) => {
        if (!active) return;
        if (!f) setError("Formulir tidak ditemukan.");
        setForm(f);
        setRows(r);
      })
      .catch((e) => {
        if (!active) return;
        setError(firebaseErrorMessage(e));
        setRows([]);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const tanya = useMemo(() => (form ? semuaPertanyaan(form) : []), [form]);
  const berjenjang = form?.biaya.tipe === "berjenjang";
  const kategoriLabel = (k: string) =>
    k === "internal" ? form?.biaya.internal.label : k === "eksternal" ? form?.biaya.eksternal.label : "-";

  const tampil = useMemo(() => {
    if (!rows) return null;
    const q = cari.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.statusBayar === status) &&
        (!q || Object.values(r.data).join(" ").toLowerCase().includes(q)),
    );
  }, [rows, cari, status]);

  const stat = useMemo(() => {
    const r = rows ?? [];
    return {
      total: r.length,
      menunggu: r.filter((x) => x.statusBayar === "Menunggu Konfirmasi").length,
      lunas: r.filter((x) => x.statusBayar === "Lunas").length,
      dana: r.filter((x) => x.statusBayar === "Lunas").reduce((n, x) => n + x.nominal, 0),
    };
  }, [rows]);

  const ubahStatus = async (r: ResponFormulir, s: StatusBayar) => {
    const prev = r.statusBayar;
    const apply = (st: StatusBayar) => {
      setRows((list) => list!.map((x) => (x.id === r.id ? { ...x, statusBayar: st } : x)));
      setDetail((d) => (d?.id === r.id ? { ...d, statusBayar: st } : d));
    };
    apply(s);
    try {
      await adminSetStatusBayar(id, r.id, s);
    } catch (e) {
      apply(prev);
      setError(firebaseErrorMessage(e));
    }
  };

  const hapus = async (r: ResponFormulir) => {
    if (!confirm("Hapus data pendaftar ini secara permanen?")) return;
    try {
      await adminDeleteRespon(id, r.id);
      setRows((list) => list!.filter((x) => x.id !== r.id));
      setDetail(null);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    }
  };

  const unduh = () => {
    if (!form || !tampil) return;
    const head = ["No", "Waktu Daftar", ...(berjenjang ? ["Kategori"] : []), ...tanya.map((f) => f.label), "Nominal", "Metode", "Status Bayar", "Bukti Bayar"];
    const body = tampil.map((r, i) => [
      i + 1,
      formatDateTime(r.createdAt),
      ...(berjenjang ? [kategoriLabel(r.kategori) ?? "-"] : []),
      ...tanya.map((f) => (r.data[f.id] ? formatValue(f, r.data[f.id]) : "")),
      r.nominal,
      METODE[r.metode],
      r.statusBayar,
      r.bukti,
    ]);
    const csv = "\uFEFF" + [head, ...body].map((row) => row.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pendaftar-${form.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const berbayar = !!rows?.some((r) => r.nominal > 0 || r.metode);

  return (
    <>
      <PageHeader
        title="Data Pendaftar"
        description={form?.judul ?? "Memuat…"}
        actions={
          <>
            <Link href="/admin/formulir" className="btn-ghost">
              <IconLeft width={18} height={18} /> Semua Formulir
            </Link>
            <Link href={`/admin/formulir/${encodeURIComponent(id)}`} className="btn-outline">
              <IconEdit width={17} height={17} /> Ubah Formulir
            </Link>
            <button className="btn-primary" onClick={unduh} disabled={!tampil?.length}>
              <IconDownload width={17} height={17} /> Unduh CSV
            </button>
          </>
        }
      />

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total Pendaftar", String(stat.total)],
          ["Menunggu Konfirmasi", String(stat.menunggu)],
          ["Lunas", String(stat.lunas)],
          ["Dana Masuk (Lunas)", rupiah(stat.dana)],
        ].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="text-xs font-semibold text-ink/50">{l}</p>
            <p className="mt-1 text-xl font-extrabold text-ink">{v}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <IconSearch width={17} height={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" />
          <input className="input pl-10" placeholder="Cari nama atau jawaban…" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
        {berbayar && (
          <select className="input sm:w-56" value={status} onChange={(e) => setStatus(e.target.value as "" | StatusBayar)}>
            <option value="">Semua status</option>
            <option>Menunggu Konfirmasi</option>
            <option>Lunas</option>
            <option>Gratis</option>
          </select>
        )}
      </div>

      {!tampil ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
          <Spinner /> Memuat data pendaftar…
        </div>
      ) : tampil.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/55">
          {rows?.length ? "Tidak ada data yang cocok dengan filter." : "Belum ada pendaftar. Data akan muncul di sini setelah peserta mengirim formulir."}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left text-sm">
              <thead className="border-b border-ink/10 bg-paper text-xs font-bold tracking-wide text-ink/55 uppercase">
                <tr>
                  <th className="px-4 py-3">No</th>
                  {berjenjang && <th className="px-4 py-3">Kategori</th>}
                  {tanya.slice(0, 6).map((f) => (
                    <th key={f.id} className="max-w-[200px] truncate px-4 py-3" title={f.label}>{f.label}</th>
                  ))}
                  {berbayar && (
                    <>
                      <th className="px-4 py-3">Nominal</th>
                      <th className="px-4 py-3">Metode</th>
                      <th className="px-4 py-3">Status</th>
                    </>
                  )}
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {tampil.map((r, i) => (
                  <tr key={r.id} className="cursor-pointer transition hover:bg-brand-50/40" onClick={() => setDetail(r)}>
                    <td className="px-4 py-3 font-semibold text-ink/40">{i + 1}</td>
                    {berjenjang && <td className="px-4 py-3">{kategoriLabel(r.kategori)}</td>}
                    {tanya.slice(0, 6).map((f) => (
                      <td key={f.id} className="max-w-[220px] truncate px-4 py-3">
                        <Jawaban f={f} v={r.data[f.id]} />
                      </td>
                    ))}
                    {berbayar && (
                      <>
                        <td className="px-4 py-3 font-semibold">{r.nominal ? rupiah(r.nominal) : "-"}</td>
                        <td className="px-4 py-3">{METODE[r.metode]}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[r.statusBayar]}`}>{r.statusBayar}</span>
                        </td>
                      </>
                    )}
                    <td className="px-4 py-3 text-xs text-ink/55">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-brand-700">Detail &rsaquo;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tanya.length > 6 && (
            <p className="border-t border-ink/10 px-4 py-2.5 text-xs text-ink/50">
              Tabel menampilkan 6 pertanyaan pertama. Klik baris untuk melihat semua jawaban, atau unduh CSV.
            </p>
          )}
        </div>
      )}

      <Modal
        open={!!detail}
        title="Detail Pendaftar"
        onClose={() => setDetail(null)}
        wide
        footer={
          detail && (
            <div className="flex w-full flex-wrap justify-between gap-2">
              <button className="btn-ghost text-red-600 hover:bg-red-50" onClick={() => hapus(detail)}>
                <IconTrash /> Hapus
              </button>
              <button className="btn-outline" onClick={() => setDetail(null)}>Tutup</button>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-5">
            <p className="text-xs text-ink/50">Dikirim {formatDateTime(detail.createdAt)}</p>
            {form?.bagian.map((b, bi) => {
              const fs = b.fields.filter((f) => f.type !== "heading");
              if (!fs.length) return null;
              return (
                <div key={b.id}>
                  <p className="mb-2 text-xs font-bold tracking-wide text-brand-700 uppercase">{b.judul || `Halaman ${bi + 1}`}</p>
                  <dl className="divide-y divide-ink/8 rounded-xl border border-ink/10">
                    {fs.map((f) => (
                      <div key={f.id} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[40%_1fr] sm:gap-4">
                        <dt className="text-sm text-ink/55">{f.label}</dt>
                        <dd className="text-sm font-medium break-words whitespace-pre-line text-ink">
                          <Jawaban f={f} v={detail.data[f.id]} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}

            {(detail.nominal > 0 || detail.metode) && (
              <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
                <p className="mb-3 text-xs font-bold tracking-wide text-brand-800 uppercase">Pembayaran</p>
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="space-y-1 text-sm">
                    {berjenjang && <p>Kategori: <b>{kategoriLabel(detail.kategori)}</b></p>}
                    <p>Nominal: <b>{rupiah(detail.nominal)}</b></p>
                    <p>Metode: <b>{METODE[detail.metode]}</b></p>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-ink/60">Status:</span>
                      {(["Menunggu Konfirmasi", "Lunas"] as StatusBayar[]).map((s) => (
                        <button
                          key={s}
                          onClick={() => ubahStatus(detail, s)}
                          className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                            detail.statusBayar === s ? `${STATUS_STYLE[s]} border-transparent` : "border-ink/15 bg-white text-ink/55 hover:border-ink/30"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  {detail.bukti && (
                    <a href={detail.bukti} target="_blank" rel="noreferrer" className="block">
                      <img src={detail.bukti} alt="Bukti pembayaran" className="h-40 w-32 rounded-lg border border-ink/10 object-cover" />
                      <span className="mt-1 block text-center text-xs font-semibold text-brand-700">Bukti bayar ↗</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
