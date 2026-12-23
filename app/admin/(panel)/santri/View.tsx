"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DynamicField, { validateValues } from "@/components/DynamicField";
import Modal from "@/components/admin/Modal";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import {
  IconDownload,
  IconEdit,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconFile,
  IconTrash,
  IconUpload,
  Spinner,
} from "@/components/icons";
import { downloadTemplate } from "@/lib/excel-anggota";
import ImportExcelModal from "./ImportExcelModal";
import {
  adminDeleteSantri,
  adminSaveSantri,
  firebaseErrorMessage,
  formatDateTime,
  formatValue,
  getFormFields,
  isNiaRequired,
  listSantri,
  normalizeNia,
  validateNia,
} from "@/lib/data";
import { STATUS_LIST, type FieldValues, type FormField, type Santri, type StatusSantri } from "@/lib/types";

type Editing = { original: Santri | null };

export default function SantriPage() {
  const [items, setItems] = useState<Santri[] | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [importing, setImporting] = useState(false);
  const [templateBusy, setTemplateBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [list, f] = await Promise.all([listSantri(), getFormFields()]);
      setItems(list);
      setFields(f);
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    load();
    // Pintasan dari dashboard: /admin/santri?import=1 langsung membuka jendela impor
    if (new URLSearchParams(window.location.search).get("import") === "1") {
      setImporting(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [load]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (items ?? []).filter((s) => {
      if (status && s.status !== status) return false;
      if (!term) return true;
      return (
        s.nia.toLowerCase().includes(term) ||
        s.nama.toLowerCase().includes(term) ||
        Object.values(s.data).some((v) => String(v).toLowerCase().includes(term))
      );
    });
  }, [items, q, status]);

  const inputFields = fields.filter((f) => f.type !== "heading");
  const summaryFields = inputFields
    .filter((f) => f.id !== "nia" && f.id !== "nama" && f.type !== "image" && f.type !== "file")
    .slice(0, 2);

  const exportCsv = () => {
    const cols = inputFields;
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = [...cols.map((c) => c.label), "Status", "Tanggal Daftar"].map(esc).join(",");
    const rows = filtered.map((s) =>
      [...cols.map((c) => s.data[c.id] ?? ""), s.status, formatDateTime(s.createdAt)].map(esc).join(","),
    );
    const blob = new Blob(["\ufeff" + [header, ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-anggota-pagar-nusa-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const unduhTemplate = async () => {
    setTemplateBusy(true);
    try {
      await downloadTemplate(fields);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setTemplateBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Database Anggota"
        description={items ? `${items.length} data pendataan anggota tersimpan` : "Memuat data…"}
        actions={
          <>
            <button className="btn-outline" onClick={load} aria-label="Muat ulang">
              <IconRefresh />
            </button>
            <button className="btn-outline" onClick={exportCsv} disabled={!filtered.length}>
              <IconDownload /> Ekspor CSV
            </button>
            <button className="btn-outline" onClick={unduhTemplate} disabled={!fields.length || templateBusy}>
              {templateBusy ? <Spinner /> : <IconFile />} Template Excel
            </button>
            <button className="btn-outline" onClick={() => setImporting(true)} disabled={!fields.length || !items}>
              <IconUpload /> Import Excel
            </button>
            <button className="btn-primary" onClick={() => setEditing({ original: null })} disabled={!fields.length}>
              <IconPlus /> Tambah
            </button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" />
          <input
            className="input pl-11"
            placeholder="Cari nama, NIA, atau data lain…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="input sm:w-56" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Semua status</option>
          {STATUS_LIST.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!items ? (
        <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
          <Spinner /> Memuat data…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/55">
          {items.length ? "Tidak ada data yang cocok dengan pencarian." : "Belum ada data anggota."}
        </div>
      ) : (
        <>
          {/* Mobile: kartu */}
          <ul className="space-y-2.5 md:hidden">
            {filtered.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => setEditing({ original: s })}
                  className="card flex w-full items-start justify-between gap-3 p-4 text-left active:bg-paper"
                >
                  <div className="min-w-0">
                    <p className="font-bold break-words text-ink">{s.nama}</p>
                    <p className={`text-sm font-semibold ${s.nia ? "text-brand-700" : "text-ink/40"}`}>{s.nia ? `NIA ${s.nia}` : "Tanpa NIA"}</p>
                    {summaryFields.map((f) => (
                      <p key={f.id} className="truncate text-xs text-ink/55">
                        {f.label}: {formatValue(f, s.data[f.id])}
                      </p>
                    ))}
                  </div>
                  <StatusBadge status={s.status} />
                </button>
              </li>
            ))}
          </ul>

          {/* Desktop: tabel */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/10 bg-paper text-xs font-semibold tracking-wide text-ink/55 uppercase">
                <tr>
                  <th className="px-4 py-3">NIA</th>
                  <th className="px-4 py-3">Nama</th>
                  {summaryFields.map((f) => (
                    <th key={f.id} className="px-4 py-3">
                      {f.label}
                    </th>
                  ))}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Didaftarkan</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-paper">
                    <td className={`px-4 py-3 font-semibold whitespace-nowrap ${s.nia ? "text-brand-700" : "text-ink/35"}`}>{s.nia || "–"}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{s.nama}</td>
                    {summaryFields.map((f) => (
                      <td key={f.id} className="px-4 py-3 text-ink/70">
                        {formatValue(f, s.data[f.id])}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink/55">{formatDateTime(s.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setEditing({ original: s })} className="btn-ghost min-h-9 px-3">
                        <IconEdit width={16} height={16} /> Ubah
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {importing && items && (
        <ImportExcelModal
          fields={fields}
          existing={items}
          onDownloadTemplate={unduhTemplate}
          onClose={() => setImporting(false)}
          onDone={load}
        />
      )}

      {editing && (
        <SantriEditor
          key={editing.original?.id ?? "__new"}
          fields={fields}
          original={editing.original}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function SantriEditor({
  fields,
  original,
  onClose,
  onSaved,
}: {
  fields: FormField[];
  original: Santri | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [values, setValues] = useState<FieldValues>(() => ({ ...(original?.data ?? {}) }));
  const [status, setStatus] = useState<StatusSantri>(original?.status ?? "Terverifikasi");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async () => {
    setError(null);
    const cleaned: FieldValues = {};
    for (const f of fields) if (f.type !== "heading") cleaned[f.id] = (values[f.id] ?? "").trim();
    // simpan juga nilai lama yang kolomnya sudah dihapus dari formulir
    for (const [k, v] of Object.entries(values)) if (!(k in cleaned)) cleaned[k] = v;
    cleaned.nia = normalizeNia(cleaned.nia ?? "");
    const errs = validateValues(fields, cleaned);
    const niaErr = validateNia(cleaned.nia, isNiaRequired(fields));
    if (niaErr) errs.nia = niaErr;
    else delete errs.nia;
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError("Periksa kembali isian yang ditandai merah.");
      return;
    }
    setBusy(true);
    try {
      await adminSaveSantri(fields, cleaned, status, original);
      onSaved();
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!original) return;
    setBusy(true);
    try {
      await adminDeleteSantri(original);
      onSaved();
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={original ? `Ubah Data: ${original.nama}` : "Tambah Data Anggota"}
      onClose={busy ? () => {} : onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 pb-1 sm:flex-row sm:justify-between">
          {original ? (
            confirmDelete ? (
              <div className="flex gap-2">
                <button className="btn-danger flex-1" onClick={remove} disabled={busy}>
                  Ya, hapus
                </button>
                <button className="btn-outline flex-1" onClick={() => setConfirmDelete(false)} disabled={busy}>
                  Batal
                </button>
              </div>
            ) : (
              <button className="btn-ghost text-red-600 hover:bg-red-50" onClick={() => setConfirmDelete(true)} disabled={busy}>
                <IconTrash /> Hapus
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button className="btn-outline flex-1 sm:flex-none" onClick={onClose} disabled={busy}>
              Batal
            </button>
            <button className="btn-primary flex-1 sm:flex-none" onClick={save} disabled={busy}>
              {busy && <Spinner />} Simpan
            </button>
          </div>
        </div>
      }
    >
      <div className="mb-5 rounded-md bg-paper p-4">
        <p className="label">Status Data</p>
        <div className="flex flex-wrap gap-2">
          {STATUS_LIST.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition ${
                status === s ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink/70 ring-ink/20"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        {original && (
          <p className="mt-3 text-xs text-ink/55">
            Didaftarkan {formatDateTime(original.createdAt)} &middot; Diubah {formatDateTime(original.updatedAt)}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <DynamicField
            key={f.id}
            field={f}
            value={values[f.id] ?? ""}
            error={errors[f.id]}
            disabled={busy}
            onChange={(v) => setValues((p) => ({ ...p, [f.id]: v }))}
          />
        ))}
      </div>

      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
    </Modal>
  );
}
