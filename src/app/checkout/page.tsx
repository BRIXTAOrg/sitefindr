"use client";

import { useState, FormEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";

const PLAN_OPTIONS = [
  { id: "basic", name: "Basic", sites: 10, price: 999, radius: "1 km" },
  { id: "advanced", name: "Advanced", sites: 20, price: 1699, radius: "1 km" },
  { id: "super", name: "Super", sites: 35, price: 2399, radius: "3 km" },
] as const;

const LOCK_ADDON = 299;

function CheckoutForm() {
  const params = useSearchParams();
  const router = useRouter();

  const initialPin = params.get("pin") ?? "";
  const initialPlan = params.get("plan") ?? "basic";
  const initialLock = params.get("lock") === "30";
  const availableSites = Number(params.get("available") ?? "35");

  const [pin, setPin] = useState(initialPin);
  const [selectedPlan, setSelectedPlan] = useState<string>(initialPlan);
  const [lock30, setLock30] = useState<boolean>(initialLock);
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("+91");
  const [gstin, setGstin] = useState("");
  const [billingState, setBillingState] = useState("Assam");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activePlan = PLAN_OPTIONS.find((p) => p.id === selectedPlan) ?? PLAN_OPTIONS[0];
  const planBase = activePlan.price;
  const planGst = Math.round(planBase * 0.18 * 100) / 100;
  const lockBase = lock30 ? LOCK_ADDON : 0;
  const lockGst = Math.round(lockBase * 0.18 * 100) / 100;
  const grandTotal = planBase + planGst + lockBase + lockGst;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!acceptedTerms) return;
    setSubmitting(true);
    const mockRef = `SM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    router.push(`/order/${mockRef}?pin=${pin}&plan=${activePlan.name}&sites=${activePlan.sites}`);
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left column: Plan + Details */}
      <div className="lg:col-span-7 space-y-6">
        <section className="p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <p className="eyebrow">1. Select Plan</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PLAN_OPTIONS.map((p) => {
              const disabled = availableSites < p.sites;
              const isSelected = selectedPlan === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedPlan(p.id)}
                  className={`p-4 text-left border rounded-sm transition-colors ${
                    disabled
                      ? "opacity-40 cursor-not-allowed border-white/10 bg-obsidian/50"
                      : isSelected
                      ? "border-accent bg-navy-logo cursor-pointer"
                      : "border-white/15 bg-obsidian/70 hover:border-white/35 cursor-pointer"
                  }`}
                >
                  <p className="text-xs font-semibold text-ink">{p.name}</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-ink">
                    ₹{p.price.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-white/65 mt-1">
                    Max {p.sites} sites · {p.radius}
                  </p>
                </button>
              );
            })}
          </div>

          <label className="flex items-center justify-between gap-4 pt-4 border-t border-white/10 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-accent shrink-0" />
              <div>
                <p className="text-xs font-semibold text-ink">30-day exclusive lock (+₹299 + GST)</p>
                <p className="text-[11px] text-white/60">Default lock is 15 days. One-time payment, no auto-debit.</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={lock30}
              onChange={(e) => setLock30(e.target.checked)}
              className="w-4 h-4 accent-accent shrink-0"
            />
          </label>
        </section>

        <section className="p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <p className="eyebrow">2. Delivery & Billing Details</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-white/80">Pin Code *</label>
              <input
                required
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="781028"
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-white/80">WhatsApp Number *</label>
              <input
                required
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+919876543210"
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-white/80">Email Address (for sheet & GST invoice) *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-white/80">GSTIN (optional)</label>
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="18AAAAA0000A1Z5"
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-white/80">Billing State</label>
              <input
                value={billingState}
                onChange={(e) => setBillingState(e.target.value)}
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="pt-3 space-y-2.5 border-t border-white/10">
            <label className="flex items-start gap-2.5 text-xs text-white/80 cursor-pointer">
              <input
                required
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-accent"
              />
              <span>
                I understand sites are satellite-detected (~70% accuracy, not field-verified), each plan includes up to the stated maximum number of sites, and I agree to the{" "}
                <Link href="/terms" className="underline text-ink">Terms</Link>,{" "}
                <Link href="/privacy" className="underline text-ink">Privacy</Link>, and{" "}
                <Link href="/refund-policy" className="underline text-ink">Refund Policy</Link>.
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-white/65 cursor-pointer">
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(e) => setWhatsappOptIn(e.target.checked)}
                className="mt-0.5 accent-accent"
              />
              <span>Send me occasional WhatsApp updates on new active zones (optional).</span>
            </label>
          </div>
        </section>
      </div>

      {/* Right column: Order Summary */}
      <div className="lg:col-span-5">
        <div className="sticky top-8 p-6 bg-navy-logo border border-white/15 rounded-sm space-y-5">
          <p className="eyebrow">Order Summary</p>

          <div className="space-y-2.5 text-xs text-white/85">
            <div className="flex justify-between">
              <span>{activePlan.name} Plan (Max {activePlan.sites} sites)</span>
              <span>₹{planBase.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-white/60">
              <span>GST (18% on plan)</span>
              <span>₹{planGst.toFixed(2)}</span>
            </div>

            {lock30 && (
              <>
                <div className="flex justify-between pt-2 border-t border-white/10">
                  <span>30-Day Lock Add-on</span>
                  <span>₹{lockBase.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>GST (18% on lock)</span>
                  <span>₹{lockGst.toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          <div className="pt-4 border-t border-white/15 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-ink">Total Payable</span>
            <span className="font-display text-2xl font-extrabold text-ink">
              ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <button
            type="submit"
            disabled={!acceptedTerms || submitting}
            className="w-full h-12 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? "Creating order..." : "Pay with Razorpay"}
          </button>

          <p className="flex items-center gap-2 text-[11px] text-white/60">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
            Google Sheet + My Maps link delivered within 24 hours.
          </p>
        </div>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <main className="min-h-dvh bg-obsidian text-ink py-12 px-5">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="space-y-3">
          <span className="accent-rule" />
          <p className="eyebrow">Guest Checkout</p>
          <h1 className="font-display text-3xl md:text-4xl">
            <span className="font-light text-white/85">Lock your area. </span>
            <span className="font-extrabold text-ink">Get the sites.</span>
          </h1>
        </div>
        <Suspense fallback={<div className="text-xs text-white/60">Loading checkout...</div>}>
          <CheckoutForm />
        </Suspense>
      </div>
    </main>
  );
}