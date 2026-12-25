import CODE128 from "jsbarcode/bin/barcodes/CODE128/CODE128_AUTO";
import { useMemo, type CSSProperties } from "react";

/** Zona tenang (modul putih) di kiri & kanan agar barcode mudah dipindai. */
const QUIET = 10;

/** Pola modul Code 128 ("1" = garis hitam), atau null bila teks tidak bisa dikodekan. */
export function encodeCode128(value: string): string | null {
  if (!value) return null;
  try {
    const enc = new CODE128(value, {});
    if (!enc.valid()) return null;
    return enc.encode().data;
  } catch {
    return null;
  }
}

/** Barcode garis Code 128 berupa SVG yang meregang memenuhi kotaknya (tajam saat dicetak). */
export default function Barcode({
  value,
  className,
  style,
  label,
}: {
  value: string;
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  const { width, path } = useMemo(() => {
    const bits = encodeCode128(value) ?? "";
    let d = "";
    let i = 0;
    while (i < bits.length) {
      if (bits[i] === "1") {
        let j = i;
        while (bits[j] === "1") j++;
        d += `M${i + QUIET} 0h${j - i}v1h-${j - i}z`;
        i = j;
      } else i++;
    }
    return { width: bits.length + QUIET * 2, path: d };
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${width} 1`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label ?? `Barcode ${value}`}
      shapeRendering="crispEdges"
      className={className}
      style={style}
    >
      <rect width={width} height={1} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
