import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pincode = String(body.pincode || "").trim();
    const rawWa = String(body.whatsapp || "").replace(/\s+/g, "");
    const whatsapp = rawWa.startsWith("+") ? rawWa : `+91${rawWa.replace(/^0+/, "")}`;

    if (!/^[0-9]{6}$/.test(pincode)) {
      return NextResponse.json({ error: "Enter a valid 6-digit pin code." }, { status: 400 });
    }
    if (!/^\+[0-9]{8,15}$/.test(whatsapp)) {
      return NextResponse.json({ error: "Enter a valid WhatsApp number." }, { status: 400 });
    }

    await pgrst("notify_requests?on_conflict=pincode,whatsapp", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: { pincode, whatsapp },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Notify API error:", err);
    return NextResponse.json({ error: "Could not save request." }, { status: 500 });
  }
}