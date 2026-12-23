"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LMap, Marker } from "leaflet";
import { useEffect, useRef, useState } from "react";

/**
 * Peta OpenStreetMap berbasis Leaflet (https://leafletjs.com).
 * Dimuat malas: Leaflet baru diunduh saat peta masuk layar.
 * Bila `onPick` diberikan, klik / geser penanda untuk memilih titik (mode admin).
 */
export default function LeafletMap({
  lat,
  lng,
  zoom = 16,
  label,
  onPick,
  className = "",
}: {
  lat: number;
  lng: number;
  zoom?: number;
  label?: string;
  onPick?: (lat: number, lng: number) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const pickRef = useRef(onPick);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  // Tunggu sampai terlihat
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setVisible(true);
        obs.disconnect();
      }
    }, { rootMargin: "200px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Buat peta
  useEffect(() => {
    if (!visible || !box.current) return;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      const editable = !!pickRef.current;
      const map = L.map(box.current, {
        center: [lat, lng],
        zoom,
        scrollWheelZoom: editable,
        dragging: editable || !L.Browser.mobile,
        attributionControl: true,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const icon = L.divIcon({
        className: "pn-pin",
        html: '<span class="pn-pin-pulse"></span><span class="pn-pin-dot"></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const marker = L.marker([lat, lng], { icon, draggable: editable }).addTo(map);
      if (label) marker.bindTooltip(label, { direction: "top", offset: [0, -14] });
      if (editable) {
        marker.on("dragend", () => {
          const p = marker.getLatLng();
          pickRef.current?.(p.lat, p.lng);
        });
        map.on("click", (e) => {
          marker.setLatLng(e.latlng);
          pickRef.current?.(e.latlng.lat, e.latlng.lng);
        });
      }
      mapRef.current = map;
      markerRef.current = marker;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      setReady(false);
    };
    // Peta dibuat sekali; perubahan titik ditangani efek di bawah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Sinkronkan titik bila berubah dari luar
  useEffect(() => {
    if (!ready || !mapRef.current || !markerRef.current) return;
    const cur = markerRef.current.getLatLng();
    if (Math.abs(cur.lat - lat) > 1e-7 || Math.abs(cur.lng - lng) > 1e-7) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng]);
    }
  }, [lat, lng, ready]);

  return (
    <div className={`relative isolate overflow-hidden bg-paper-2 ${className}`}>
      <div ref={box} className="absolute inset-0" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-ink/45">Memuat peta…</div>
      )}
    </div>
  );
}
