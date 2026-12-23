"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { isAdmin } from "@/lib/data";
import { auth, isFirebaseConfigured } from "@/lib/firebase";

type AuthState = {
  loading: boolean;
  user: User | null;
  admin: boolean;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState>({
  loading: true,
  user: null,
  admin: false,
  logout: async () => {},
});

export const useAuth = () => useContext(Ctx);

export async function syncAdminServerSession(user: User): Promise<boolean> {
  try {
    const idToken = await user.getIdToken();
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearAdminServerSession(): Promise<void> {
  try {
    await fetch("/api/admin/session", { method: "DELETE" });
  } catch {
    // Abaikan kegagalan jaringan saat membersihkan cookie
  }
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "logout">>({
    loading: isFirebaseConfigured,
    user: null,
    admin: false,
  });

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(auth(), async (user) => {
      if (!user) {
        setState({ loading: false, user: null, admin: false });
        return;
      }
      setState((s) => ({ ...s, loading: true }));
      let admin = false;
      try {
        admin = await isAdmin(user.uid);
      } catch {
        admin = false;
      }
      setState({ loading: false, user, admin });
    });
  }, []);

  const logout = async () => {
    await clearAdminServerSession();
    if (isFirebaseConfigured) await signOut(auth());
  };

  return <Ctx.Provider value={{ ...state, logout }}>{children}</Ctx.Provider>;
}
