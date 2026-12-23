"use client";

import dynamic from "next/dynamic";

/** Peta hanya dirender di browser (Leaflet butuh `window`). */
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-white/10" />,
});

export default LeafletMap;
