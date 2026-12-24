import Image from "next/image";
import logoNU from "@/public/Logo NU.png";
import logoPN from "@/public/Logo PN.png";
import logoDarma from "@/public/Logo Darma.png";
import logoPNDarma from "@/public/Logo PN Darma.png";

/** Urutan logo dari kiri ke kanan: NU, Darma, PN, PN Darma */
export const LOGOS = [
  { src: logoNU, alt: "Logo Nahdlatul Ulama" },
  { src: logoDarma, alt: "Logo Pondok Pesantren Darul Ma'arif" },
  { src: logoPN, alt: "Logo Pagar Nusa" },
  { src: logoPNDarma, alt: "Logo Pagar Nusa Darul Ma'arif" },
];

export default function Logos({
  size = 40,
  className = "",
  preload = false,
  badge = false,
}: {
  size?: number;
  className?: string;
  preload?: boolean;
  /** Tampilkan logo di dalam lingkaran putih (untuk latar gelap) */
  badge?: boolean;
}) {
  return (
    <div className={`flex items-center ${className}`}>
      {LOGOS.map((logo) => (
        <div
          key={logo.alt}
          className={
            badge
              ? "flex shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-md ring-1 ring-black/5"
              : "flex shrink-0 items-center justify-center"
          }
          style={{ width: size, height: size }}
        >
          <Image
            src={logo.src}
            alt={logo.alt}
            sizes={`${size * 2}px`}
            preload={preload}
            loading={preload ? "eager" : undefined}
            className="h-full w-full object-contain"
          />
        </div>
      ))}
    </div>
  );
}
