import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { DEFAULT_SETTINGS } from "./defaults";
import { db } from "./firebase";

export type PurgeOptions = {
  berita: boolean;
  dokumentasi: boolean;
  santri: boolean;
  testimoni: boolean;
  resetStatistikJadwal: boolean;
};

async function batchDeleteRefs(refs: DocumentReference[]): Promise<number> {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db());
    for (const ref of refs.slice(i, i + 400)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
  return refs.length;
}

/**
 * Menghapus data uji/dummy pada koleksi Firestore yang dipilih oleh admin
 * sebelum website resmi diaktifkan, sekaligus membersihkan aset Cloudinary terkait.
 */
export async function adminPurgeTestData(opts: PurgeOptions): Promise<number> {
  let deleted = 0;
  const cloudinaryUrls: string[] = [];

  if (opts.berita) {
    const snap = await getDocs(collection(db(), "berita"));
    for (const d of snap.docs) {
      const v = d.data();
      if (typeof v.cover === "string") cloudinaryUrls.push(v.cover);
      if (Array.isArray(v.lampiran)) {
        for (const item of v.lampiran) {
          if (item && typeof item.url === "string") cloudinaryUrls.push(item.url);
        }
      }
    }
    deleted += await batchDeleteRefs(snap.docs.map((d) => d.ref));
  }

  if (opts.dokumentasi) {
    const kegiatanSnap = await getDocs(collection(db(), "kegiatan"));
    const refs: DocumentReference[] = [];
    for (const k of kegiatanSnap.docs) {
      const fotoSnap = await getDocs(collection(db(), "kegiatan", k.id, "foto"));
      for (const f of fotoSnap.docs) {
        const src = f.data().src;
        if (typeof src === "string") cloudinaryUrls.push(src);
        refs.push(f.ref);
      }
      refs.push(k.ref);
    }
    deleted += await batchDeleteRefs(refs);
  }

  if (opts.santri) {
    const [santriSnap, publikSnap] = await Promise.all([
      getDocs(collection(db(), "santri")),
      getDocs(collection(db(), "publik")),
    ]);
    for (const s of santriSnap.docs) {
      const dataMap = (s.data().data ?? {}) as Record<string, unknown>;
      for (const val of Object.values(dataMap)) {
        if (typeof val === "string" && val.startsWith("https://res.cloudinary.com/")) {
          cloudinaryUrls.push(val);
        }
      }
    }
    deleted += await batchDeleteRefs([
      ...santriSnap.docs.map((d) => d.ref),
      ...publikSnap.docs.map((d) => d.ref),
    ]);
  }

  if (opts.testimoni) {
    const snap = await getDocs(collection(db(), "testimoni"));
    for (const d of snap.docs) {
      const foto = d.data().foto;
      if (typeof foto === "string") cloudinaryUrls.push(foto);
    }
    deleted += await batchDeleteRefs(snap.docs.map((d) => d.ref));
  }

  if (opts.resetStatistikJadwal) {
    const siteRef = doc(db(), "config", "site");
    const siteSnap = await getDoc(siteRef);
    const merged = {
      ...DEFAULT_SETTINGS,
      ...(siteSnap.exists() ? siteSnap.data() : {}),
      statistik: [],
      jadwalLatihan: "",
    };
    await setDoc(siteRef, merged);
  }

  if (cloudinaryUrls.length) {
    for (let i = 0; i < cloudinaryUrls.length; i += 40) {
      void deleteFromCloudinary(cloudinaryUrls.slice(i, i + 40));
    }
  }

  return deleted;
}
