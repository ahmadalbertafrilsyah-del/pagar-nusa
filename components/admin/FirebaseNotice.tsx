export default function FirebaseNotice() {
  return (
    <div className="card mx-auto max-w-lg p-6 text-sm leading-relaxed text-ink/80">
      <h2 className="text-lg font-bold text-ink">Firebase belum dikonfigurasi</h2>
      <p className="mt-2">
        Salin file <code className="rounded bg-paper-2 px-1">.env.local.example</code> menjadi{" "}
        <code className="rounded bg-paper-2 px-1">.env.local</code>, isi dengan konfigurasi Web App dari Firebase
        Console, lalu jalankan ulang server. Panduan lengkap ada di README.md.
      </p>
    </div>
  );
}
