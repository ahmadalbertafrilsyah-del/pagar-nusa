import type { StatusSantri } from "@/lib/types";

const STYLES: Record<string, string> = {
  "Menunggu Verifikasi": "bg-amber-100 text-amber-800 ring-amber-200",
  Terverifikasi: "bg-brand-100 text-brand-800 ring-brand-200",
  Nonaktif: "bg-slate-200 text-slate-700 ring-slate-300",
};

export default function StatusBadge({ status }: { status: StatusSantri | string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ${
        STYLES[status] ?? STYLES.Nonaktif
      }`}
    >
      {status}
    </span>
  );
}
