"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type * as L from "leaflet";

export type MapPoint = { lat: number; lng: number; kind: "restaurant" | "home"; label: string };

export const ISLAMABAD = { lat: 33.6844, lng: 73.0479 };

const TILES = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const GLYPH = {
  // lucide "store" and "house" paths, drawn in white on the pin
  restaurant:
    '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
};

function pinHtml(kind: MapPoint["kind"]) {
  const fill = kind === "restaurant" ? "#E31B23" : "#1B1B1F";
  return `<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 45s15-14.2 15-27A15 15 0 0 0 3 18c0 12.8 15 27 15 27z" fill="${fill}" stroke="#fff" stroke-width="2.5"/>
    <g transform="translate(9 8) scale(.75)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[kind]}</g>
  </svg>`;
}

async function loadLeaflet() {
  return (await import("leaflet")).default;
}

function makeIcon(Lf: typeof L, kind: MapPoint["kind"]) {
  return Lf.divIcon({ className: "kj-pin", html: pinHtml(kind), iconSize: [36, 46], iconAnchor: [18, 45] });
}

/** Read-only map with restaurant and delivery pins, joined by a dashed line. */
export function RouteMap({ points, className = "h-56" }: { points: MapPoint[]; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");

  useEffect(() => {
    let map: L.Map | undefined;
    let cancelled = false;
    loadLeaflet().then((Lf) => {
      if (cancelled || !el.current || points.length === 0) return;
      map = Lf.map(el.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
      Lf.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
      points.forEach((p) => Lf.marker([p.lat, p.lng], { icon: makeIcon(Lf, p.kind), title: p.label, alt: p.label }).addTo(map!));
      if (points.length > 1) {
        Lf.polyline(points.map((p) => [p.lat, p.lng] as [number, number]), { color: "#E31B23", weight: 3, dashArray: "6 8" }).addTo(map);
        map.fitBounds(Lf.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [48, 48] });
      } else {
        map.setView([points[0].lat, points[0].lng], 15);
      }
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div ref={el} className={`z-0 overflow-hidden rounded-2xl bg-mist ${className}`} aria-label="Map showing the restaurant and delivery location" role="img" />;
}

/** Map where the user taps or drags a pin to mark a location. */
export function PinPicker({
  value,
  onChange,
  kind = "home",
  className = "h-64",
}: {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  kind?: MapPoint["kind"];
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((Lf) => {
      if (cancelled || !el.current) return;
      const start = value ?? ISLAMABAD;
      const map = Lf.map(el.current, { zoomControl: true }).setView([start.lat, start.lng], value ? 16 : 12);
      Lf.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
      const marker = Lf.marker([start.lat, start.lng], { icon: makeIcon(Lf, kind), draggable: true, opacity: value ? 1 : 0.55 }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        marker.setOpacity(1);
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng).setOpacity(1);
        onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      mapRef.current = map;
      markerRef.current = marker;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Move the pin when the value changes from outside (e.g. "use my location")
  useEffect(() => {
    if (value && markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng]).setOpacity(1);
      mapRef.current.setView([value.lat, value.lng], Math.max(mapRef.current.getZoom(), 16));
    }
  }, [value]);

  return <div ref={el} className={`z-0 overflow-hidden rounded-2xl bg-mist ${className}`} aria-label="Map: tap to place the pin on your location" />;
}
