import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import PinForm from "@/components/commons/pinForm";
import SitesPreviewClient, { PreviewData } from "@/components/sites/SitesPreviewClient";
import NotifyForm from "@/components/sites/NotifyForm";
import { pgrst } from "@/lib/postgrest";
import { getLiveGuwahatiPincodes } from "@/lib/pincodes";

type RawPreviewRpc = Omit<PreviewData, "pin_total" | "radius_count" | "recent_lock_count">;

async function fetchPreview(pin: string): Promise<PreviewData | null> {
  try {
    const [preview, pinTotal, recentLockCount] = await Promise.all([
      pgrst<RawPreviewRpc>("rpc/get_preview_sites", {
        method: "POST",
        body: { p_pin: pin, p_radius_m: 1000, p_limit: 35 },
      }),
      pgrst<number>(`rpc/get_pin_sellable_count?p_pin=${encodeURIComponent(pin)}`, {
        method: "GET",
      }).catch(() => null),
      pgrst<number>(`rpc/get_recent_lock_count?p_pin=${encodeURIComponent(pin)}`, {
        method: "GET",
      }).catch(() => 0),
    ]);

    const radiusCount = Number(preview.available_count) || 0;

    return {
      ...preview,
      pin_total: pinTotal !== null ? Number(pinTotal) || 0 : radiusCount,
      radius_count: radiusCount,
      recent_lock_count: Number(recentLockCount) || 0,
    };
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
  const [preview, livePincodes] = await Promise.all([
    validPin ? fetchPreview(validPin) : Promise.resolve(null),
    getLiveGuwahatiPincodes(),
  ]);

  return (
    <main className="min-h-dvh bg-obsidian text-ink pb-28 md:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-5 pt-6 sm:pt-10 space-y-5 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 border-b border-white/15 pb-5 sm:pb-8">
          <div className="space-y-2 sm:space-y-3">
            <span className="accent-rule" />
            <p className="eyebrow">Satellite Site Preview</p>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight">
              <span className="font-light text-white/85">Active sites in </span>
              <span className="font-extrabold text-ink">
                {validPin || "your area"}.
              </span>
            </h1>
            <p className="text-xs text-white/65 max-w-xl leading-relaxed">
              Satellite-detected (~70% accuracy, not individually verified). Stages are estimates. Your Google Sheet and Google My Maps link arrive within 24 hours of payment.
            </p>
          </div>
          <PinForm initialPin={validPin} />
        </div>

        {/* One-tap Guwahati live pin switcher (hidden if unavailable) */}
        {livePincodes.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
            <span className="text-[11px] font-semibold text-white/55 shrink-0">Live pins:</span>
            {livePincodes.map((p) => {
              const active = p.pincode === validPin;
              return (
                <Link
                  key={p.pincode}
                  href={`/sites?pin=${p.pincode}`}
                  className={`shrink-0 inline-flex items-center min-h-11 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "border-accent bg-accent text-obsidian"
                      : "border-white/15 bg-navy-logo text-white/80 hover:border-white/35"
                  }`}
                >
                  {p.pincode} · {p.areaName.split("/")[0].trim()} · {p.activeCount} sites in this pin code
                </Link>
              );
            })}
          </div>
        )}

        {/* Uncovered or missing pin */}
        {!validPin || !preview?.is_live ? (
          <div className="p-5 sm:p-8 bg-navy-logo border border-white/15 rounded-sm max-w-xl space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldAlert className="w-4 h-4 text-accent shrink-0" />
              <span>
                {validPin
                  ? `Pin code ${validPin} is not live yet`
                  : "Enter a 6-digit pin code above to inspect sites"}
              </span>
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