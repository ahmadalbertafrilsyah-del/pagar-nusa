/* eslint-disable @next/next/no-img-element -- gambar dari Cloudinary / Firestore */
import Image from "next/image";
import { cloudinaryThumb } from "@/lib/cloudinary";
import logoPNDarma from "@/public/Logo PN Darma.png";

/** Gambar sampul; tampil logo samar bila belum ada gambar. */
export default function Cover({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-paper-2 ${className}`}>
      {src ? (
        <img
          src={cloudinaryThumb(src, 960)}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Image src={logoPNDarma} alt="" sizes="80px" className="h-2/5 w-auto opacity-25 grayscale" />
        </div>
      )}
    </div>
  );
}
