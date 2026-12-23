import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PR. Pagar Nusa PP. Darul Ma'arif",
    short_name: "PN Darma",
    description:
      "Website resmi Pencak Silat Nahdlatul Ulama Pimpinan Rayon Pagar Nusa Pondok Pesantren Darul Ma'arif.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0d6b38",
    lang: "id",
    icons: [
      {
        src: "/Logo%20PN%20Darma.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
