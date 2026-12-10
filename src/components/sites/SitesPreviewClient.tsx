"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { Lock, ArrowRight } from "lucide-react";
import PreviewMap from "./PreviewMap";

export type PreviewSite = {
  siteNo: number;
  stage: "Groundwork" | "Structure rising" | "Structure standing";
  windowColor: "green" | "yellow" | "orange" | "red";
  windowLabel: string;
  detectedDaysAgo: number;
  fieldChecked?: boolean;
};

export type PreviewData = {
  is_live: boolean;
  area_name: string | null;
  centre_lat: number | null;
  centre_lng: number | null;
  available_count: number;
  rounded_count: string;
  sites: PreviewSite[];
};

const WINDOW_STYLES: Record<PreviewSite["windowColor"], string> = {
  green: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  yellow: "bg-amber-400/20 text-amber-200 border-amber-400/40",
  orange: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  red: "bg-red-500/20 text-red-300 border-red-500/40",
};

export default function SitesPreviewClient({
  pin,
  initialData,
}: {
  pin: string;
  initialData: PreviewData;
}) {
  const [data, setData] = useState<PreviewData>(initialData);
  const [radius, setRadius] = useState<1000 | 3000>(1000);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialData.centre_lat && initialData.centre_lng
      ? { lat: initialData.centre_lat, lng: initialData.centre_lng }
      : null
  );
  const [loading, setLoading] = useState(false);

  const fetchUpdated = useCallback(
    async (lat: number, lng: number, nextRadius: 1000 | 3000) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/preview?pin=${pin}&lat=${lat}&lng=${lng}&radius=${nextRadius}`
        );
        if (res.ok) {
          const json = (await res.json()) as PreviewData;
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [pin]
  );

  const handleGridChange = useCallback(
    (snappedLat: number, snappedLng: number) => {
      setCoords({ lat: snappedLat, lng: snappedLng });
      fetchUpdated(snappedLat, snappedLng, radius);
    },
    [fetchUpdated, radius]
  );

  function handleRadiusChange(nextRadius: 1000 | 3000) {
    setRadius(nextRadius);
    if (coords) {
      fetchUpdated(coords.lat, coords.lng, nextRadius);
    }
  }

  const checkoutHref = `/checkout?pin=${pin}&available=${data.available_count}${
    radius === 3000 ? "&plan=super" : ""
  }${coords ? `&lat=${coords.lat}&lng=${coords.lng}` : ""}`;

  return (
    <>
      {/* Top mobile CTA bar (above map) */}
      {data.available_count > 0 && (
        <div className="md:hidden -mt-2">
          <Link
            href={checkoutHref}
            className="w-full h-12 px-5 bg-accent text-obsidian hover:bg-accent/90 rounded-sm text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            View location details ({data.rounded_count})
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: MapLibre + Radius toggle */}
        <div className="lg:col-span-5 space-y-4">
          {initialData.centre_lat !== null && initialData.centre_lng !== null && (
            <PreviewMap
              centreLat={initialData.centre_lat}
              centreLng={initialData.centre_lng}
              radiusMeters={radius}
              onGridChange={handleGridChange}
            />
          )}

          {/* Radius switcher */}
          <div className="flex items-center justify-between p-3.5 bg-navy-logo border border-white/15 rounded-sm">
            <span className="text-xs text-white/75">Search radius</span>
            <div className="inline-flex rounded-sm border border-white/15 overflow-hidden">
              {([1000, 3000] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRadiusChange(r)}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    radius === r
                      ? "bg-accent text-obsidian"
                      : "bg-obsidian/60 text-white/75 hover:text-ink"
                  }`}
                >
                  {r / 1000} km
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-navy-logo border border-white/15 rounded-sm">
            <div>
              <p className="text-sm font-semibold text-ink">
                {loading ? "Updating..." : `${data.rounded_count} detected`}
              </p>
              <p className="text-[11px] text-white/60">
                {data.area_name} · {pin} · Snapped to 500 m grid
              </p>
            </div>
          </div>
        </div>

        {/* Right: Locked site list */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow">Locked site preview</p>
            {data.available_count > 0 && (
              <Link
                href={checkoutHref}
                className="inline-flex items-center gap-2 h-10 px-4 sm:px-5 bg-ink text-navy-primary hover:bg-white/90 rounded-sm text-xs font-semibold transition-colors"
              >
                View location details
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {data.sites.length === 0 ? (
            <div className="p-6 bg-navy-primary border border-white/15 rounded-sm text-xs text-white/75 leading-relaxed">
              No unlocked sites found inside this {radius / 1000} km circle. Try panning the map or switching to 3 km radius.
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/15 bg-navy-primary rounded-sm">
              {data.sites.slice(0, 15).map((site) => (
                <div
                  key={site.siteNo}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-sm bg-navy-logo border border-white/15 flex items-center justify-center shrink-0">
                      <Lock className="w-3.5 h-3.5 text-white/70" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Site {site.siteNo}
                        <span className="ml-2 text-xs font-normal text-white/60">
                          · Pin {pin}
                        </span>
                        {site.fieldChecked && (
                          <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold bg-accent/20 text-accent border border-accent/40 rounded-sm">
                            Field-checked
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-white/75 mt-0.5">
                        Estimated stage:{" "}
                        <span className="text-ink font-medium">{site.stage}</span>
                      </p>
                      <p className="text-[11px] text-white/55 mt-0.5">
                        Detected {site.detectedDaysAgo} days ago · Coordinates locked
                      </p>
                    </div>
                  </div>

                  <span
                    className={`self-start sm:self-center px-2.5 py-1 text-[11px] font-medium border rounded-sm shrink-0 ${
                      WINDOW_STYLES[site.windowColor]
                    }`}
                  >
                    Window: {site.windowLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile sticky bottom bar */}
      {data.available_count > 0 && (
        <div className="fixed bottom-0 inset-x-0 md:hidden bg-obsidian/95 backdrop-blur border-t border-white/15 px-5 py-3.5 flex items-center justify-between gap-4 z-40">
          <div>
            <p className="text-xs font-semibold text-ink">{data.rounded_count}</p>
            <p className="text-[11px] text-white/60">Pin {pin}</p>
          </div>
          <Link
            href={checkoutHref}
            className="h-11 px-5 bg-ink text-navy-primary rounded-sm text-xs font-semibold inline-flex items-center gap-2"
          >
            View location details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </>
  );
}