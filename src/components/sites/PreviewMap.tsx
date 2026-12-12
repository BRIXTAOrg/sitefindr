"use client";

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, RotateCcw } from "lucide-react";
import * as maplibregl from "maplibre-gl";

maplibregl.setWorkerUrl(
  new URL(
    "maplibre-gl/dist/maplibre-gl-worker.mjs",
    import.meta.url
  ).toString()
);

type PreviewMapProps = {
  centreLat: number;
  centreLng: number;
  radiusMeters: 1000 | 3000;
  onGridChange: (snappedLat: number, snappedLng: number) => void;
};

const MAX_DRAG_METERS = 2500;
const GRID_STEP_DEG = 0.0045; // ~500m

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function clampToRadius(
  cLat: number,
  cLng: number,
  tLat: number,
  tLng: number,
  maxM: number
): [number, number] {
  const dist = haversineMeters(cLat, cLng, tLat, tLng);
  if (dist <= maxM) return [tLat, tLng];
  const ratio = maxM / dist;
  return [cLat + (tLat - cLat) * ratio, cLng + (tLng - cLng) * ratio];
}

function buildCircleGeoJSON(lat: number, lng: number, radiusM: number) {
  const points = 64;
  const coords: [number, number][] = [];
  const latRad = (lat * Math.PI) / 180;
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos(latRad));

  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * 2 * Math.PI;
    coords.push([lng + dLng * Math.cos(theta), lat + dLat * Math.sin(theta)]);
  }

  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: {},
        geometry: { type: "Polygon" as const, coordinates: [coords] },
      },
    ],
  };
}

export default function PreviewMap({
  centreLat,
  centreLng,
  radiusMeters,
  onGridChange,
}: PreviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const lastCellRef = useRef<string>("");
  const radiusRef = useRef(radiusMeters);
  radiusRef.current = radiusMeters;

  useEffect(() => {
    if (!containerRef.current) return;

    const styleUrl =
      process.env.NEXT_PUBLIC_MAPLIBRE_STYLE_URL ||
      "https://tiles.openfreemap.org/styles/dark";

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: [centreLng, centreLat],
      zoom: radiusMeters === 3000 ? 12.2 : 13.5,
      minZoom: 11.5,
      maxZoom: 15.5,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    map.on("styleimagemissing", (e) => {
      if (!map.hasImage(e.id)) {
        map.addImage(e.id, {
          width: 1,
          height: 1,
          data: new Uint8Array([0, 0, 0, 0]),
        });
      }
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right"
    );

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "© OpenStreetMap contributors",
      }),
      "bottom-right"
    );

    map.on("style.load", () => {
      const layers = map.getStyle().layers || [];
      for (const layer of layers) {
        if (layer.type === "symbol") {
          map.removeLayer(layer.id);
        }
      }

      map.addSource("search-radius", {
        type: "geojson",
        data: buildCircleGeoJSON(centreLat, centreLng, radiusRef.current),
      });

      map.addLayer({
        id: "search-radius-fill",
        type: "fill",
        source: "search-radius",
        paint: {
          "fill-color": "#0EA5E9",
          "fill-opacity": 0.12,
        },
      });

      map.addLayer({
        id: "search-radius-outline",
        type: "line",
        source: "search-radius",
        paint: {
          "line-color": "#0EA5E9",
          "line-width": 2,
          "line-opacity": 0.85,
        },
      });
    });

    map.on("move", () => {
      const c = map.getCenter();
      const src = map.getSource("search-radius") as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(buildCircleGeoJSON(c.lat, c.lng, radiusRef.current));
      }
    });

    map.on("moveend", () => {
      const c = map.getCenter();
      const [clampedLat, clampedLng] = clampToRadius(
        centreLat,
        centreLng,
        c.lat,
        c.lng,
        MAX_DRAG_METERS
      );

      if (
        Math.abs(clampedLat - c.lat) > 0.0001 ||
        Math.abs(clampedLng - c.lng) > 0.0001
      ) {
        map.easeTo({ center: [clampedLng, clampedLat], duration: 250 });
      }

      const snappedLat = Math.round(clampedLat / GRID_STEP_DEG) * GRID_STEP_DEG;
      const snappedLng = Math.round(clampedLng / GRID_STEP_DEG) * GRID_STEP_DEG;
      const key = `${snappedLat.toFixed(4)},${snappedLng.toFixed(4)}`;

      if (key !== lastCellRef.current) {
        lastCellRef.current = key;
        onGridChange(snappedLat, snappedLng);
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [centreLat, centreLng, onGridChange]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const src = map.getSource("search-radius") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(buildCircleGeoJSON(c.lat, c.lng, radiusMeters));
    }
    map.easeTo({ zoom: radiusMeters === 3000 ? 12.2 : 13.5, duration: 300 });
  }, [radiusMeters]);

  function handleRecenter() {
    mapRef.current?.easeTo({
      center: [centreLng, centreLat],
      zoom: radiusMeters === 3000 ? 12.2 : 13.5,
      duration: 300,
    });
  }

  return (
    <div className="relative aspect-4/3 lg:aspect-square w-full bg-navy-primary border border-white/15 rounded-sm overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-9 h-9 rounded-full bg-navy-logo/85 border border-accent flex items-center justify-center shadow-lg">
          <Crosshair className="w-4 h-4 text-accent" />
        </div>
      </div>

      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 bg-obsidian/85 border border-white/15 rounded-sm text-[11px] text-white/85">
        Drag map to move {radiusMeters / 1000} km circle
      </div>

      <button
        type="button"
        onClick={handleRecenter}
        title="Reset to pin centre"
        className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-obsidian/90 hover:bg-obsidian border border-white/20 rounded-sm text-[11px] font-medium text-white/85 cursor-pointer"
      >
        <RotateCcw className="w-3 h-3 text-accent" />
        Center
      </button>
    </div>
  );
}