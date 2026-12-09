"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Lock } from "lucide-react";

const PLANS = [
  { id: "basic", name: "Basic", price: 999, sites: 10, radius: "1 km", lock: 15 },
  { id: "advanced", name: "Advanced", price: 1699, sites: 20, radius: "1 km", lock: 15 },
  { id: "super", name: "Super", price: 2399, sites: 35, radius: "3 km", lock: 15 },
  { id: "custom", name: "Custom", price: null, sites: null, radius: "Any", lock: null },
] as const;

const LOCK_ADDON_PRICE = 299;

export default function PlanCards({ pin = "" }: { pin?: string }) {
  const [extendedLock, setExtendedLock] = useState(false);

  return (
    <div className="space-y-8">
      {/* 30-day lock toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-navy-logo border border-white/15 rounded-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Lock className="w-4 h-4 text-accent" />
            Extend exclusivity to 30 days
          </div>
          <p className="text-xs text-white/65">
            Optional +₹{LOCK_ADDON_PRICE} (+18% GST). Sites stay exclusive to your order and are not sold to anyone else.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={extendedLock}
          onClick={() => setExtendedLock((v) => !v)}
          className={`w-12 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
            extendedLock ? "bg-accent" : "bg-white/25"
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-ink transition-transform ${
              extendedLock ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Plan grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCustom = plan.price === null;
          const base = isCustom ? 0 : plan.price + (extendedLock ? LOCK_ADDON_PRICE : 0);
          const gst = Math.round(base * 0.18 * 100) / 100;
          const href = isCustom
            ? "/contact"
            : `/checkout?plan=${plan.id}&lock=${extendedLock ? 30 : 15}${pin ? `&pin=${pin}` : ""}`;

          return (
            <div
              key={plan.id}
              className="flex flex-col justify-between p-6 bg-navy-primary border border-white/15 hover:border-white/30 rounded-sm transition-colors"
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
                          + ₹{LOCK_ADDON_PRICE} (+GST) for 30-day lock
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-white/55">
                        Total incl. GST: ₹{(base + gst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 pt-4 border-t border-white/10 text-xs text-white/80">
                  <li>
                    {isCustom
                      ? "Custom site count"
                      : `Maximum of ${plan.sites} active sites`}
                  </li>
                  <li>Radius: {plan.radius}</li>
                  <li>Exclusivity: {isCustom ? "Custom" : `${extendedLock ? 30 : plan.lock} days`}</li>
                  <li>Delivered in 24 hrs (Sheet + My Maps)</li>
                </ul>
              </div>

              <Link
                href={href}
                className={`mt-6 h-11 px-4 rounded-sm text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  plan.id === "basic"
                    ? "bg-ink text-navy-primary hover:bg-white/90"
                    : "border border-white/25 text-ink hover:bg-white/10"
                }`}
              >
                {isCustom ? "Get in touch" : `Select ${plan.name}`}
                <ArrowUpRight className="w-3.5 h-3.5" />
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