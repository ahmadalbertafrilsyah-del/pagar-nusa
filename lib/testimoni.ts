import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { db } from "./firebase";
import type { StatusTestimoni, Testimoni } from "./types";

export const PERAN_SARAN = ["Anggota", "Pelatih", "Pengurus", "Alumni", "Wali Santri", "Pendekar"];
export const BATAS_KATA = 400;

function map(id: string, d: DocumentData): Testimoni {
  return {
    id,
    nama: d.nama ?? "",
    peran: d.peran ?? "",
    kata: d.kata ?? "",
    foto: d.foto ?? "",
    status: d.status === "tampil" ? "tampil" : "menunggu",
    createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : null,
  };
}

/** Testimoni yang sudah disetujui admin (publik). */
export async function listTestimoniTampil(): Promise<Testimoni[]> {
  const snap = await getDocs(query(collection(db(), "testimoni"), where("status", "==", "tampil")));
  return snap.docs
    .map((d) => map(d.id, d.data()))
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

/** Kiriman pengunjung — masuk antrean "menunggu" sampai disetujui admin. */
export async function kirimTestimoni(input: Pick<Testimoni, "nama" | "peran" | "kata" | "foto">) {
  await addDoc(collection(db(), "testimoni"), {
    nama: input.nama.trim(),
    peran: input.peran.trim(),
    kata: input.kata.trim(),
    foto: input.foto,
    status: "menunggu",
    createdAt: serverTimestamp(),
  });
}

/* ---------------------------------------------------------- Admin only --- */

export async function adminListTestimoni(): Promise<Testimoni[]> {
  const snap = await getDocs(query(collection(db(), "testimoni"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => map(d.id, d.data()));
}

export async function adminSaveTestimoni(
  id: string | null,
  input: Pick<Testimoni, "nama" | "peran" | "kata" | "foto" | "status">,
) {
  const data = { ...input, nama: input.nama.trim(), peran: input.peran.trim(), kata: input.kata.trim() };
  if (id) await updateDoc(doc(db(), "testimoni", id), data);
  else await addDoc(collection(db(), "testimoni"), { ...data, createdAt: serverTimestamp() });
}

export async function adminSetStatusTestimoni(id: string, status: StatusTestimoni) {
  await updateDoc(doc(db(), "testimoni", id), { status });
}

export async function adminDeleteTestimoni(id: string, fotoUrl?: string) {
  await deleteDoc(doc(db(), "testimoni", id));
  if (fotoUrl) void deleteFromCloudinary(fotoUrl);
}
