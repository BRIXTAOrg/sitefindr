import Link from "next/link";
import { Lock, MapPin, ArrowRight, ShieldAlert } from "lucide-react";
import PinForm from "@/components/commons/pinForm";
import { pgrst } from "@/lib/postgrest";

type PreviewSite = {
  siteNo: number;
  stage: "Groundwork" | "Structure rising" | "Structure standing";
  windowColor: "green" | "yellow" | "orange" | "red";
  windowLabel: string;
  detectedDaysAgo: number;
  fieldChecked?: boolean;
};

type PreviewResponse = {
  is_live: boolean;
  area_name: string | null;
  centre_lat: number | null;
  centre_lng: number | null;
  available_count: number;
  rounded_count: string;
  sites: PreviewSite[];
};

const WINDOW_STYLES: Record<PreviewSite["windowColor"], string> = {
  green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  yellow: "bg-amber-400/15 text-amber-200 border-amber-400/30",
  orange: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  red: "bg-red-500/15 text-red-300 border-red-500/30",
};

async function fetchPreview(pin: string): Promise<PreviewResponse | null> {
  try {
    return await pgrst<PreviewResponse>("rpc/get_preview_sites", {
      method: "POST",
      body: { p_pin: pin, p_radius_m: 1000, p_limit: 10 },
    });
  } catch (err) {
    console.error("Preview RPC failed:", err);
    return null;
  }
}

export default async function SitesPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ pin?: string }>;
}) {
  const { pin = "" } = await searchParams;
  const validPin = /^[0-9]{6}$/.test(pin) ? pin : "";
  const preview = validPin ? await fetchPreview(validPin) : null;

  return (
    <main className="min-h-dvh pb-24 md:pb-16">
      <div className="max-w-6xl mx-auto px-5 pt-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-3">
            <span className="accent-rule" />
            <p className="eyebrow">Satellite Site Preview</p>
            <h1 className="font-display text-3xl md:text-4xl tracking-tight">
              <span className="font-light text-white/85">Active sites in </span>
              <span className="font-extrabold text-ink">
                {validPin || "your area"}.
              </span>
            </h1>
            <p className="text-xs text-white/60 max-w-xl">
              Sites are detected from satellite imagery (~70% accuracy) and are not individually field-verified. Stages are estimated. Exact coordinates unlock after payment.
            </p>
          </div>
          <PinForm initialPin={validPin} />
        </div>

        {/* Uncovered or missing pin */}
        {!validPin || !preview?.is_live ? (
          <div className="p-8 bg-navy-logo/60 border border-white/10 rounded-sm max-w-xl space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldAlert className="w-4 h-4 text-accent" />
              {validPin ? `Pin code ${validPin} is not live yet` : "Enter a Guwahati pin code to preview"}
            </div>
            <p className="text-xs text-white/65 leading-relaxed">
              We are expanding pin-by-pin across Guwahati. Leave your WhatsApp number and we will message you as soon as this area goes live.
            </p>
            <form className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <input
                type="tel"
                placeholder="+91 WhatsApp number"
                className="flex-1 h-11 px-3.5 bg-obsidian/70 border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/40 focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                className="h-11 px-5 bg-ink text-navy-primary rounded-sm text-xs font-semibold cursor-pointer"
              >
                Notify me
              </button>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Label-free MapLibre container */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative aspect-4/3 lg:aspect-square w-full bg-navy-primary border border-white/15 rounded-sm overflow-hidden flex items-center justify-center">
                <div className="pointer-events-none flex flex-col items-center gap-2 text-center px-6">
                  <div className="w-28 h-28 rounded-full border border-accent/60 bg-accent/10 flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-accent" />
                  </div>
                  <p className="text-xs font-medium text-white/80">
                    Label-free street map (MapLibre)
                  </p>
                  <p className="text-[11px] text-white/50">
                    Pin {validPin} · 1 km radius · Snapped to 500 m grid
                  </p>
                </div>
                <span className="absolute bottom-2 right-2.5 text-[10px] text-white/45">
                  © OpenStreetMap contributors
                </span>
              </div>

              <div className="flex items-center justify-between p-4 bg-navy-logo/60 border border-white/10 rounded-sm">
                <div>
                  <p className="text-sm font-semibold text-ink">{preview.rounded_count} detected</p>
                  <p className="text-[11px] text-white/55">{preview.area_name} · {validPin}</p>
                </div>
              </div>
            </div>

            {/* Right: Locked site list */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Locked site preview</p>
                {preview.available_count > 0 && (
                  <Link
                    href={`/checkout?pin=${validPin}&available=${preview.available_count}`}
                    className="hidden md:inline-flex items-center gap-2 h-10 px-5 bg-ink text-navy-primary hover:bg-white/90 rounded-sm text-xs font-semibold transition-colors"
                  >
                    View location details
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {preview.sites.length === 0 ? (
                <div className="p-6 bg-navy-primary/50 border border-white/10 rounded-sm text-xs text-white/70">
                  All detected sites in this radius are currently locked by other orders. Try moving the pin or checking a neighbouring pin code.
                </div>
              ) : (
                <div className="divide-y divide-white/10 border border-white/10 bg-navy-primary/50 rounded-sm">
                  {preview.sites.map((site) => (
                    <div
                      key={site.siteNo}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 w-8 h-8 rounded-sm bg-navy-logo border border-white/10 flex items-center justify-center shrink-0">
                          <Lock className="w-3.5 h-3.5 text-white/60" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            Site {site.siteNo}
                            <span className="ml-2 text-xs font-normal text-white/50">
                              · Pin {validPin}
                            </span>
                            {site.fieldChecked && (
                              <span className="ml-2 px-1.5 py-0.5 text-[10px] font-medium bg-accent/15 text-accent border border-accent/30 rounded-sm">
                                Field-checked
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-white/70 mt-0.5">
                            Estimated stage: <span className="text-ink font-medium">{site.stage}</span>
                          </p>
                          <p className="text-[11px] text-white/45 mt-0.5">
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
        )}
      </div>

      {/* Mobile sticky bottom bar */}
      {validPin && preview?.is_live && preview.available_count > 0 && (
        <div className="fixed bottom-0 inset-x-0 md:hidden bg-obsidian/95 backdrop-blur border-t border-white/15 px-5 py-3.5 flex items-center justify-between gap-4 z-40">
          <div>
            <p className="text-xs font-semibold text-ink">{preview.rounded_count}</p>
            <p className="text-[11px] text-white/55">Pin {validPin}</p>
          </div>
          <Link
            href={`/checkout?pin=${validPin}&available=${preview.available_count}`}
            className="h-11 px-5 bg-ink text-navy-primary rounded-sm text-xs font-semibold inline-flex items-center gap-2"
          >
            View location details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </main>
  );
}