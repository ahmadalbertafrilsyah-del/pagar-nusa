"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import Logos from "@/components/Logos";
import { Spinner } from "@/components/icons";
import {
  clearAdminServerSession,
  syncAdminServerSession,
  useAuth,
} from "@/components/admin/AuthProvider";
import FirebaseNotice from "@/components/admin/FirebaseNotice";
import { firebaseErrorMessage } from "@/lib/data";
import { auth, isFirebaseConfigured } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const { user, admin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Bila sesi Firebase di browser masih aktif sebagai admin tetapi cookie server kedaluwarsa, sinkronkan otomatis
  useEffect(() => {
    if (loading || !user) return;
    let active = true;
    (async () => {
      if (admin) {
        const ok = await syncAdminServerSession(user);
        if (active && ok) router.replace("/admin");
      } else {
        await clearAdminServerSession();
      }
    })();
    return () => {
      active = false;
    };
  }, [loading, user, admin, router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth(), email.trim(), password);
      const ok = await syncAdminServerSession(cred.user);
      if (!ok) {
        await signOut(auth());
        setError("Akses ditolak. Akun ini tidak memiliki hak akses pengurus.");
        setBusy(false);
        return;
      }
      router.replace("/admin");
    } catch (err) {
      setError(firebaseErrorMessage(err));
      setBusy(false);
    }
  };

  const onReset = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("Isi email terlebih dahulu untuk mengatur ulang kata sandi.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth(), email.trim());
      setInfo("Tautan atur ulang kata sandi telah dikirim ke email Anda (jika terdaftar).");
    } catch (err) {
      setError(firebaseErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-brand-800 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="relative z-10 mb-6 text-center text-white">
          <Logos size={52} badge preload className="mx-auto w-fit gap-2" />
          <h1 className="mt-5 text-2xl font-bold">Area Khusus Pengurus</h1>
          <p className="mt-1 text-sm text-white/75">PR. Pagar Nusa PP. Darul Ma&apos;arif</p>
        </div>
        {!isFirebaseConfigured ? (
          <FirebaseNotice />
        ) : (
          <form onSubmit={onSubmit} className="card relative z-10 space-y-4 p-6 shadow-xl">
            <div>
              <label htmlFor="email" className="label">
                Email Pengurus
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="label">
                Kata Sandi
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{error}</p>}
            {info && <p className="rounded-md bg-brand-50 px-3 py-2.5 text-sm font-medium text-brand-800">{info}</p>}
            <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
              {busy ? <Spinner /> : null} Masuk Dashboard
            </button>
            <button type="button" onClick={onReset} className="w-full text-center text-sm font-medium text-brand-700 hover:underline">
              Lupa kata sandi?
            </button>
          </form>
        )}
        <p className="relative z-10 mt-6 text-center">
          <Link href="/" className="text-sm font-medium text-white/80 hover:text-white">
            &larr; Kembali ke halaman publik
          </Link>
        </p>
      </div>
    </div>
  );
}
