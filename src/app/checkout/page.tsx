"use client";

import { useState, useRef, useEffect, FormEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Script from "next/script";
import Link from "next/link";
import { Lock, ShieldCheck, Info, MapPin, ChevronDown, ArrowRight } from "lucide-react";
import { CHECKOUT_PLANS, LOCK_30_ADDON, GST_RATE } from "@/lib/plans";
import { track } from "@/lib/analytics/track";
import { getAttribution } from "@/lib/analytics/attribution";

const GSTIN_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GSTIN_STATE_MAP: Record<string, string> = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory",
  "99": "Centre Jurisdiction",
};

type SuggestedPincode = {
  pincode: string;
  areaName: string;
  sellableCount: number;
};

/**
 * Cleans spaces, hyphens, parentheses, invisible autofill chars, leading 0s,
 * and accidental duplicate 91 prefixes into strict E.164 (e.g. +919876543210).
 */
function normalizeWhatsapp(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length === 13 && digits.startsWith("910")) return `+91${digits.slice(3)}`;
  if (digits.length === 14 && digits.startsWith("9191")) return `+91${digits.slice(4)}`;
  if (hasPlus) return `+${digits}`;
  return `+91${digits.replace(/^0+/, "")}`;
}

function isValidWhatsapp(raw: string): boolean {
  const normalized = normalizeWhatsapp(raw);
  if (normalized.startsWith("+91")) {
    return /^\+91[6-9][0-9]{9}$/.test(normalized);
  }
  return /^\+[1-9][0-9]{7,14}$/.test(normalized);
}

function setRazorpayModalOpen(open: boolean) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sitefindr:razorpay", { detail: { open } }));
  }
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on?: (event: string, callback: () => void) => void;
    };
  }
}

function CheckoutForm() {
  const params = useSearchParams();
  const router = useRouter();
  const inFlightRef = useRef(false);
  const openTrackedRef = useRef(false);

  const initialPinParam = (params.get("pin") ?? "").replace(/\D/g, "").slice(0, 6);
  const hasPrefilledPin = /^[0-9]{6}$/.test(initialPinParam);
  const rawPlan = (params.get("plan") ?? "basic").toLowerCase();
  const initialPlan = CHECKOUT_PLANS.some((p) => p.id === rawPlan) ? rawPlan : "basic";
  const initialLock = initialPlan !== "trial" && params.get("lock") === "30";
  const availableParam = params.get("available");
  const availableSites =
    availableParam !== null && availableParam !== "" && !Number.isNaN(Number(availableParam))
      ? Number(availableParam)
      : null;
  const latParam = params.get("lat");
  const lngParam = params.get("lng");

  const [pin, setPin] = useState(initialPinParam);
  const [selectedPlan, setSelectedPlan] = useState<string>(initialPlan);
  const [lock30, setLock30] = useState<boolean>(initialLock);
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [gstOpen, setGstOpen] = useState(false);
  const [gstin, setGstin] = useState("");
  const [billingState, setBillingState] = useState("Assam");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);

  const [touched, setTouched] = useState({
    pin: false,
    whatsapp: false,
    email: false,
    gstin: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [suggestedPin, setSuggestedPin] = useState<SuggestedPincode | null>(null);

  useEffect(() => {
    if (!openTrackedRef.current) {
      openTrackedRef.current = true;
      track("checkout_open", {
        ...(hasPrefilledPin ? { pin: initialPinParam } : {}),
        plan: initialPlan,
      });
    }
    return () => {
      setRazorpayModalOpen(false);
    };
  }, [hasPrefilledPin, initialPinParam, initialPlan]);

  const trialPlan = CHECKOUT_PLANS[0];
  const standardPlans = CHECKOUT_PLANS.slice(1);
  const activePlan =
    CHECKOUT_PLANS.find((p) => p.id === selectedPlan) ?? CHECKOUT_PLANS[1];
  const isTrial = activePlan.id === "trial";
  const effectiveLock30 = activePlan.allowLock30 && lock30;

  const planBase = activePlan.price;
  const planGst = Math.round(planBase * GST_RATE * 100) / 100;
  const lockBase = effectiveLock30 ? LOCK_30_ADDON : 0;
  const lockGst = Math.round(lockBase * GST_RATE * 100) / 100;
  const grandTotal = planBase + planGst + lockBase + lockGst;
  const formattedTotal = grandTotal.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  });

  // Inline validations
  const pinValid = /^[0-9]{6}$/.test(pin);
  const whatsappValid = isValidWhatsapp(whatsapp);
  const emailValid = EMAIL_REGEX.test(email.trim());
  const cleanGstin = gstin.trim().toUpperCase();
  const gstinValid =
    cleanGstin === "" ||
    (GSTIN_REGEX.test(cleanGstin) && Boolean(GSTIN_STATE_MAP[cleanGstin.slice(0, 2)]));

  const pinError = touched.pin && !pinValid ? "Enter a valid 6-digit pin code." : "";
  const whatsappError =
    touched.whatsapp && !whatsappValid
      ? "Enter a valid 10-digit WhatsApp mobile number."
      : "";
  const emailError =
    touched.email && !emailValid ? "Enter a valid email address." : "";
  const gstinError =
    touched.gstin && !gstinValid
      ? "Enter a valid 15-character GSTIN (e.g. 18AAAAA0000A1Z5)."
      : "";

  const isFormValid =
    pinValid && whatsappValid && emailValid && gstinValid && acceptedTerms;

  let disabledReason = "";
  if (!pinValid) disabledReason = "Enter a valid 6-digit pin code";
  else if (!whatsappValid) disabledReason = "Enter a valid WhatsApp number";
  else if (!emailValid) disabledReason = "Enter a valid email address";
  else if (!gstinValid) disabledReason = "Fix or clear your GSTIN";
  else if (!acceptedTerms) disabledReason = "Accept the terms checkbox to pay";

  function handleSelectPlan(planId: string) {
    setSelectedPlan(planId);
    if (planId === "trial") {
      setLock30(false);
      track("trial_click", { ...(pinValid ? { pin } : {}), plan: "trial" });
    }
    track("plan_change", { plan: planId });
    setError("");
    setSuggestedPin(null);
  }

  function handleGstinChange(raw: string) {
    const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
    setGstin(upper);
    const prefix = upper.slice(0, 2);
    if (prefix.length === 2 && GSTIN_STATE_MAP[prefix]) {
      setBillingState(GSTIN_STATE_MAP[prefix]);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ pin: true, whatsapp: true, email: true, gstin: true });
    if (!isFormValid || inFlightRef.current) return;

    inFlightRef.current = true;
    setSubmitting(true);
    setError("");
    setSuggestedPin(null);

    const normalizedContact = normalizeWhatsapp(whatsapp);
    const cleanEmail = email.trim().toLowerCase();

    track("checkout_submit", { pin, plan: activePlan.id });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: activePlan.id,
          pincode: pin,
          lock30: effectiveLock30,
          email: cleanEmail,
          whatsapp: normalizedContact,
          gstin: cleanGstin || undefined,
          billingState: billingState.trim() || "Assam",
          acceptedTerms,
          whatsappOptIn,
          lat: !isTrial && latParam ? Number(latParam) : null,
          lng: !isTrial && lngParam ? Number(lngParam) : null,
          attribution: getAttribution(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create checkout order.");
        if (data.suggestedPincode) {
          setSuggestedPin(data.suggestedPincode as SuggestedPincode);
        }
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
        description: isTrial
          ? `Trial Pack (1 qualified site) - Pin ${pin}`
          : `${activePlan.name} Plan (Max ${activePlan.sites} sites) - Pin ${pin}`,
        order_id: data.razorpayOrderId,
        prefill: {
          email: cleanEmail,
          contact: normalizedContact,
        },
        notes: { order_ref: data.orderRef },
        theme: { color: "#082848" },
        config: {
          display: {
            blocks: {
              upi: {
                name: "Pay via UPI",
                instruments: [{ method: "upi" }],
              },
            },
            sequence: ["block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler: () => {
          setRazorpayModalOpen(false);
          router.push(`/order/${data.orderRef}`);
        },
        modal: {
          ondismiss: () => {
            setRazorpayModalOpen(false);
            inFlightRef.current = false;
            setSubmitting(false);
          },
        },
      });

      rzp.on?.("payment.failed", () => {
        setRazorpayModalOpen(false);
        inFlightRef.current = false;
        setSubmitting(false);
      });

      track("razorpay_open", { pin, plan: activePlan.id });
      setRazorpayModalOpen(true);
      rzp.open();
    } catch {
      setRazorpayModalOpen(false);
      setError("Network error. Please try again.");
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8"
    >
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      {/* Left column (mobile first) */}
      <div className="lg:col-span-7 space-y-4 sm:space-y-6">
        {/* Pin Code Chip (or fallback input if no pin in URL) */}
        <section className="p-4 sm:p-5 bg-navy-primary border border-white/15 rounded-sm">
          {hasPrefilledPin ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-accent shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                    Selected pin code
                  </p>
                  <p className="font-display text-base font-extrabold text-ink tabular-nums">
                    {pin}
                  </p>
                </div>
              </div>
              <Link
                href={`/sites?pin=${pin}`}
                className="inline-flex items-center justify-center min-h-11 px-3.5 rounded-sm border border-white/20 text-xs font-semibold text-accent hover:bg-white/5 shrink-0"
              >
                Change
              </Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="checkout-pin" className="text-xs text-white/80">
                6-digit Pin Code *
              </label>
              <input
                id="checkout-pin"
                required
                inputMode="numeric"
                autoComplete="postal-code"
                enterKeyHint="next"
                maxLength={6}
                value={pin}
                onBlur={() => setTouched((t) => ({ ...t, pin: true }))}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setSuggestedPin(null);
                }}
                placeholder="781028"
                className="w-full h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
              {pinError && <p className="text-xs text-red-400">{pinError}</p>}
            </div>
          )}
        </section>

        {/* 1. Plan selector (Trial gold card first + 3 standard plans) + 30-day lock toggle */}
        <section className="p-4 sm:p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <div className="space-y-3">
            <p className="eyebrow">1. Select Plan</p>

            {/* First option: Gold Trial Pack */}
            <button
              type="button"
              onClick={() => handleSelectPlan(trialPlan.id)}
              aria-pressed={isTrial}
              className={`sm-trial-glow w-full p-3.5 sm:p-4 text-left rounded-sm border transition-colors cursor-pointer ${
                isTrial
                  ? "border-[#F5C542] bg-linear-to-br from-[#2B2108] via-[#1C1607] to-[#0D1622] ring-1 ring-[#F5C542]/70"
                  : "border-[#F5C542]/60 bg-linear-to-br from-[#201906]/90 via-[#151107]/90 to-[#0B121B]/90 hover:border-[#F5C542]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-sm bg-[#F5C542]/20 border border-[#F5C542]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F5C542]">
                  {isTrial ? "Selected · Trial pack" : "Trial pack"}
                </span>
                <span className="font-display text-lg sm:text-xl font-extrabold text-[#F5C542] tabular-nums">
                  ₹49 <span className="text-xs font-semibold text-white/70">+ GST</span>
                </span>
              </div>
              <p className="mt-1.5 font-display text-sm sm:text-base font-extrabold text-[#F5C542]">
                Try 1 qualified site for ₹49 + GST
              </p>
              <p className="mt-0.5 text-xs text-white/80 leading-relaxed">
                Same Google Sheet and My Maps delivery. One trial per WhatsApp number.
              </p>
            </button>

            {/* Standard packs */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {standardPlans.map((p) => {
                const isSelected = selectedPlan === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPlan(p.id)}
                    aria-pressed={isSelected}
                    className={`min-h-20 p-2.5 sm:p-4 text-left border rounded-sm transition-colors cursor-pointer ${
                      isSelected
                        ? "border-accent bg-navy-logo"
                        : "border-white/15 bg-obsidian/70 hover:border-white/35"
                    }`}
                  >
                    <p className="text-xs font-semibold text-ink">{p.name}</p>
                    <p className="mt-1 font-display text-base sm:text-xl font-extrabold text-ink tabular-nums">
                      ₹{p.price.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-white/65 mt-1 leading-tight">
                      Up to {p.sites} · {p.radius}
                    </p>
                  </button>
                );
              })}
            </div>

            {!isTrial && availableSites !== null && availableSites < activePlan.sites && (
              <p className="flex items-start gap-2 text-xs text-amber-200/90 bg-amber-400/10 border border-amber-400/25 p-3 rounded-sm">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Preview showed {availableSites} sites in your circle. Availability is checked live on the server at checkout; each plan delivers up to its maximum.
                </span>
              </p>
            )}
          </div>

          {activePlan.allowLock30 ? (
            <label className="flex items-center justify-between gap-4 pt-3 sm:pt-4 border-t border-white/10 min-h-11 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-accent shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-ink">
                    30-day exclusive lock (+₹{LOCK_30_ADDON} + GST)
                  </p>
                  <p className="text-[11px] text-white/60">
                    Default lock is 15 days. One-time payment, no auto-debit.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={lock30}
                onChange={(e) => {
                  setLock30(e.target.checked);
                  track("lock_toggle", { plan: activePlan.id });
                }}
                className="w-5 h-5 accent-accent shrink-0"
              />
            </label>
          ) : (
            <div className="flex items-center gap-2.5 pt-3 sm:pt-4 border-t border-white/10 text-xs text-white/65">
              <Lock className="w-4 h-4 text-[#F5C542] shrink-0" />
              <span>
                Includes a 15-day exclusive lock on your trial site. The 30-day lock add-on is available on Basic, Advanced, and Super plans.
              </span>
            </div>
          )}
        </section>

        {/* 2. Delivery & Billing Details */}
        <section className="p-4 sm:p-6 bg-navy-primary border border-white/15 rounded-sm space-y-4">
          <p className="eyebrow">2. Delivery Details</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="checkout-whatsapp" className="text-xs text-white/80">
                WhatsApp Number *
              </label>
              <div className="flex items-center bg-obsidian border border-white/20 rounded-sm focus-within:border-accent">
                <span className="pl-3 pr-2 text-sm font-medium text-white/55 select-none shrink-0">
                  +91
                </span>
                <input
                  id="checkout-whatsapp"
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  value={whatsapp}
                  onBlur={() => setTouched((t) => ({ ...t, whatsapp: true }))}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full h-11 min-h-11 pr-3.5 bg-transparent text-base text-ink placeholder:text-white/35 focus:outline-none"
                />
              </div>
              {whatsappError && <p className="text-xs text-red-400">{whatsappError}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-email" className="text-xs text-white/80">
                Email Address (sheet & GST invoice) *
              </label>
              <input
                id="checkout-email"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                enterKeyHint="done"
                value={email}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink placeholder:text-white/35 focus:outline-none focus:border-accent"
              />
              {emailError && <p className="text-xs text-red-400">{emailError}</p>}
            </div>
          </div>

          {/* Collapsible optional GSTIN */}
          <div className="border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setGstOpen((v) => !v)}
              aria-expanded={gstOpen}
              className="w-full min-h-11 flex items-center justify-between gap-2 text-left text-xs font-semibold text-white/85 hover:text-ink cursor-pointer"
            >
              <span>Have a GSTIN? Add it for input tax credit</span>
              <ChevronDown
                className={`w-4 h-4 text-accent transition-transform shrink-0 ${
                  gstOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {gstOpen && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-gstin" className="text-xs text-white/80">
                    GSTIN (optional)
                  </label>
                  <input
                    id="checkout-gstin"
                    type="text"
                    autoCapitalize="characters"
                    enterKeyHint="done"
                    maxLength={15}
                    value={gstin}
                    onBlur={() => setTouched((t) => ({ ...t, gstin: true }))}
                    onChange={(e) => handleGstinChange(e.target.value)}
                    placeholder="18AAAAA0000A1Z5"
                    className="w-full h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink placeholder:text-white/35 focus:outline-none focus:border-accent uppercase"
                  />
                  {gstinError && <p className="text-xs text-red-400">{gstinError}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="checkout-state" className="text-xs text-white/80">
                    Billing State
                  </label>
                  <input
                    id="checkout-state"
                    type="text"
                    value={billingState}
                    onChange={(e) => setBillingState(e.target.value)}
                    className="w-full h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Consents */}
          <div className="pt-3 space-y-3 border-t border-white/10">
            <label className="flex items-start gap-3 text-xs text-white/85 cursor-pointer py-1">
              <input
                required
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 w-5 h-5 accent-accent shrink-0"
              />
              <span className="leading-relaxed">
                Sites are satellite-detected (about 70% accuracy), not field-verified. I agree to the{" "}
                <Link href="/terms" className="underline text-ink">Terms</Link>,{" "}
                <Link href="/privacy" className="underline text-ink">Privacy Policy</Link> and{" "}
                <Link href="/refund-policy" className="underline text-ink">Refund Policy</Link>.
              </span>
            </label>

            <label className="flex items-start gap-3 text-xs text-white/65 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(e) => setWhatsappOptIn(e.target.checked)}
                className="mt-0.5 w-5 h-5 accent-accent shrink-0"
              />
              <span className="leading-relaxed">
                Send me occasional WhatsApp updates on new active zones (optional).
              </span>
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-red-300 bg-red-500/10 border border-red-400/35 p-3.5 rounded-sm space-y-2.5"
            >
              <p>{error}</p>
              {suggestedPin && (
                <Link
                  href={`/checkout?pin=${suggestedPin.pincode}&plan=${activePlan.id}`}
                  onClick={() => {
                    setPin(suggestedPin.pincode);
                    setError("");
                    setSuggestedPin(null);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-sm bg-accent text-obsidian font-bold text-xs hover:bg-accent/90"
                >
                  Switch to {suggestedPin.pincode} ({suggestedPin.areaName})
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Right column: Order Summary (desktop sidebar + inline breakdown on mobile) */}
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-20 p-4 sm:p-6 bg-navy-logo border border-white/15 rounded-sm space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">Order Summary</p>
            <span className="text-[11px] font-semibold text-accent">
              {activePlan.name} · {effectiveLock30 ? "30d" : "15d"} lock
            </span>
          </div>

          <div className="space-y-2 text-xs text-white/85 tabular-nums">
            <div className="flex justify-between">
              <span>
                {isTrial
                  ? "Trial Pack (1 qualified site)"
                  : `${activePlan.name} Plan (Up to ${activePlan.sites} sites)`}
              </span>
              <span>₹{planBase.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-white/60">
              <span>GST (18% on plan)</span>
              <span>₹{planGst.toFixed(2)}</span>
            </div>

            {effectiveLock30 && (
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
            <span className="text-sm font-semibold text-ink">Total Payable (incl. GST)</span>
            <span className="font-display text-xl sm:text-2xl font-extrabold text-ink tabular-nums">
              ₹{formattedTotal}
            </span>
          </div>

          {/* Desktop Pay Button */}
          <div className="hidden lg:block space-y-2">
            <button
              type="submit"
              disabled={!isFormValid || submitting}
              className="w-full min-h-12 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting ? "Opening Razorpay..." : `Pay ₹${formattedTotal}`}
            </button>
            {!isFormValid && (
              <p className="text-[11px] text-amber-200/85 text-center">{disabledReason}</p>
            )}
            <p className="text-[11px] text-white/60 text-center">
              Missing sites are refunded.{" "}
              <Link href="/refund-policy" className="underline text-white/80 hover:text-ink">
                See Refund Policy
              </Link>
              .
            </p>
          </div>

          <p className="flex items-center gap-2 text-[11px] text-white/65">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
            {isTrial
              ? "Your qualified site is selected by the server, locked for 15 days on payment, and delivered within 24 hours."
              : "Sites are held while you pay, locked on payment, and delivered within 24 hours."}
          </p>
        </div>
      </div>

      {/* Single sticky bottom pay bar on mobile */}
      <div className="fixed bottom-0 inset-x-0 lg:hidden bg-obsidian/95 backdrop-blur border-t border-white/15 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-white/60 leading-tight">Total incl. GST</p>
            <p className="font-display text-lg font-extrabold text-ink tabular-nums">
              ₹{formattedTotal}
            </p>
          </div>
          <button
            type="submit"
            disabled={!isFormValid || submitting}
            className="min-h-11 px-5 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-40 rounded-sm text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            {submitting ? "Opening..." : `Pay ₹${formattedTotal}`}
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-amber-200/85 truncate">
            {!isFormValid ? disabledReason : "Ready to pay"}
          </span>
          <Link href="/refund-policy" className="underline text-white/65 shrink-0">
            Missing sites are refunded
          </Link>
        </div>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <main
      data-clarity-mask="True"
      className="min-h-dvh bg-obsidian text-ink pt-6 pb-32 sm:py-12 lg:pb-12 px-4 sm:px-5"
    >
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8">
        <div className="space-y-2 sm:space-y-3">
          <span className="accent-rule" />
          <p className="eyebrow">Guest Checkout</p>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl">
            <span className="font-light text-white/85">Lock your sites. </span>
            <span className="font-extrabold text-ink">Get the list.</span>
          </h1>
        </div>
        <Suspense fallback={<div className="text-xs text-white/60">Loading checkout...</div>}>
          <CheckoutForm />
        </Suspense>
      </div>
    </main>
  );
}