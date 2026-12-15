import type { Metadata } from "next";
import { pgrst } from "@/lib/postgrest";
import ZeroViewClient, { type ZeroPreviewSite } from "./ZeroViewClient";

export const revalidate = 300;

const DEFAULT_PIN = "781028";
const DEFAULT_AREA = "Beltola";

export const metadata: Metadata = {
  title: "Get Active Construction Site in Beltola (781028) at ₹49 + GST | SiteFindr",
  description:
    "Unlock 1 satellite-detected construction site in Beltola (781028) for ₹49 + GST. Exact Google Maps pin, build stage, and 15-day exclusive lock.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "Get Active Construction Site in Beltola (781028) at ₹49 + GST",
    description:
      "Unlock 1 qualified site in Guwahati (781028) with exact Maps pin, build stage & 15-day exclusive lock.",
    url: "https://sitefindr.dulfercement.co.in/zero-view",
    siteName: "SiteFindr",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Get Active Construction Site in Beltola (781028) at ₹49 + GST",
    description:
      "Unlock 1 qualified site in Guwahati (781028) with exact Maps pin, build stage & 15-day exclusive lock.",
  },
};

type PincodeRow = {
  pincode: string;
  area_name: string;
};

type SitePreviewRow = {
  stage: string;
  field_checked: boolean;
  detected_at: string | null;
  window_ends_at: string | null;
};

const STAGE_LABELS: Record<string, string> = {
  groundwork: "Groundwork",
  structure_rising: "Structure rising",
  structure_standing: "Structure standing",
};

function formatWindowLabel(windowEndsAt: string | null): string {
  if (!windowEndsAt) return "Window: 1–3 months";
  const diffDays = Math.ceil(
    (new Date(windowEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  return diffDays > 120 ? "Window: 6+ months" : "Window: 1–3 months";
}

function formatDaysAgo(detectedAt: string | null): number | null {
  if (!detectedAt) return null;
  const days = Math.floor(
    (Date.now() - new Date(detectedAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  return days >= 0 ? days : null;
}

export default async function AdViewPage({
  searchParams,
}: {
  searchParams: Promise<{ pin?: string }>;
}) {
  const sp = await searchParams;
  const rawPin = (sp.pin ?? "").replace(/\D/g, "");
  const pincode = /^[0-9]{6}$/.test(rawPin) ? rawPin : DEFAULT_PIN;

  let areaName = pincode === DEFAULT_PIN ? DEFAULT_AREA : `Pin ${pincode}`;
  let availableCount = 0;
  let previewSites: ZeroPreviewSite[] = [];

  try {
    const [pinRows, siteRows] = await Promise.all([
      pgrst<PincodeRow[]>(
        `pincodes?select=pincode,area_name&pincode=eq.${pincode}&is_live=eq.true&limit=1`,
        { method: "GET" }
      ),
      pgrst<SitePreviewRow[]>(
        `site_data?select=stage,field_checked,detected_at,window_ends_at&pincode=eq.${pincode}&review=eq.approved&availability=eq.available&order=field_checked.desc,site_id.asc&limit=500`,
        { method: "GET" }
      ),
    ]);

    if (pinRows[0]?.area_name) {
      areaName = pinRows[0].area_name;
    }

    availableCount = siteRows.length;
    previewSites = siteRows.slice(0, 5).map((row, idx) => ({
      id: idx + 1,
      stageLabel: STAGE_LABELS[row.stage] ?? "Active construction",
      fieldChecked: Boolean(row.field_checked),
      detectedDaysAgo: formatDaysAgo(row.detected_at),
      windowLabel: formatWindowLabel(row.window_ends_at),
    }));
  } catch {
    // Render cleanly even if DB fetch is temporarily unavailable
  }

  return (
    <ZeroViewClient
      pincode={pincode}
      areaName={areaName}
      availableCount={availableCount}
      previewSites={previewSites}
    />
  );
}