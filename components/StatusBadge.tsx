import type { StatusSantri } from "@/lib/types";

const STYLES: Record<string, { badge: string; dot: string }> = {
  "Menunggu Verifikasi": { badge: "bg-amber-50 text-amber-800 ring-amber-600/15", dot: "bg-amber-500" },
  Terverifikasi: { badge: "bg-brand-50 text-brand-800 ring-brand-700/15", dot: "bg-brand-600" },
  Nonaktif: { badge: "bg-ink/[0.04] text-ink/60 ring-ink/10", dot: "bg-ink/35" },
};

export default function StatusBadge({ status }: { status: StatusSantri | string }) {
  const s = STYLES[status] ?? STYLES.Nonaktif;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${s.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}
