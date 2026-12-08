"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { plans, LOCK_30_ADDON, WHATSAPP } from "@/lib/plans";
import LinkButton from "@/components/ui/link-button";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const inr2 = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PlanCards() {
  const [pin, setPin] = useState(useSearchParams().get("pin") ?? "");
  const [lock30, setLock30] = useState<Record<string, boolean>>({});
  const validPin = /^\d{6}$/.test(pin);

  const orderLink = (id: string, name: string, total: number | null) => {
    const msg =
      id === "custom"
        ? `Hi, I need a custom SiteMind plan. Pin code: ${pin || "not entered"}.`
        : `Hi, I want the SiteMind ${name} plan (${inr(total ?? 0)}) for pin code ${pin}${lock30[id] ? ", with the 30-day lock" : ""}.`;
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <>
      <div className="max-w-md">
        <label htmlFor="plan-pin" className="text-sm font-semibold text-white/80">Your pin code</label>
        <input
          id="plan-pin"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="e.g. 781005"
          className="mt-2 h-12 w-full rounded-md border border-white/25 bg-white/10 px-4 text-white placeholder:text-white/40 focus:border-brixta-accent focus:outline-none"
        />
        {!validPin && pin.length > 0 && <p className="mt-1 text-sm text-orange-300">Enter all 6 digits.</p>}
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => {
          const total = p.price === null ? null : p.price + (lock30[p.id] ? LOCK_30_ADDON : 0);
          const custom = p.id === "custom";
          return (
            <article key={p.id} className={`flex flex-col rounded-lg border bg-white/[0.04] p-6 ${p.id === "super" ? "border-brixta-accent" : "border-white/15"}`}>
              {p.id === "super" && <p className="mb-2 text-xs font-semibold text-brixta-accent">Lowest price per site</p>}
              <h2 className="font-sans text-xl font-semibold">{p.name}</h2>
              <p className="mt-1 min-h-10 text-sm text-white/65">{p.blurb}</p>
              <p className="mt-5 font-display text-4xl font-extrabold tabular-nums">{total === null ? "Custom" : inr(total)}</p>
              {total !== null && <p className="text-sm text-white/70">+ {inr2(total * 0.18)} GST (18%) = <b>{inr2(total * 1.18)}</b></p>}
              {p.price !== null && p.sites && <p className="text-sm text-white/55">{inr(Math.round(p.price / p.sites))} per site + GST</p>}

              <ul className="mt-5 flex-1 space-y-2 text-sm text-white/80">
                {custom ? (
                  <>
                    <li>Any area, any number of sites</li>
                    <li>Choose the stages you want</li>
                    <li>Lock period to suit you</li>
                  </>
                ) : (
                  <>
                    <li><b>{p.sites} active sites</b></li>
                    <li>{p.radiusKm} km radius around your pin code</li>
                    <li>Locked to you for {lock30[p.id] ? 30 : p.lockDays} days</li>
                    <li>Google Sheet and My Maps link in 24 hours, on WhatsApp and email</li>
                  </>
                )}
              </ul>

              {!custom && (
                <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-white/15 p-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-sky-500"
                    checked={!!lock30[p.id]}
                    onChange={(e) => setLock30((s) => ({ ...s, [p.id]: e.target.checked }))}
                  />
                  <span>Lock the sites for 30 days <span className="text-white/55">(+{inr(LOCK_30_ADDON)} + GST)</span></span>
                </label>
              )}

              <div className="mt-5">
                {custom || validPin ? (
                  <LinkButton href={orderLink(p.id, p.name, total)} size="lg" className="w-full bg-brixta-accent text-space hover:bg-brixta-accent/85">
                    {custom ? "Contact us" : `Get ${p.sites} sites`}
                  </LinkButton>
                ) : (
                  <span className="flex h-11 w-full items-center justify-center rounded-md border border-white/15 text-sm text-white/50">Enter your pin code first</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}