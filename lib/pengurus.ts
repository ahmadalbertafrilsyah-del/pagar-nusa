import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { BagianPengurus, StrukturPengurus } from "./types";

export const DEFAULT_STRUKTUR: StrukturPengurus = {
  periode: "",
  bagian: [],
};

/** Template kerangka bagian kosong (tanpa nama dummy) untuk memudahkan admin memulai. */
export const TEMPLATE_BAGIAN_KOSONG: Omit<BagianPengurus, "id">[] = [
  {
    namaBagian: "Pelindung & Pembina",
    deskripsi: "Pengasuh pondok pesantren dan pembina rayon",
    gaya: "utama",
    anggota: [],
  },
  {
    namaBagian: "Pengurus Harian",
    deskripsi: "Ketua, sekretaris, dan bendahara rayon",
    gaya: "utama",
    anggota: [],
  },
  {
    namaBagian: "Dewan Pelatih",
    deskripsi: "Koordinator dan jajaran pelatih pencak silat",
    gaya: "grid",
    anggota: [],
  },
  {
    namaBagian: "Bidang & Departemen",
    deskripsi: "Kaderisasi, kepelatihan, humas & media, perlengkapan",
    gaya: "grid",
    anggota: [],
  },
];

function sanitizeStruktur(raw: unknown): StrukturPengurus {
  if (!raw || typeof raw !== "object") return DEFAULT_STRUKTUR;
  const d = raw as Record<string, unknown>;
  const periode = typeof d.periode === "string" ? d.periode : "";
  const bagianRaw = Array.isArray(d.bagian) ? d.bagian : [];

  const bagian: BagianPengurus[] = bagianRaw
    .filter((b): b is Record<string, unknown> => !!b && typeof b === "object")
    .map((b, idx) => ({
      id: typeof b.id === "string" && b.id ? b.id : `bagian_${idx}`,
      namaBagian: typeof b.namaBagian === "string" ? b.namaBagian : "",
      deskripsi: typeof b.deskripsi === "string" ? b.deskripsi : "",
      gaya: b.gaya === "utama" ? "utama" : "grid",
      anggota: (Array.isArray(b.anggota) ? b.anggota : [])
        .filter((a): a is Record<string, unknown> => !!a && typeof a === "object")
        .map((a, j) => ({
          id: typeof a.id === "string" && a.id ? a.id : `agt_${idx}_${j}`,
          nama: typeof a.nama === "string" ? a.nama : "",
          jabatan: typeof a.jabatan === "string" ? a.jabatan : "",
          foto: typeof a.foto === "string" ? a.foto : "",
        })),
    }));

  return { periode, bagian };
}

export async function getStrukturPengurus(): Promise<StrukturPengurus> {
  const snap = await getDoc(doc(db(), "config", "pengurus"));
  return snap.exists() ? sanitizeStruktur(snap.data()) : DEFAULT_STRUKTUR;
}

export async function saveStrukturPengurus(struktur: StrukturPengurus): Promise<void> {
  await setDoc(doc(db(), "config", "pengurus"), {
    periode: struktur.periode.trim(),
    bagian: struktur.bagian.map((b) => ({
      id: b.id,
      namaBagian: b.namaBagian.trim(),
      deskripsi: (b.deskripsi ?? "").trim(),
      gaya: b.gaya,
      anggota: b.anggota.map((a) => ({
        id: a.id,
        nama: a.nama.trim(),
        jabatan: a.jabatan.trim(),
        foto: a.foto,
      })),
    })),
  });
}
