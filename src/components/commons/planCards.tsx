"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Lock, MapPin } from "lucide-react";
import type { LivePincodeInfo } from "@/lib/pincodes";
import { LOCK_30_ADDON, GST_RATE } from "@/lib/plans";
import TrialHighlightCard from "@/components/commons/TrialHighlightCard";
import { track } from "@/lib/analytics/track";

const PLANS = [
  { id: "basic", name: "Basic", price: 999, sites: 10, radius: "1 km", lock: 15 },
  { id: "advanced", name: "Advanced", price: 1699, sites: 20, radius: "1 km", lock: 15 },
  { id: "super", name: "Super", price: 2399, sites: 35, radius: "3 km", lock: 15 },
  { id: "custom", name: "Custom", price: null, sites: null, radius: "Any", lock: null },
] as const;

export default function PlanCards({
  pin = "",
  livePincodes = [],
}: {
  pin?: string;
  livePincodes?: LivePincodeInfo[];
}) {
  const [extendedLock, setExtendedLock] = useState(false);
  const [selectedPin, setSelectedPin] = useState(
    pin || livePincodes[0]?.pincode || ""
  );

  const activeZone = livePincodes.find((p) => p.pincode === selectedPin);
  const trialHref = `/checkout?plan=trial${selectedPin ? `&pin=${selectedPin}` : ""}`;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Pin code selector + 30-day lock toggle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {livePincodes.length > 0 && (
          <div className="p-4 sm:p-5 bg-navy-logo border border-white/15 rounded-sm space-y-2.5">
            <label
              htmlFor="plan-pin-select"
              className="flex items-center gap-2 text-sm font-semibold text-ink"
            >
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              <span>Target Guwahati pin code</span>
            </label>
            <select
              id="plan-pin-select"
              value={selectedPin}
              onChange={(e) => setSelectedPin(e.target.value)}
              className="w-full h-11 min-h-11 px-3.5 bg-obsidian border border-white/25 rounded-sm text-base sm:text-sm text-ink font-medium focus:outline-none focus:border-accent"
            >
              {livePincodes.map((p) => (
                <option key={p.pincode} value={p.pincode}>
                  {p.pincode} - {p.areaName} ({p.activeCount} sites in this pin code)
                </option>
              ))}
            </select>
            {activeZone && (
              <p className="text-xs text-emerald-300">
                {activeZone.activeCount} sites in this pin code ({activeZone.areaName}).
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-navy-logo border border-white/15 rounded-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Lock className="w-4 h-4 text-accent shrink-0" />
              30-day exclusive lock (Basic, Advanced &amp; Super)
            </div>
            <p className="text-xs text-white/65 leading-relaxed">
              Optional +₹{LOCK_30_ADDON} (+18% GST). Default lock is 15 days. One-time payment, no auto-debit.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Enable 30-day exclusive lock"
            aria-checked={extendedLock}
            onClick={() => {
              setExtendedLock((v) => !v);
              track("lock_toggle", selectedPin ? { pin: selectedPin } : undefined);
            }}
            className="inline-flex items-center justify-center min-w-12 min-h-11 cursor-pointer shrink-0"
          >
            <span
              className={`w-12 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                extendedLock ? "bg-accent" : "bg-white/25"
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-ink transition-transform ${
                  extendedLock ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* First option on /plans: Gold Trial Highlight Box */}
      <TrialHighlightCard href={trialHref} pin={selectedPin || undefined} />

      {/* Standard plan grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {PLANS.map((plan) => {
          const isCustom = plan.price === null;
          const base = isCustom ? 0 : plan.price + (extendedLock ? LOCK_30_ADDON : 0);
          const gst = Math.round(base * GST_RATE * 100) / 100;
          const href = isCustom
            ? "/contact"
            : `/checkout?plan=${plan.id}&lock=${extendedLock ? 30 : 15}${
                selectedPin ? `&pin=${selectedPin}` : ""
              }`;

          return (
            <div
              key={plan.id}
              className="flex flex-col justify-between p-5 sm:p-6 bg-navy-primary border border-white/15 hover:border-white/30 rounded-sm transition-colors"
            >
              <div className="space-y-4">
                <div>
                  <p className="eyebrow">{plan.name}</p>
                  {isCustom ? (
                    <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                      Contact us
                    </p>
                  ) : (
                    <div className="mt-2">
                      <span className="font-display text-3xl font-extrabold text-ink">
                        ₹{plan.price.toLocaleString("en-IN")}
                      </span>
                      <span className="ml-1.5 text-xs text-white/65">+ 18% GST</span>
                      {extendedLock && (
                        <p className="mt-1 text-xs text-accent">
                          + ₹{LOCK_30_ADDON} (+GST) for 30-day lock
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-white/60 tabular-nums">
                        Total incl. GST: ₹{(base + gst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 pt-4 border-t border-white/10 text-xs text-white/80">
                  <li>
                    {isCustom
                      ? "Custom site count"
                      : `Up to ${plan.sites} active sites`}
                  </li>
                  <li>Radius: {plan.radius}</li>
                  <li>Lock: {isCustom ? "Custom" : `${extendedLock ? 30 : plan.lock} days`}</li>
                  <li>Delivered within 24 hrs (Sheet + My Maps)</li>
                </ul>
              </div>

              <Link
                href={href}
                className={`mt-6 min-h-12 px-4 rounded-sm text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isCustom
                    ? "border border-white/25 text-ink hover:bg-white/10"
                    : "bg-ink text-navy-primary hover:bg-white/90"
                }`}
              >
                {isCustom ? "Contact us" : `Choose ${plan.name}`}
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-white/55">
        * Site counts listed above are the maximum delivered per order. Some localities have fewer active constructions than the plan maximum.
      </p>
    </div>
  );
}