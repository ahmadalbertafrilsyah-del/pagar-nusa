"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import PesilatGame from "./PesilatGame";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /network|fetch|load failed|chunk|connection|timeout|offline/i.test(`${error.name} ${error.message}`);
}

/**
 * Tampilan saat terjadi gangguan: membedakan koneksi terputus vs kesalahan sistem,
 * menyediakan tombol coba lagi, dan permainan Pesilat Runner sambil menunggu.
 */
export default function ErrorScreen({ error, retry }: { error: unknown; retry?: () => void }) {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const offline = !online || isNetworkError(error);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Saat koneksi kembali, otomatis coba muat ulang
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const onOnline = () => {
      setReconnecting(true);
      t = setTimeout(() => {
        setReconnecting(false);
        if (retry) retry();
        else window.location.reload();
      }, 1200);
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      clearTimeout(t);
    };
  }, [retry]);

  const digest = error instanceof Error && "digest" in error ? String((error as { digest?: unknown }).digest ?? "") : "";

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-bold text-brand-700">
        <span className={`h-2 w-2 rounded-full ${offline ? "bg-red-600" : "bg-gold-500"}`} />
        {offline ? "Tidak ada koneksi internet" : "Terjadi kesalahan sistem"}
      </span>
      <h1 className="mt-3 font-serif text-2xl leading-tight font-bold text-ink sm:text-3xl">
        {offline ? "Sambungan terputus, latihan jalan terus!" : "Ada gangguan, tetap semangat berlatih!"}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/70">
        {offline
          ? "Halaman tidak dapat dimuat karena perangkat Anda sedang offline. Sambil menunggu, bantu pesilat melompati rintangan."
          : "Halaman ini gagal dimuat karena gangguan pada sistem. Silakan coba lagi sebentar lagi. Sambil menunggu, bantu pesilat melompati rintangan."}
      </p>

      <PesilatGame className="mt-6 mb-5" />

      {offline && (
        <ul className="mb-5 list-disc space-y-1 pl-5 text-sm text-ink/70">
          <li>Periksa kabel jaringan, Wi-Fi, atau data seluler Anda.</li>
          <li>Matikan mode pesawat bila sedang aktif.</li>
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={() => (retry ? retry() : window.location.reload())}>
          Coba lagi
        </button>
        <Link href="/" className="btn-outline">
          Ke beranda
        </Link>
        {reconnecting && <span className="text-sm font-semibold text-brand-700">Koneksi kembali, memuat ulang…</span>}
      </div>
      {digest && <p className="mt-5 font-mono text-xs text-ink/40">Kode: {digest}</p>}
    </section>
  );
}
