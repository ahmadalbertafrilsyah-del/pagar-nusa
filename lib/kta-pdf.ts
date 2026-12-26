/** Ukuran KTA standar ID-1 (mm). */
const KTA_W = 85.6;
const KTA_H = 53.98;

/** Lebar hasil render (px): 4000 px / 85,6 mm ≈ 1190 dpi, kualitas cetak. */
const TARGET_PX = 4000;

/**
 * Selama ekspor, ganti gambar kartu (blanko, pas foto, TTD, stempel) dengan versi
 * kualitas penuhnya (atribut `data-hd`). Mengembalikan fungsi untuk memulihkan.
 */
async function pakaiGambarHd(node: HTMLElement): Promise<() => void> {
  const imgs = Array.from(node.querySelectorAll<HTMLImageElement>("img[data-hd]")).filter(
    (img) => img.dataset.hd && img.dataset.hd !== img.src,
  );
  const asli = imgs.map((img) => img.src);
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          // Gagal memuat versi HD: kembali ke gambar biasa agar ekspor tetap jalan
          img.addEventListener(
            "error",
            () => {
              img.src = asli[imgs.indexOf(img)];
              resolve();
            },
            { once: true },
          );
          img.src = img.dataset.hd!;
        }),
    ),
  );
  await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
  return () => imgs.forEach((img, i) => (img.src = asli[i]));
}

/** Ekspor elemen kartu ke PDF seukuran KTA (85,6 x 54 mm), resolusi ±1200 dpi untuk dicetak. */
export async function downloadKartuPdf(node: HTMLElement, filename: string): Promise<void> {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);

  const pixelRatio = Math.max(2, TARGET_PX / Math.max(1, node.offsetWidth));
  const opts = { pixelRatio, quality: 1, backgroundColor: "#ffffff", cacheBust: false, timeout: 90000 };

  const pulihkan = await pakaiGambarHd(node);
  let img: string;
  try {
    // Safari kadang belum menyertakan gambar pada render pertama; render dua kali agar lengkap
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    if (isSafari) await toJpeg(node, opts).catch(() => undefined);
    img = await toJpeg(node, opts);
  } finally {
    pulihkan();
  }

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [KTA_W, KTA_H], compress: true });
  pdf.addImage(img, "JPEG", 0, 0, KTA_W, KTA_H, undefined, "NONE");
  pdf.setProperties({ title: filename.replace(/\.pdf$/i, "") });
  pdf.save(filename);
}
