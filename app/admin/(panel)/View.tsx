"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import {
  IconArrowRight,
  IconCheck,
  IconFile,
  IconForm,
  IconImage,
  IconNews,
  IconPlus,
  IconQuote,
  IconSettings,
  IconShield,
  IconStructure,
  IconUpload,
  IconUsers,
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

  const stats = [
    {
      label: "Total Anggota",
      value: count(),
      sub: "Seluruh data terdaftar",
      icon: IconUsers,
      cardCls: "bg-gradient-to-br from-brand-800 to-brand-950 text-white shadow-md shadow-brand-950/10",
      iconCls: "bg-white/15 text-gold-300",
      subCls: "text-white/70",
    },
    {
      label: "Menunggu Verifikasi",
      value: count("Menunggu Verifikasi"),
      sub: "Perlu diperiksa pengurus",
      icon: IconShield,
      cardCls: "border border-amber-200/80 bg-white text-ink shadow-2xs",
      iconCls: "bg-amber-100 text-amber-800",
      subCls: "text-ink/50",
    },
    {
      label: "Terverifikasi",
      value: count("Terverifikasi"),
      sub: "Anggota aktif resmi",
      icon: IconCheck,
      cardCls: "border border-brand-200/80 bg-white text-ink shadow-2xs",
      iconCls: "bg-brand-100 text-brand-800",
      subCls: "text-ink/50",
    },
    {
      label: "Berita & Album",
      value: konten ? konten.berita + konten.album : null,
      sub: konten ? `${konten.berita} berita · ${konten.album} album` : "Memuat konten…",
      icon: IconNews,
      cardCls: "border border-ink/10 bg-white text-ink shadow-2xs",
      iconCls: "bg-paper-2 text-ink/75",
      subCls: "text-ink/50",
    },
  ];

  const quickMenus = [
    {
      href: "/admin/berita",
      icon: IconNews,
      title: "Berita & Pengumuman",
      text: konten ? `${konten.berita} terbit · ${konten.draf} draf` : "Tulis & terbitkan berita.",
    },
    {
      href: "/admin/dokumentasi",
      icon: IconImage,
      title: "Dokumentasi",
      text: konten ? `${konten.album} album kegiatan` : "Unggah foto kegiatan.",
    },
    {
      href: "/admin/santri",
      icon: IconUsers,
      title: "Database Anggota",
      text: items ? `${items.length} anggota terdaftar` : "Verifikasi, impor Excel & ekspor CSV.",
    },
    {
      href: "/admin/pengurus",
      icon: IconStructure,
      title: "Struktural Pengurus",
      text: "Susun bagian & daftar pengurus.",
    },
    {
      href: "/admin/testimoni",
      icon: IconQuote,
      title: "Kata Mereka",
      text: kesanMenunggu ? `${kesanMenunggu} menunggu persetujuan` : "Kesan & pesan anggota.",
    },
    {
      href: "/admin/formulir",
      icon: IconForm,
      title: "Atur Formulir",
      text: "Susun kolom & unggahan berkas.",
    },
    {
      href: "/admin/pengaturan",
      icon: IconSettings,
      title: "Pengaturan & SEO",
      text: "Beranda, profil, peta & Google SEO.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Sambutan & Pintasan Cepat */}
      <div className="relative overflow-hidden rounded-2xl border border-brand-900/20 bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 p-5 text-white shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-12 h-56 w-56 rounded-full bg-gold-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-gold-300 uppercase">Dashboard Pengurus</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">PR. Pagar Nusa PP. Darul Ma&apos;arif</h1>
            <p className="mt-1 text-sm text-white/75">
              Kelola berita, dokumentasi, verifikasi anggota, struktural pengurus, dan pengaturan situs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/berita" className="btn-gold min-h-10 px-3.5 py-2 text-xs font-bold sm:text-sm">
              <IconPlus width={16} height={16} /> Tulis Berita
            </Link>
            <Link
              href="/admin/dokumentasi"
              className="btn min-h-10 border border-white/25 bg-white/10 px-3.5 py-2 text-xs text-white hover:bg-white/20 sm:text-sm"
            >
              <IconImage width={16} height={16} /> Dokumentasi
            </Link>
          </div>
        </div>
      </div>

      {/* Notifikasi Kesan Menunggu */}
      {kesanMenunggu > 0 && (
        <Link
          href="/admin/testimoni"
          className="flex items-center gap-3 rounded-xl border border-gold-500/50 bg-gold-300/25 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-gold-300/40"
        >
          <IconQuote width={18} height={18} className="shrink-0 text-gold-600" />
          <span>{kesanMenunggu} kiriman &ldquo;Kata Mereka&rdquo; menunggu persetujuan Anda</span>
          <IconArrowRight width={16} height={16} className="ml-auto shrink-0" />
        </Link>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-2xl p-4 sm:p-5 ${s.cardCls}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide uppercase opacity-80">{s.label}</p>
                <p className="mt-2 text-3xl leading-none font-extrabold sm:text-4xl">
                  {items && s.value !== null ? s.value : "–"}
                </p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.iconCls}`}>
                <s.icon width={20} height={20} />
              </span>
            </div>
            <p className={`mt-3 text-xs font-medium ${s.subCls}`}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Pendaftar Terbaru + Pintasan Menu */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Pendaftar Terbaru */}
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xs xl:col-span-7">
          <div className="border-b border-ink/10 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-ink">Database Pendataan Anggota</h2>
                <p className="text-xs text-ink/50">
                  {items ? `${items.length} anggota tersimpan` : "Memuat…"} &middot; data terbaru dari formulir pendataan
                </p>
              </div>
              <Link href="/admin/santri" className="shrink-0 text-xs font-bold text-brand-700 hover:underline sm:text-sm">
                Lihat semua &rsaquo;
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/admin/santri" className="btn-primary min-h-9 px-3 py-1.5 text-xs sm:text-sm">
                <IconUsers width={16} height={16} /> Buka Database
              </Link>
              <Link href="/admin/santri?import=1" className="btn-outline min-h-9 px-3 py-1.5 text-xs sm:text-sm">
                <IconUpload width={16} height={16} /> Import Excel
              </Link>
              <button
                type="button"
                onClick={unduhTemplate}
                disabled={templateBusy}
                className="btn-outline min-h-9 px-3 py-1.5 text-xs sm:text-sm"
              >
                {templateBusy ? <Spinner className="h-4 w-4" /> : <IconFile width={16} height={16} />} Template Excel
              </button>
            </div>
          </div>
          {!items && !error ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-ink/55">
              <Spinner /> Memuat data…
            </div>
          ) : items && items.length === 0 ? (
            <div className="p-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-paper text-ink/40">
                <IconUsers width={22} height={22} />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink/70">Belum ada data anggota</p>
              <p className="mt-0.5 text-xs text-ink/50">Data pendaftar baru dari halaman Pendataan akan muncul di sini.</p>
            </div>
          ) : (
            <ul className="divide-y divide-ink/10">
              {(items ?? []).slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-paper/50">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-800">
                      {s.nama.charAt(0).toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{s.nama}</p>
                      <p className="truncate text-xs text-ink/55">
                        {s.nia ? (
                          <>
                            NIA <span className="font-semibold text-brand-700">{s.nia}</span>
                          </>
                        ) : (
                          "Tanpa NIA"
                        )}{" "}
                        &middot; {formatDateTime(s.createdAt)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Menu Cepat */}
        <div className="xl:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xs">
            <div className="border-b border-ink/10 px-5 py-4">
              <h2 className="text-lg font-extrabold text-ink">Kelola Konten &amp; Situs</h2>
              <p className="text-xs text-ink/50">Akses cepat ke seluruh modul pengaturan</p>
            </div>
            <div className="divide-y divide-ink/8">
              {quickMenus.map((q) => (
                <Link
                  key={q.href}
                  href={q.href}
                  className="group flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-brand-50/50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white">
                    <q.icon width={19} height={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink group-hover:text-brand-800">
                      {q.title}
                    </span>
                    <span className="block truncate text-xs text-ink/55">{q.text}</span>
                  </span>
                  <IconArrowRight width={16} height={16} className="shrink-0 text-ink/35 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
