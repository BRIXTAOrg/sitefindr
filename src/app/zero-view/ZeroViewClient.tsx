"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  MapPin,
  ShieldCheck,
  X,
  Home,
  Sparkles,
} from "lucide-react";
import { track } from "@/lib/analytics/track";
import { getAttribution } from "@/lib/analytics/attribution";

export type ZeroPreviewSite = {
  id: number;
  stageLabel: string;
  fieldChecked: boolean;
  detectedDaysAgo: number | null;
  windowLabel: string;
};

type Props = {
  pincode: string;
  areaName: string;
  availableCount: number;
  previewSites: ZeroPreviewSite[];
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on?: (event: string, callback: () => void) => void;
    };
  }
}

export default function ZeroViewClient({
  pincode,
  areaName,
  availableCount,
  previewSites,
}: Props) {
  const router = useRouter();
  const inFlightRef = useRef(false);
  const viewTrackedRef = useRef(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [touched, setTouched] = useState({ whatsapp: false, email: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!viewTrackedRef.current) {
      viewTrackedRef.current = true;
      track("preview_view", { pin: pincode, plan: "trial" });
    }
  }, [pincode]);

  const whatsappValid = isValidWhatsapp(whatsapp);
  const emailValid = EMAIL_REGEX.test(email.trim());
  const isFormValid = whatsappValid && emailValid && acceptedTerms;

  function openLeadModal() {
    setError("");
    setModalOpen(true);
    track("trial_click", { pin: pincode, plan: "trial" });
    track("checkout_open", { pin: pincode, plan: "trial" });
  }

  async function handleContinue(e: FormEvent) {
    e.preventDefault();
    setTouched({ whatsapp: true, email: true });
    if (!isFormValid || inFlightRef.current) return;

    inFlightRef.current = true;
    setSubmitting(true);
    setError("");

    const normalizedContact = normalizeWhatsapp(whatsapp);
    const cleanEmail = email.trim().toLowerCase();

    track("checkout_submit", { pin: pincode, plan: "trial" });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: "trial",
          pincode,
          lock30: false,
          email: cleanEmail,
          whatsapp: normalizedContact,
          billingState: "Assam",
          acceptedTerms: true,
          whatsappOptIn: true,
          attribution: getAttribution(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start checkout. Please try again.");
        inFlightRef.current = false;
        setSubmitting(false);
        return;
      }

      if (!window.Razorpay) {
        setError("Payment gateway is still loading. Tap Continue again.");
        inFlightRef.current = false;
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: "SiteFindr",
        description: `Trial Pack (1 qualified site) - Pin ${pincode}`,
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
          setModalOpen(false);
          router.push(`/order/${data.orderRef}`);
        },
        modal: {
          ondismiss: () => {
            inFlightRef.current = false;
            setSubmitting(false);
          },
        },
      });

      rzp.on?.("payment.failed", () => {
        inFlightRef.current = false;
        setSubmitting(false);
      });

      track("razorpay_open", { pin: pincode, plan: "trial" });
      setModalOpen(false);
      rzp.open();
    } catch {
      setError("Network error. Please check your connection and try again.");
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh bg-obsidian text-ink px-4 pt-6 pb-12 sm:pt-10">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <div className="max-w-lg mx-auto space-y-6">
        {/* Minimal brand + live locality badge */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-lg font-extrabold tracking-tight text-ink">
            SiteFindr
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#F5C542]/45 bg-[#201906] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F5C542] tabular-nums">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            {areaName} · {pincode}
          </span>
        </div>

        {/* Primary Ad Offer Hero */}
        <section className="rounded-sm border border-[#F5C542]/70 bg-linear-to-br from-[#2B2108] via-[#151209] to-[#0B1624] p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-sm bg-[#F5C542]/20 border border-[#F5C542]/50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C542]">
              <Sparkles className="w-3 h-3" />
              Trial Offer · 15-Day Lock
            </span>
            {availableCount > 0 && (
              <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                {availableCount} sites in {pincode}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-ink">
              Get active construction site info in {areaName} at{" "}
              <span className="text-[#F5C542]">₹49</span>
              <span className="text-sm font-semibold text-white/70"> + GST</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Unlock 1 qualified site in pin code <strong className="text-ink">{pincode}</strong>{" "}
              with exact Google Maps pin, estimated build stage, and 15-day exclusive lock so other dealers cannot buy it.
            </p>
          </div>

          {/* Primary In-Your-Face CTA */}
          <button
            type="button"
            onClick={openLeadModal}
            className="w-full min-h-13 px-5 rounded-sm bg-[#F5C542] hover:bg-[#ffd257] active:scale-[0.99] text-navy-primary font-display text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
          >
            Get Site — ₹49 + GST
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/65 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F5C542] shrink-0" />
            Delivered on WhatsApp & Email (Google Sheet + My Maps)
          </p>
        </section>

        {/* Locked Site Preview (max 5 sites, total count in area only) */}
        {previewSites.length > 0 && (
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/65">
                  Locked Site Preview
                </p>
                <p className="text-xs text-white/75 tabular-nums">
                  {availableCount} available sites in pin code {pincode}
                </p>
              </div>
              <button
                type="button"
                onClick={openLeadModal}
                className="min-h-9 px-3 rounded-sm bg-ink text-navy-primary hover:bg-white/90 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                Unlock 1 site
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {previewSites.map((site) => (
                <div
                  key={site.id}
                  onClick={openLeadModal}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openLeadModal();
                    }
                  }}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-sm border border-white/15 bg-navy-primary/90 hover:border-[#F5C542]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-sm border border-white/15 bg-obsidian/70 flex items-center justify-center shrink-0 mt-0.5">
                      <Lock className="w-4 h-4 text-accent" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-sm font-extrabold text-ink">
                          Site {site.id}
                        </span>
                        <span className="text-xs text-white/60">· Pin {pincode}</span>
                        {site.fieldChecked && (
                          <span className="rounded-sm border border-accent/45 bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                            Field-checked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/80">
                        Estimated stage: <span className="text-white/95">{site.stageLabel}</span>
                      </p>
                      <p className="text-[11px] text-white/50 truncate">
                        {site.detectedDaysAgo !== null
                          ? `Detected ${site.detectedDaysAgo} days ago · `
                          : ""}
                        Exact pin hidden until delivery
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-sm border px-2 py-1 text-[10px] font-semibold ${
                      site.windowLabel.includes("6+")
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                        : "border-amber-400/40 bg-amber-400/10 text-amber-300"
                    }`}
                  >
                    {site.windowLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Below-the-fold legal links + Home button at the very bottom */}
        <div className="pt-6 border-t border-white/10 space-y-4 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/55">
            <Link href="/terms" className="underline hover:text-ink">
              Terms
            </Link>
            <Link href="/privacy" className="underline hover:text-ink">
              Privacy Policy
            </Link>
            <Link href="/refund-policy" className="underline hover:text-ink">
              Refund Policy
            </Link>
          </div>

          <div>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-5 rounded-sm border border-white/20 text-xs font-semibold text-white/80 hover:text-ink hover:bg-white/10 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </Link>
          </div>
        </div>
      </div>

      {/* Lead Capture Modal -> Direct Razorpay */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ad-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-lg sm:rounded-sm border border-white/20 bg-navy-logo p-5 sm:p-6 space-y-4 shadow-2xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5C542]">
                  Trial Pack · Pin {pincode} ({areaName})
                </p>
                <h2
                  id="ad-modal-title"
                  className="mt-0.5 font-display text-lg font-extrabold text-ink"
                >
                  Where should we send your site?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setModalOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-sm border border-white/15 inline-flex items-center justify-center text-white/70 hover:text-ink cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleContinue} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="ad-whatsapp" className="text-xs font-medium text-white/85">
                  WhatsApp Number *
                </label>
                <div className="flex items-center bg-obsidian border border-white/25 rounded-sm focus-within:border-[#F5C542]">
                  <span className="pl-3 pr-2 text-sm font-medium text-white/55 select-none">
                    +91
                  </span>
                  <input
                    id="ad-whatsapp"
                    autoFocus
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={whatsapp}
                    onBlur={() => setTouched((t) => ({ ...t, whatsapp: true }))}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="98765 43210"
                    className="w-full h-11 pr-3 bg-transparent text-base text-ink placeholder:text-white/35 focus:outline-none"
                  />
                </div>
                {touched.whatsapp && !whatsappValid && (
                  <p className="text-xs text-red-400">
                    Enter a valid 10-digit WhatsApp mobile number.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="ad-email" className="text-xs font-medium text-white/85">
                  Email Address (for Google Sheet & GST invoice) *
                </label>
                <input
                  id="ad-email"
                  required
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="done"
                  value={email}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full h-11 px-3 bg-obsidian border border-white/25 rounded-sm text-base text-ink placeholder:text-white/35 focus:outline-none focus:border-[#F5C542]"
                />
                {touched.email && !emailValid && (
                  <p className="text-xs text-red-400">Enter a valid email address.</p>
                )}
              </div>

              <label className="flex items-start gap-2.5 text-[11px] text-white/75 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#F5C542] shrink-0"
                />
                <span className="leading-relaxed">
                  Sites are satellite-detected (~70% accuracy). I agree to the{" "}
                  <Link href="/terms" className="underline text-ink">
                    Terms
                  </Link>
                  ,{" "}
                  <Link href="/privacy" className="underline text-ink">
                    Privacy Policy
                  </Link>{" "}
                  &{" "}
                  <Link href="/refund-policy" className="underline text-ink">
                    Refund Policy
                  </Link>
                  .
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="text-xs text-red-300 bg-red-500/15 border border-red-400/35 p-3 rounded-sm"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!isFormValid || submitting}
                className="w-full min-h-12 px-5 rounded-sm bg-[#F5C542] hover:bg-[#ffd257] disabled:opacity-45 text-navy-primary font-display text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? "Opening Razorpay..." : "Continue to Pay ₹57.82 (incl. GST)"}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}