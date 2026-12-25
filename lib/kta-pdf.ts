/** Ukuran KTA standar ID-1 (mm). */
const KTA_W = 85.6;
const KTA_H = 53.98;

/** Ekspor elemen kartu ke PDF seukuran KTA (85,6 x 54 mm), resolusi ±600 dpi. */
export async function downloadKartuPdf(node: HTMLElement, filename: string): Promise<void> {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);

  const pixelRatio = Math.min(6, Math.max(2, 2000 / Math.max(1, node.offsetWidth)));
  const opts = { pixelRatio, quality: 0.95, backgroundColor: "#ffffff", cacheBust: false, timeout: 60000 };

  // Safari kadang belum menyertakan gambar pada render pertama; render dua kali agar lengkap
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  if (isSafari) await toJpeg(node, opts).catch(() => undefined);
  const img = await toJpeg(node, opts);

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [KTA_W, KTA_H], compress: true });
  pdf.addImage(img, "JPEG", 0, 0, KTA_W, KTA_H);
  pdf.setProperties({ title: filename.replace(/\.pdf$/i, "") });
  pdf.save(filename);
}
