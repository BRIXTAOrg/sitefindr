import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Lock, MapPin } from "lucide-react";
import PinForm from "@/components/commons/pinForm";
import TrialHighlightCard from "@/components/commons/TrialHighlightCard";
import TrackLink from "@/components/analytics/TrackLink";
import { getLiveGuwahatiPincodes, getLatestUpdatedLabel } from "@/lib/pincodes";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Active Sites by Pin Code | SiteFindr",
  description:
    "Live Guwahati pin codes with active satellite-detected construction sites ready to inspect and lock.",
};

export default async function ActiveSitesPage() {
  const livePincodes = await getLiveGuwahatiPincodes();
  const hasLiveData = livePincodes.length > 0;
  const totalLiveSites = livePincodes.reduce((sum, p) => sum + p.activeCount, 0);
  const updatedLabel = getLatestUpdatedLabel(livePincodes);

  return (
    <main className="min-h-dvh bg-obsidian text-ink py-8 sm:py-12 px-4 sm:px-5">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-white/15 pb-6 sm:pb-8">
          <div className="space-y-2.5 sm:space-y-3">
            <span className="accent-rule" />
            <p className="eyebrow">Guwahati Coverage</p>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight">
              <span className="font-light text-white/85">Active sites by </span>
              <span className="font-extrabold text-ink">pin code.</span>
            </h1>

            {hasLiveData && totalLiveSites > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-accent/40 bg-navy-logo px-3 py-1 text-xs font-semibold text-accent tabular-nums">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {totalLiveSites.toLocaleString("en-IN")} sites across {livePincodes.length} Guwahati pin codes
                </span>
                {updatedLabel && (
                  <span className="text-xs text-white/60">
                    Updated {updatedLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          <PinForm />
        </div>

        {/* Live pin code cards (hidden cleanly if DB is unavailable) */}
        {hasLiveData ? (
          <section className="rounded-sm border border-white/20 bg-navy-logo/90 p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Tap a pin code to preview sites & map
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                  Available sites across {livePincodes.length} localities
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Purchased sites are locked off from other buyers
              </span>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {livePincodes.map((item) => (
                <TrackLink
                  key={item.pincode}
                  href={`/sites?pin=${item.pincode}`}
                  event="pin_card_click"
                  tags={{ pin: item.pincode }}
                  className="group flex flex-col justify-between min-h-22 rounded-sm border border-white/15 bg-space/80 hover:border-accent hover:bg-navy-primary/90 p-3.5 sm:p-4 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-extrabold text-white tabular-nums">
                      {item.pincode}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-white/75 group-hover:text-white truncate">
                    {item.areaName}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-emerald-300 tabular-nums">
                    {item.activeCount} sites in this pin code
                  </p>
                </TrackLink>
              ))}
            </div>
          </section>
        ) : (
          <div className="p-5 sm:p-6 bg-navy-logo border border-white/15 rounded-sm max-w-xl">
            <p className="text-sm font-semibold text-ink">
              Enter your 6-digit pin code above to check live availability.
            </p>
            <p className="mt-1.5 text-xs text-white/65 leading-relaxed">
              We are expanding across Guwahati pin codes. If your pin code is not live yet, you can leave your WhatsApp number on the preview page to get notified.
            </p>
          </div>
        )}

        {/* Gold Trial Highlight Box */}
        <TrialHighlightCard href="/checkout?plan=trial" />

        {/* Compare plans footer link */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 bg-navy-primary border border-white/15 rounded-sm">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-ink">
              Not sure which pack fits your territory?
            </p>
            <p className="text-xs text-white/70">
              Compare Trial (1 site), Basic (10 sites), Advanced (20 sites), and Super (35 sites across 3 km).
            </p>
          </div>
          <Link
            href="/plans"
            className="w-full sm:w-auto shrink-0 min-h-11 px-5 rounded-sm bg-ink text-navy-primary hover:bg-white/90 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            Compare plans
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}