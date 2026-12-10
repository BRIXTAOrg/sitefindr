"use client";

import { useState, useRef, useEffect, FormEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Script from "next/script";
import Link from "next/link";
import { Lock, ShieldCheck, Info, AlertTriangle } from "lucide-react";

// Test
const PLAN_OPTIONS = [
  { id: "basic", name: "Basic", sites: 10, price: 1, radius: "1 km" }, 
  { id: "advanced", name: "Advanced", sites: 20, price: 1, radius: "1 km" },
  { id: "super", name: "Super", sites: 35, price: 2, radius: "3 km" },
] as const;
const LOCK_ADDON = 1;

// const PLAN_OPTIONS = [
//   { id: "basic", name: "Basic", sites: 10, price: 999, radius: "1 km" },
//   { id: "advanced", name: "Advanced", sites: 20, price: 1699, radius: "1 km" },
//   { id: "super", name: "Super", sites: 35, price: 2399, radius: "3 km" },
// ] as const;
//const LOCK_ADDON = 299;

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function CheckoutForm() {
  const params = useSearchParams();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const inFlightRef = useRef(false);
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialPin = params.get("pin") ?? "";
  const initialPlan = params.get("plan") ?? "basic";
  const initialLock = params.get("lock") === "30";
  const availableSites = Number(params.get("available") ?? "35");
  const latParam = params.get("lat");
  const lngParam = params.get("lng");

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
  const [error, setError] = useState("");
  const [fillWarning, setFillWarning] = useState(false);

  useEffect(() => {
    return () => {
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, []);

  const activePlan = PLAN_OPTIONS.find((p) => p.id === selectedPlan) ?? PLAN_OPTIONS[0];
  const planBase = activePlan.price;
  const planGst = Math.round(planBase * 0.18 * 100) / 100;
  const lockBase = lock30 ? LOCK_ADDON : 0;
  const lockGst = Math.round(lockBase * 0.18 * 100) / 100;
  const grandTotal = planBase + planGst + lockBase + lockGst;

  function handleTopMobileOrderClick() {
    const isFormReady =
      pin.trim().length === 6 &&
      whatsapp.replace(/\D/g, "").length >= 10 &&
      email.trim().includes("@") &&
      acceptedTerms;

    if (isFormReady) {
      formRef.current?.requestSubmit();
      return;
    }

    setFillWarning(true);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    warningTimerRef.current = setTimeout(() => {
      setFillWarning(false);
    }, 3000);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!acceptedTerms || inFlightRef.current) return;
    inFlightRef.current = true;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: activePlan.id,
          pincode: pin,
          lock30,
          email,
          whatsapp,
          gstin,
          billingState,
          acceptedTerms,
          whatsappOptIn,
          lat: latParam ? Number(latParam) : null,
          lng: lngParam ? Number(lngParam) : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create checkout order.");
        inFlightRef.current = false;
        setSubmitting(false);
        return;
      }

      if (!window.Razorpay) {
        setError("Payment script failed to load. Please refresh and try again.");
        inFlightRef.current = false;
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: "SiteFindr",
        description: `${activePlan.name} Plan (Max ${activePlan.sites} sites) — Pin ${pin}`,
        order_id: data.razorpayOrderId,
        prefill: { email, contact: whatsapp },
        notes: { order_ref: data.orderRef },
        theme: { color: "#082848" },
        handler: () => {
          router.push(`/order/${data.orderRef}`);
        },
        modal: {
          ondismiss: () => {
            inFlightRef.current = false;
            setSubmitting(false);
          },
        },
      });

      rzp.open();
    } catch {
      setError("Network error. Please try again.");
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      {/* Top on mobile (order-1), sticky right sidebar on desktop (lg:order-2 lg:col-span-5) */}
      <div className="order-1 lg:order-2 lg:col-span-5">
        <div className="lg:sticky lg:top-8 p-4 sm:p-6 bg-navy-logo border border-white/15 rounded-sm space-y-3.5 sm:space-y-5">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Order Summary</p>
            <span className="text-[11px] text-white/65">
              {activePlan.name} · {lock30 ? "30d" : "15d"} lock
            </span>
          </div>

          <div className="space-y-2 text-xs text-white/85">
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

          <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-ink">Total Payable</span>
            <span className="font-display text-xl sm:text-2xl font-extrabold text-ink">
              ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          {/* Mobile-only top Order Now button + 3s orange warning note */}
          <button
            type="button"
            onClick={handleTopMobileOrderClick}
            disabled={submitting}
            className="lg:hidden w-full h-11 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? "Opening Razorpay..." : "Order Now"}
          </button>

          {fillWarning && (
            <div
              role="alert"
              className="lg:hidden flex items-center gap-2 text-xs text-orange-200 bg-orange-500/15 border border-orange-400 px-3 py-2.5 rounded-sm"
            >
              <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0" />
              <span>Please fill the details and accept to terms to proceed.</span>
            </div>
          )}

          {/* Desktop submit button */}
          <button
            type="submit"
            disabled={!acceptedTerms || submitting}
            className="hidden lg:block w-full h-12 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? "Opening Razorpay..." : "Pay with Razorpay"}
          </button>

          <p className="flex items-center gap-2 text-[11px] text-white/60">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
            Google Sheet + My Maps link delivered within 24 hours.
          </p>
        </div>
      </div>

      {/* Below Order Summary on mobile (order-2), left column on desktop (lg:order-1 lg:col-span-7) */}
      <div className="order-2 lg:order-1 lg:col-span-7 space-y-4 sm:space-y-6">
        {/* Mobile: 30-day lock toggle only | Desktop: Plan selector + 30-day lock toggle */}
        <section className="p-4 sm:p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <div className="hidden lg:block space-y-4">
            <p className="eyebrow">1. Select Plan</p>
            <div className="grid grid-cols-3 gap-3">
              {PLAN_OPTIONS.map((p) => {
                const isSelected = selectedPlan === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlan(p.id)}
                    className={`p-4 text-left border rounded-sm transition-colors cursor-pointer ${
                      isSelected
                        ? "border-accent bg-navy-logo"
                        : "border-white/15 bg-obsidian/70 hover:border-white/35"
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

            {availableSites < activePlan.sites && (
              <p className="flex items-start gap-2 text-xs text-amber-200/90 bg-amber-400/10 border border-amber-400/25 p-3 rounded-sm">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Currently {availableSites} unlocked sites detected in this preview circle. Each plan delivers up to its maximum count based on local availability.
                </span>
              </p>
            )}
          </div>

          <label className="flex items-center justify-between gap-4 lg:pt-4 lg:border-t lg:border-white/10 cursor-pointer">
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

        {/* Form: Pin, WhatsApp, Email on mobile; GSTIN & Billing State desktop-only */}
        <section className="p-4 sm:p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <p className="eyebrow">
            <span className="lg:hidden">Delivery Details</span>
            <span className="hidden lg:inline">2. Delivery & Billing Details</span>
          </p>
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
            <div className="hidden lg:block space-y-1.5">
              <label className="text-xs text-white/80">GSTIN (optional)</label>
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="18AAAAA0000A1Z5"
                className="w-full h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-sm text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
            </div>
            <div className="hidden lg:block space-y-1.5">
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

          {/* Mobile submit CTA right below the form */}
          <div className="pt-2 lg:hidden space-y-2">
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={!acceptedTerms || submitting}
              className="w-full h-12 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting
                ? "Opening Razorpay..."
                : `Pay ₹${grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <main className="min-h-dvh bg-obsidian text-ink py-6 sm:py-12 px-4 sm:px-5">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8">
        <div className="space-y-2 sm:space-y-3">
          <span className="accent-rule" />
          <p className="eyebrow">Guest Checkout</p>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl">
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