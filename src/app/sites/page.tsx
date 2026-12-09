import { ShieldAlert } from "lucide-react";
import PinForm from "@/components/commons/pinForm";
import SitesPreviewClient, { PreviewData } from "@/components/sites/SitesPreviewClient";
import NotifyForm from "@/components/sites/NotifyForm";
import { pgrst } from "@/lib/postgrest";

async function fetchPreview(pin: string): Promise<PreviewData | null> {
  try {
    return await pgrst<PreviewData>("rpc/get_preview_sites", {
      method: "POST",
      body: { p_pin: pin, p_radius_m: 1000, p_limit: 35 },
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
    <main className="min-h-dvh bg-obsidian text-ink pb-24 md:pb-16">
      <div className="max-w-6xl mx-auto px-5 pt-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/15 pb-8">
          <div className="space-y-3">
            <span className="accent-rule" />
            <p className="eyebrow">Satellite Site Preview</p>
            <h1 className="font-display text-3xl md:text-4xl tracking-tight">
              <span className="font-light text-white/85">Active sites in </span>
              <span className="font-extrabold text-ink">
                {validPin || "your area"}.
              </span>
            </h1>
            <p className="text-xs text-white/65 max-w-xl">
              Sites are detected from satellite imagery (~70% accuracy) and are not individually field-verified. Stages are estimated. Exact coordinates unlock after payment.
            </p>
          </div>
          <PinForm initialPin={validPin} />
        </div>

        {/* Uncovered or missing pin */}
        {!validPin || !preview?.is_live ? (
          <div className="p-8 bg-navy-logo border border-white/15 rounded-sm max-w-xl space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldAlert className="w-4 h-4 text-accent" />
              {validPin
                ? `Pin code ${validPin} is not live yet`
                : "Enter a pincode to preview"}
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              We are expanding pin-by-pin across Guwahati. Leave your WhatsApp number and we will message you as soon as this area goes live.
            </p>
            <NotifyForm pincode={validPin} />
          </div>
        ) : (
          <SitesPreviewClient pin={validPin} initialData={preview} />
        )}
      </div>
    </main>
  );
}