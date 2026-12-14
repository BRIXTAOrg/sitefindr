"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Lock, ArrowRight } from "lucide-react";
import TrialHighlightCard from "@/components/commons/TrialHighlightCard";
import { track } from "@/lib/analytics/track";

const PreviewMap = dynamic(() => import("./PreviewMap"), {
  ssr: false,
  loading: () => (
    <div
      className="relative aspect-4/3 lg:aspect-square w-full bg-navy-primary border border-white/15 rounded-sm overflow-hidden flex items-center justify-center"
      aria-busy="true"
      aria-label="Loading map"
    >
      <div className="space-y-2 text-center px-4">
        <div className="mx-auto w-8 h-8 rounded-full border-2 border-accent/30 border-t-accent animate-spin motion-reduce:animate-none" />
        <p className="text-xs text-white/60">Loading map...</p>
      </div>
    </div>
  ),
});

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
  pin_total: number;
  radius_count: number;
  recent_lock_count: number;
  rounded_count: string;
  sites: PreviewSite[];
};

const WINDOW_STYLES: Record<PreviewSite["windowColor"], string> = {
  green: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  yellow: "bg-amber-400/20 text-amber-200 border-amber-400/40",
  orange: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  red: "bg-red-500/20 text-red-300 border-red-500/40",
};

function formatDetectedAgo(days: number): string {
  if (days <= 0) return "Detected today";
  if (days === 1) return "Detected 1 day ago";
  return `Detected ${days} days ago`;
}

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

  useEffect(() => {
    track("preview_view", { pin });
  }, [pin]);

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
    track("radius_change", { pin });
    if (coords) {
      fetchUpdated(coords.lat, coords.lng, nextRadius);
    }
  }

  const radiusCount = data.radius_count ?? data.available_count;
  const pinTotal = data.pin_total ?? radiusCount;
  const recentLocks = data.recent_lock_count ?? 0;

  const checkoutHref = `/checkout?pin=${pin}&available=${radiusCount}${
    radius === 3000 ? "&plan=super" : ""
  }${coords ? `&lat=${coords.lat}&lng=${coords.lng}` : ""}`;

  const trialHref = `/checkout?plan=trial&pin=${pin}`;

  return (
    <>
      {/* Honest Counts + Plain Lock Explanation + Data-Driven Recent Locks */}
      <div className="rounded-sm border border-white/15 bg-navy-logo p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed space-y-1">
            <p className="font-semibold text-white tabular-nums">
              {loading ? (
                "Checking circle..."
              ) : (
                <>
                  <span>{pinTotal} in this pin code</span>
                  <span className="mx-1.5 text-white/40">·</span>
                  <span>
                    {radiusCount} within {radius / 1000} km of your pin. Your plan delivers the nearest ones, up to its maximum.
                  </span>
                </>
              )}
            </p>
            <p className="text-white/75">
              Sites you buy are locked to you for 15 days (30 with the add-on). Other dealers can&apos;t buy them.
            </p>
            {recentLocks >= 1 && (
              <p className="text-amber-300 font-medium tabular-nums">
                {recentLocks} {recentLocks === 1 ? "site" : "sites"} in this pin code{" "}
                {recentLocks === 1 ? "was" : "were"} locked by other buyers in the last 7 days.
              </p>
            )}
          </div>
        </div>

        {radiusCount > 0 && (
          <Link
            href={checkoutHref}
            onClick={() => track("unlock_click", { pin })}
            className="w-full sm:w-auto shrink-0 min-h-11 px-5 bg-accent text-obsidian hover:bg-accent/90 rounded-sm text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            Continue to checkout
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: MapLibre + Radius toggle */}
        <div className="lg:col-span-5 space-y-3 sm:space-y-4">
          {initialData.centre_lat !== null && initialData.centre_lng !== null && (
            <PreviewMap
              centreLat={initialData.centre_lat}
              centreLng={initialData.centre_lng}
              radiusMeters={radius}
              onGridChange={handleGridChange}
            />
          )}

          {/* Radius switcher */}
          <div className="flex items-center justify-between p-3.5 bg-navy-logo border border-white/15 rounded-sm gap-2">
            <div>
              <span className="block text-xs font-semibold text-ink">Search radius</span>
              <span className="block text-[11px] text-white/55">
                {radius === 1000 ? "Basic / Advanced (1 km)" : "Super plan (3 km)"}
              </span>
            </div>
            <div className="inline-flex rounded-sm border border-white/15 overflow-hidden shrink-0">
              {([1000, 3000] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRadiusChange(r)}
                  className={`min-h-11 px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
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

          <div className="flex items-center justify-between p-3.5 bg-navy-logo border border-white/15 rounded-sm gap-3">
            <div className="tabular-nums">
              <p className="text-sm font-semibold text-ink">
                {loading
                  ? "Updating..."
                  : `${radiusCount} within ${radius / 1000} km · ${pinTotal} in ${pin}`}
              </p>
              <p className="text-[11px] text-white/60">
                {data.area_name} · Snapped to 500 m grid
              </p>
            </div>
            {radiusCount > 0 && (
              <Link
                href={checkoutHref}
                onClick={() => track("unlock_click", { pin })}
                className="inline-flex items-center min-h-11 px-2 text-xs font-semibold text-accent hover:underline shrink-0"
              >
                Checkout →
              </Link>
            )}
          </div>
        </div>

        {/* Right: Gold Trial Card + Locked site list */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          {pinTotal > 0 && <TrialHighlightCard href={trialHref} pin={pin} />}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Locked site preview</p>
              <p className="text-[11px] text-white/55 mt-1 tabular-nums">
                Showing up to 15 of {radiusCount} available sites within {radius / 1000} km ({pinTotal} in this pin code)
              </p>
            </div>
            {radiusCount > 0 && (
              <Link
                href={checkoutHref}
                onClick={() => track("unlock_click", { pin })}
                className="inline-flex items-center gap-2 min-h-11 px-4 sm:px-5 bg-ink text-navy-primary hover:bg-white/90 rounded-sm text-xs font-semibold transition-colors"
              >
                Unlock coordinates
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {data.sites.length === 0 ? (
            <div className="p-6 bg-navy-primary border border-white/15 rounded-sm text-xs text-white/75 leading-relaxed">
              No unlocked sites left inside this {radius / 1000} km circle. Pan the map slightly, switch to 3 km radius, or pick an adjacent pin code above.
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/15 bg-navy-primary rounded-sm">
              {data.sites.slice(0, 15).map((site) => (
                <div
                  key={site.siteNo}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-sm bg-navy-logo border border-white/15 flex items-center justify-center shrink-0">
                      <Lock className="w-3.5 h-3.5 text-accent" />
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
                        {formatDetectedAgo(site.detectedDaysAgo)} · Exact pin hidden until delivery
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
      {radiusCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 md:hidden bg-obsidian/95 backdrop-blur border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3 z-40">
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink truncate tabular-nums">
              {radiusCount} within {radius / 1000} km · {pinTotal} in {pin}
            </p>
            <p className="text-[11px] text-white/65 truncate">
              15-day lock (30d add-on available)
            </p>
          </div>
          <Link
            href={checkoutHref}
            onClick={() => track("unlock_click", { pin })}
            className="min-h-11 px-4 bg-accent text-obsidian hover:bg-accent/90 rounded-sm text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            Continue
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </>
  );
}