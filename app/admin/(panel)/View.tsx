"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import {
  IconArrowRight,
  IconCard,
  IconFile,
  IconForm,
  IconImage,
  IconNews,
  IconPlus,
  IconQuote,
  IconSettings,
  IconStructure,
  IconUpload,
  Spinner,
} from "@/components/icons";
import { adminListBerita, listKegiatan } from "@/lib/content";
import { firebaseErrorMessage, formatDateTime, getFormFields, listSantri } from "@/lib/data";
import { downloadTemplate } from "@/lib/excel-anggota";
import { adminListTestimoni } from "@/lib/testimoni";
import type { Santri } from "@/lib/types";

export default function DashboardPage() {
  const [items, setItems] = useState<Santri[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [konten, setKonten] = useState<{ berita: number; draf: number; album: number } | null>(null);
  const [kesanMenunggu, setKesanMenunggu] = useState(0);
  const [templateBusy, setTemplateBusy] = useState(false);

  const unduhTemplate = async () => {
    setTemplateBusy(true);
    try {
      await downloadTemplate(await getFormFields());
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setTemplateBusy(false);
    }
  };

  useEffect(() => {
    listSantri()
      .then(setItems)
      .catch((e) => setError(firebaseErrorMessage(e)));
    Promise.all([adminListBerita(), listKegiatan()])
      .then(([b, k]) =>
        setKonten({
          berita: b.filter((x) => x.published).length,
          draf: b.filter((x) => !x.published).length,
          album: k.length,
        }),
      )
      .catch(() => setKonten({ berita: 0, draf: 0, album: 0 }));
    adminListTestimoni()
      .then((t) => setKesanMenunggu(t.filter((x) => x.status === "menunggu").length))
      .catch(() => {});
  }, []);

  const count = (status?: string) => (items ?? []).filter((s) => !status || s.status === status).length;
  const total = count();
  const verified = count("Terverifikasi");
  const pending = count("Menunggu Verifikasi");
  const inactive = count("Nonaktif");
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const num = (n: number | null) => (n === null ? "–" : n.toLocaleString("id-ID"));

  const now = new Date();
  const jam = now.getHours();
  const sapaan = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
  const tanggal = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const stats = [
    { label: "Total anggota", value: items ? total : null, foot: "Seluruh data terdaftar" },
    {
      label: "Menunggu verifikasi",
      value: items ? pending : null,
      foot: pending ? "Perlu diperiksa" : "Tidak ada antrean",
      alert: pending > 0,
      href: "/admin/santri",
    },
    { label: "Terverifikasi", value: items ? verified : null, foot: items ? `${pct(verified)}% dari total` : "" },
    {
      label: "Berita & album",
      value: konten ? konten.berita + konten.album : null,
      foot: konten ? `${konten.berita} berita · ${konten.album} album · ${konten.draf} draf` : "",
    },
  ];

  const modules = [
    { href: "/admin/berita", icon: IconNews, title: "Berita & pengumuman", meta: konten ? `${konten.berita} terbit` : "" },
    { href: "/admin/dokumentasi", icon: IconImage, title: "Dokumentasi", meta: konten ? `${konten.album} album` : "" },
    { href: "/admin/blanko", icon: IconCard, title: "Blanko kartu anggota", meta: "" },
    { href: "/admin/pengurus", icon: IconStructure, title: "Struktural pengurus", meta: "" },
    { href: "/admin/testimoni", icon: IconQuote, title: "Kata Mereka", meta: kesanMenunggu ? `${kesanMenunggu} menunggu` : "" },
    { href: "/admin/formulir", icon: IconForm, title: "Formulir", meta: "" },
    { href: "/admin/pengaturan", icon: IconSettings, title: "Pengaturan & SEO", meta: "" },
  ];

  return (
    <div className="space-y-8">
      {/* Sapaan */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-ink/50 first-letter:uppercase">{tanggal}</p>
          <h1 className="mt-1 text-[26px] leading-tight font-semibold tracking-tight text-ink">{sapaan}</h1>
          <p className="mt-1 text-[15px] text-ink/60">Ringkasan PR. Pagar Nusa PP. Darul Ma&apos;arif hari ini.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/santri?import=1" className="btn-outline min-h-9 px-3 py-1.5 text-[13px]">
            <IconUpload width={15} height={15} /> Import Excel
          </Link>
          <Link href="/admin/berita" className="btn min-h-9 bg-ink px-3 py-1.5 text-[13px] text-white hover:bg-ink-2">
            <IconPlus width={15} height={15} /> Tulis berita
          </Link>
        </div>
      </div>

      {kesanMenunggu > 0 && (
        <Link
          href="/admin/testimoni"
          className="group flex items-center gap-3 rounded-lg border border-gold-500/30 bg-gold-300/20 px-4 py-2.5 text-[14px] text-ink/80 transition hover:bg-gold-300/30"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" />
          <span>
            <b className="font-semibold text-ink">{kesanMenunggu} kiriman Kata Mereka</b> menunggu persetujuan
          </span>
          <span className="ml-auto flex items-center gap-1 text-[13px] font-medium text-ink/60 group-hover:text-ink">
            Tinjau <IconArrowRight width={14} height={14} />
          </span>
        </Link>
      )}

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      {/* Statistik */}
      <section aria-label="Statistik" className="overflow-hidden rounded-xl border border-ink/[0.08] bg-white">
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => {
            const body = (
              <>
                <dt className="flex items-center gap-2 text-[13px] text-ink/55">
                  {s.label}
                  {s.alert && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                </dt>
                <dd className="mt-2 text-[32px] leading-none font-semibold tracking-tight text-ink tabular-nums">
                  {num(s.value)}
                </dd>
                <dd className="mt-2 truncate text-[12.5px] text-ink/45">{s.foot || "\u00a0"}</dd>
              </>
            );
            const cls = `block p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${
              i === 2 ? "lg:border-l" : ""
            } border-ink/[0.07]`;
            return s.href ? (
              <Link key={s.label} href={s.href} className={`${cls} transition hover:bg-ink/[0.015]`}>
                {body}
              </Link>
            ) : (
              <div key={s.label} className={cls}>
                {body}
              </div>
            );
          })}
        </dl>

        {/* Komposisi status keanggotaan */}
        <div className="border-t border-ink/[0.07] px-5 py-4">
          <div className="flex h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
            {total > 0 && (
              <>
                <span className="bg-brand-600 transition-[width] duration-700" style={{ width: `${pct(verified)}%` }} />
                <span className="bg-amber-400 transition-[width] duration-700" style={{ width: `${pct(pending)}%` }} />
                <span className="bg-ink/25 transition-[width] duration-700" style={{ width: `${pct(inactive)}%` }} />
              </>
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink/55">
            {[
              ["bg-brand-600", "Terverifikasi", verified],
              ["bg-amber-400", "Menunggu", pending],
              ["bg-ink/25", "Nonaktif", inactive],
            ].map(([dot, label, n]) => (
              <li key={label as string} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-[3px] ${dot}`} />
                {label} <span className="font-medium text-ink/80 tabular-nums">{items ? n : "–"}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Pendaftar terbaru */}
        <section className="overflow-hidden rounded-xl border border-ink/[0.08] bg-white">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Pendaftar terbaru</h2>
              <p className="text-[13px] text-ink/50">{items ? `${items.length} anggota tersimpan` : "Memuat…"}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={unduhTemplate}
                disabled={templateBusy}
                className="btn-ghost min-h-8 px-2.5 py-1 text-[13px]"
              >
                {templateBusy ? <Spinner className="h-4 w-4" /> : <IconFile width={15} height={15} />}
                <span className="hidden sm:inline">Template Excel</span>
              </button>
              <Link href="/admin/santri" className="btn-ghost min-h-8 px-2.5 py-1 text-[13px] text-brand-700">
                Lihat semua <IconArrowRight width={14} height={14} />
              </Link>
            </div>
          </div>

          {!items && !error ? (
            <div className="flex items-center justify-center gap-2 border-t border-ink/[0.07] p-10 text-sm text-ink/55">
              <Spinner /> Memuat data…
            </div>
          ) : items && items.length === 0 ? (
            <div className="border-t border-ink/[0.07] px-5 py-12 text-center">
              <p className="text-[14px] font-medium text-ink/70">Belum ada data anggota</p>
              <p className="mt-1 text-[13px] text-ink/45">Pendaftar dari formulir pendataan akan muncul di sini.</p>
            </div>
          ) : (
            <table className="w-full text-left text-[14px]">
              <thead className="border-y border-ink/[0.07] bg-ink/[0.015] text-[12px] text-ink/45">
                <tr>
                  <th className="px-5 py-2 font-medium">Nama</th>
                  <th className="hidden px-3 py-2 font-medium md:table-cell">NIA</th>
                  <th className="hidden px-3 py-2 font-medium lg:table-cell">Terdaftar</th>
                  <th className="px-5 py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/[0.06]">
                {(items ?? []).slice(0, 6).map((s) => (
                  <tr key={s.id} className="transition hover:bg-ink/[0.015]">
                    <td className="max-w-0 px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[12px] font-semibold text-brand-800 ring-1 ring-brand-700/10">
                          {s.nama.charAt(0).toUpperCase() || "?"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{s.nama}</p>
                          <p className="truncate text-[12px] text-ink/45 md:hidden">{s.nia || "Tanpa NIA"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 font-mono text-[13px] text-ink/70 tabular-nums md:table-cell">
                      {s.nia || <span className="text-ink/35">—</span>}
                    </td>
                    <td className="hidden px-3 py-3 text-[13px] whitespace-nowrap text-ink/50 lg:table-cell">
                      {formatDateTime(s.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Modul */}
        <section className="h-fit overflow-hidden rounded-xl border border-ink/[0.08] bg-white">
          <h2 className="px-5 pt-4 pb-2 text-[15px] font-semibold text-ink">Modul</h2>
          <ul className="px-2 pb-2">
            {modules.map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  className="group flex items-center gap-3 rounded-md px-3 py-2.5 text-[14px] text-ink/75 transition hover:bg-ink/[0.03] hover:text-ink"
                >
                  <m.icon width={17} height={17} className="shrink-0 text-ink/40 group-hover:text-brand-700" />
                  <span className="min-w-0 flex-1 truncate">{m.title}</span>
                  {m.meta && <span className="shrink-0 text-[12px] text-ink/40 tabular-nums">{m.meta}</span>}
                  <IconArrowRight
                    width={14}
                    height={14}
                    className="shrink-0 text-ink/25 transition group-hover:translate-x-0.5 group-hover:text-ink/60"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
