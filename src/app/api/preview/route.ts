import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";

// Simple in-memory IP rate limiter (30 requests / minute)
const hits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

type RawPreviewRpc = {
  is_live: boolean;
  area_name: string | null;
  centre_lat: number | null;
  centre_lng: number | null;
  available_count: number;
  rounded_count: string;
  sites: unknown[];
};

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const pin = (searchParams.get("pin") || "").trim();
  if (!/^[0-9]{6}$/.test(pin)) {
    return NextResponse.json({ error: "Invalid pin code" }, { status: 400 });
  }

  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const radiusParam = Number(searchParams.get("radius") || "1000");

  const p_lat = latParam !== null && !Number.isNaN(Number(latParam)) ? Number(latParam) : null;
  const p_lng = lngParam !== null && !Number.isNaN(Number(lngParam)) ? Number(lngParam) : null;
  const p_radius_m = radiusParam === 3000 ? 3000 : 1000;

  try {
    const [preview, pinTotal, recentLockCount] = await Promise.all([
      pgrst<RawPreviewRpc>("rpc/get_preview_sites", {
        method: "POST",
        body: { p_pin: pin, p_lat, p_lng, p_radius_m, p_limit: 35 },
      }),
      pgrst<number>(`rpc/get_pin_sellable_count?p_pin=${encodeURIComponent(pin)}`, {
        method: "GET",
      }).catch(() => null),
      pgrst<number>(`rpc/get_recent_lock_count?p_pin=${encodeURIComponent(pin)}`, {
        method: "GET",
      }).catch(() => 0),
    ]);

    const radiusCount = Number(preview.available_count) || 0;

    return NextResponse.json({
      ...preview,
      pin_total: pinTotal !== null ? Number(pinTotal) || 0 : radiusCount,
      radius_count: radiusCount,
      recent_lock_count: Number(recentLockCount) || 0,
    });
  } catch (err) {
    console.error("Preview API error:", err);
    return NextResponse.json({ error: "Failed to load preview" }, { status: 500 });
  }
}