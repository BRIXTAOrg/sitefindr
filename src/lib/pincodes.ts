import { pgrst } from "@/lib/postgrest";

export type LivePincodeInfo = {
  pincode: string;
  areaName: string;
  activeCount: number;
  lastUpdatedAt: string | null;
  district: string | null;
};

type LivePincodeRow = {
  pincode: string;
  area_name: string;
  sellable_count: number;
  last_updated_at: string | null;
  district: string | null;
};

/**
 * Fetches live Guwahati pincodes with DB-grouped sellable counts via RPC.
 * Cacheable (GET + revalidate 300s). Returns [] on failure or during
 * secret-less Docker builds (no hardcoded fallbacks).
 */
export async function getLiveGuwahatiPincodes(): Promise<LivePincodeInfo[]> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return [];
  }

  try {
    const rows = await pgrst<LivePincodeRow[]>("rpc/get_live_pincode_counts", {
      method: "GET",
      next: { revalidate: 300 },
    });

    if (!Array.isArray(rows) || rows.length === 0) {
      return [];
    }

    return rows.map((row) => ({
      pincode: row.pincode.trim(),
      areaName: row.area_name,
      activeCount: Number(row.sellable_count) || 0,
      lastUpdatedAt: row.last_updated_at ?? null,
      district: null,
    }));
  } catch (err) {
    console.error("Failed to fetch live pincode counts:", err);
    return [];
  }
}

/**
 * Returns a formatted IST date string (e.g. "12 Dec 2026") for the most recent
 * approved site scan across live pincodes, or null if unavailable.
 */
export function getLatestUpdatedLabel(pincodes: LivePincodeInfo[]): string | null {
  let latestMs = 0;

  for (const pin of pincodes) {
    if (!pin.lastUpdatedAt) continue;
    const ms = Date.parse(pin.lastUpdatedAt);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
    }
  }

  if (latestMs === 0) return null;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(latestMs));
}