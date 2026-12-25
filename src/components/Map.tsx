"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type * as L from "leaflet";

type PinKind = "restaurant" | "home" | "rider";
export type MapPoint = { lat: number; lng: number; kind: PinKind; label: string };

export const ISLAMABAD = { lat: 33.6844, lng: 73.0479 };
const RED = "#D90A1E";

const TILES = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const GLYPH: Record<PinKind, string> = {
  // lucide "utensils", "house" and "bike", drawn in red inside the white circle
  restaurant: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  rider: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
};

const pinHtml = (kind: PinKind) => `<svg width="40" height="50" viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 4px rgba(23,23,26,.28))">
    <path d="M20 49s17-16.5 17-30A17 17 0 0 0 3 19c0 13.5 17 30 17 30z" fill="${RED}"/>
    <circle cx="20" cy="19" r="11" fill="#fff"/>
    <g transform="translate(13.4 12.4) scale(.55)" fill="none" stroke="${RED}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${GLYPH[kind]}</g>
  </svg>`;

const loadLeaflet = async () => (await import("leaflet")).default;

const makeIcon = (Lf: typeof L, kind: PinKind) => Lf.divIcon({ className: "kj-pin", html: pinHtml(kind), iconSize: [40, 50], iconAnchor: [20, 49] });

/** Read-only map. Points are joined by a red line in the order given: restaurant, rider, home. */
export function RouteMap({ points, className = "h-56" }: { points: MapPoint[]; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const drawn = useRef<L.LayerGroup | null>(null);
  const key = points.map((p) => `${p.kind}:${p.lat},${p.lng}`).join("|");
  const kinds = points.map((p) => p.kind).join();
  const framed = useRef("");
  const frame = useRef(() => {});

  // Redraws the pins when one moves. The view only jumps when a pin appears or leaves.
  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((Lf) => {
      if (cancelled || !el.current || points.length === 0) return;
      if (!map.current) {
        map.current = Lf.map(el.current, { zoomControl: false, scrollWheelZoom: false });
        Lf.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map.current);
        drawn.current = Lf.layerGroup().addTo(map.current);
      }
      const layer = drawn.current!.clearLayers();
      const path = points.map((p) => [p.lat, p.lng] as [number, number]);
      if (path.length > 1) Lf.polyline(path, { color: RED, weight: 3.5 }).addTo(layer);
      points.forEach((p) => {
        Lf.circleMarker([p.lat, p.lng], { radius: 5, color: "#fff", weight: 2, fillColor: RED, fillOpacity: 1 }).addTo(layer);
        Lf.marker([p.lat, p.lng], { icon: makeIcon(Lf, p.kind), title: p.label, alt: p.label }).addTo(layer);
      });
      frame.current = () => {
        if (path.length > 1) map.current?.fitBounds(Lf.latLngBounds(path), { paddingTopLeft: [44, 64], paddingBottomRight: [44, 28] });
        else map.current?.setView(path[0], 15);
      };
      if (framed.current !== kinds) {
        framed.current = kinds;
        frame.current();
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // The size changes when the phone is turned, or when a hidden map is shown
  useEffect(() => {
    const size = new ResizeObserver(() => {
      if (!map.current || !el.current?.clientWidth) return;
      map.current.invalidateSize();
      frame.current();
    });
    size.observe(el.current!);
    return () => {
      size.disconnect();
      map.current?.remove();
      map.current = null;
      framed.current = "";
    };
  }, []);

  return <div ref={el} className={`isolate z-0 overflow-hidden rounded-2xl bg-[#EEF0EC] ${className}`} aria-label={`Map: ${points.map((p) => p.label).join(", ")}`} role="img" />;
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
  kind?: PinKind;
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

  return <div ref={el} className={`isolate z-0 overflow-hidden rounded-2xl bg-mist ${className}`} aria-label="Map: tap to place the pin on your location" />;
}
