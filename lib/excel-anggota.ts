/**
 * Impor & templat Excel untuk Database Pendataan Anggota.
 * Pustaka SheetJS dimuat dinamis agar tidak membebani halaman lain.
 */
import { validateValues } from "@/components/DynamicField";
import { isNiaRequired, normalizeNia, validateNia } from "./data";
import { STATUS_LIST, type FieldValues, type FormField, type StatusSantri } from "./types";

const STATUS_HEADER = "Status";
const SHEET_DATA = "Data Anggota";

/** Kolom yang bisa diisi lewat Excel (unggahan foto/berkas tidak bisa). */
export function importableFields(fields: FormField[]): FormField[] {
  return fields.filter((f) => f.type !== "heading" && f.type !== "image" && f.type !== "file");
}

function petunjukKolom(f: FormField): string {
  const opsi = (f.options ?? []).join(" / ");
  switch (f.type) {
    case "date":
      return "Tanggal dengan format DD-MM-YYYY (hari-bulan-tahun), contoh 17-05-2008.";
    case "number":
      return "Hanya angka.";
    case "tel":
      return "Nomor HP, contoh 081234567890.";
    case "email":
      return "Alamat email.";
    case "select":
    case "radio":
      return `Pilih salah satu: ${opsi}${f.allowOther ? " (atau isian lain)" : ""}.`;
    case "checkbox":
      return `Boleh lebih dari satu, pisahkan dengan koma: ${opsi}${f.allowOther ? " (atau isian lain)" : ""}.`;
    case "scale":
      return `Angka 1 sampai ${f.scaleMax === 10 ? 10 : 5}.`;
    default:
      return f.id === "nia"
        ? `Nomor Induk Anggota. Huruf, angka, titik, strip, garis bawah. Harus unik.${f.required ? "" : " Boleh dikosongkan."}`
        : "Teks bebas.";
  }
}

/** Membuat & mengunduh file templat .xlsx sesuai susunan formulir saat ini. */
export async function downloadTemplate(fields: FormField[]): Promise<void> {
  const XLSX = await import("xlsx");
  const cols = importableFields(fields);
  const header = [...cols.map((c) => c.label), STATUS_HEADER];

  const ws = XLSX.utils.aoa_to_sheet([header]);
  ws["!cols"] = header.map((h) => ({ wch: Math.max(14, h.length + 4) }));
  // Kolom NIA & tanggal diformat teks: angka nol di depan NIA tidak hilang, dan
  // tanggal DD-MM-YYYY tidak diubah Excel menjadi format tanggal lokal (mis. bulan/hari).
  const textCols = cols.flatMap((c, i) => (c.id === "nia" || c.type === "date" ? [i] : []));
  if (textCols.length) {
    for (let r = 1; r <= 500; r++) {
      for (const c of textCols) ws[XLSX.utils.encode_cell({ r, c })] = { t: "s", v: "", z: "@" };
    }
    ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 500, c: header.length - 1 } });
  }

  const petunjuk = [
    ["Kolom", "Wajib?", "Cara Mengisi"],
    ...cols.map((c) => [c.label, c.required ? "Wajib" : "Opsional", petunjukKolom(c)]),
    [STATUS_HEADER, "Opsional", `Salah satu: ${STATUS_LIST.join(" / ")}. Jika kosong: Terverifikasi.`],
    [],
    ["Catatan"],
    ["• Isi data mulai baris ke-2 pada sheet \"Data Anggota\". Jangan ubah judul kolom di baris pertama."],
    ["• Satu baris = satu anggota. NIA tidak boleh ganda."],
    ["• Foto / berkas tidak dapat diimpor lewat Excel; unggah lewat tombol Ubah setelah impor."],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(petunjuk);
  ws2["!cols"] = [{ wch: 28 }, { wch: 10 }, { wch: 90 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, SHEET_DATA);
  XLSX.utils.book_append_sheet(wb, ws2, "Petunjuk");
  XLSX.writeFile(wb, "template-data-anggota-pagar-nusa.xlsx");
}

export type ImportRow = {
  /** Nomor baris di Excel (mulai 2) */
  baris: number;
  values: FieldValues;
  status: StatusSantri;
  errors: string[];
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function isValidYmd(s: string): boolean {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
}

function cellToString(f: FormField, v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return "";
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  let s = String(v).trim();
  if (f.type === "date") {
    // Format utama DD-MM-YYYY (juga DD/MM/YYYY & DD.MM.YYYY); YYYY-MM-DD tetap diterima
    const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (m) s = `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  }
  return s;
}

function matchOption(f: FormField, raw: string): string | null {
  const opt = (f.options ?? []).find((o) => o.toLowerCase() === raw.toLowerCase());
  if (opt) return opt;
  if (f.allowOther) return `Lainnya: ${raw.replace(/^lainnya\s*:\s*/i, "")}`;
  return null;
}

/** Membaca file Excel/CSV dan mencocokkan kolomnya dengan susunan formulir. */
export async function parseImportFile(
  file: File,
  fields: FormField[],
): Promise<{ rows: ImportRow[]; unknownHeaders: string[]; missingRequired: string[] }> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  const sheetName = wb.SheetNames.includes(SHEET_DATA) ? SHEET_DATA : wb.SheetNames[0];
  if (!sheetName) throw new Error("File tidak berisi sheet.");
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, defval: "", blankrows: false, raw: true });
  if (!aoa.length) throw new Error("File kosong. Isi data mulai baris ke-2 sesuai templat.");

  const cols = importableFields(fields);
  const headers = (aoa[0] ?? []).map((h) => String(h ?? "").trim());
  const map: (FormField | "status" | null)[] = headers.map((h) => {
    if (!h) return null;
    const k = norm(h);
    if (k === norm(STATUS_HEADER)) return "status";
    return cols.find((c) => norm(c.label) === k || norm(c.id) === k) ?? null;
  });
  const unknownHeaders = headers.filter((h, i) => h && map[i] === null);
  const mapped = new Set(map.filter((m): m is FormField => !!m && m !== "status").map((m) => m.id));
  const missingRequired = cols.filter((c) => c.required && !mapped.has(c.id)).map((c) => c.label);
  if (!mapped.has("nia") || !mapped.has("nama")) {
    throw new Error("Kolom NIA dan Nama Lengkap tidak ditemukan. Gunakan templat Excel yang disediakan.");
  }

  const seen = new Map<string, number>();
  const rows: ImportRow[] = [];
  aoa.slice(1).forEach((line, idx) => {
    const baris = idx + 2;
    const values: FieldValues = {};
    let status: StatusSantri = "Terverifikasi";
    const errors: string[] = [];

    map.forEach((m, i) => {
      if (!m) return;
      const cell = line[i];
      if (m === "status") {
        const s = String(cell ?? "").trim();
        if (!s) return;
        const found = STATUS_LIST.find((x) => x.toLowerCase() === s.toLowerCase());
        if (found) status = found;
        else errors.push(`Status "${s}" tidak dikenal.`);
        return;
      }
      let s = cellToString(m, cell);
      if (!s) return;
      if (m.id === "nia") s = normalizeNia(s);
      // Excel sering membuang angka 0 di depan nomor HP
      if (m.type === "tel" && typeof cell === "number" && s.startsWith("8")) s = "0" + s;
      if (m.type === "select" || m.type === "radio") {
        const o = matchOption(m, s);
        if (o === null) errors.push(`${m.label}: "${s}" bukan pilihan yang tersedia.`);
        else s = o;
      } else if (m.type === "checkbox") {
        const parts = s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
        const out: string[] = [];
        for (const p of parts) {
          const o = matchOption(m, p);
          if (o === null) errors.push(`${m.label}: "${p}" bukan pilihan yang tersedia.`);
          else out.push(o);
        }
        s = out.join("\n");
      } else if (m.type === "scale") {
        const n = Number(s);
        const max = m.scaleMax === 10 ? 10 : 5;
        if (!Number.isInteger(n) || n < 1 || n > max) errors.push(`${m.label}: harus angka 1–${max}.`);
      } else if (m.type === "date" && !isValidYmd(s)) {
        errors.push(`${m.label}: tanggal tidak valid ("${String(cell).trim()}"). Gunakan format DD-MM-YYYY, contoh 17-05-2008.`);
      }
      values[m.id] = s;
    });

    // Lewati baris yang benar-benar kosong
    if (!Object.values(values).some(Boolean) && !errors.length) return;

    const niaErr = validateNia(values.nia ?? "", isNiaRequired(fields));
    if (niaErr) errors.push(niaErr);
    const errs = validateValues(cols, values);
    for (const [k, e] of Object.entries(errs)) if (k !== "nia" || !niaErr) errors.push(e);

    if (values.nia) {
      const prev = seen.get(values.nia);
      if (prev) errors.push(`NIA ganda dengan baris ${prev}.`);
      else seen.set(values.nia, baris);
    }
    rows.push({ baris, values, status, errors });
  });

  return { rows, unknownHeaders, missingRequired };
}
