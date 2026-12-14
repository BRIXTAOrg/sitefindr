import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import {
  getOrdersByHourReport,
  getCampaignReport,
  getPlanPinReport,
} from "../src/lib/analytics/reports";

// Load .env.local first (Next.js convention), then fallback to .env
for (const file of [".env.local", ".env"]) {
  const fullPath = path.join(process.cwd(), file);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath });
  }
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function main() {
  const daysArg = Number(process.argv[2] ?? "30");
  const days = Number.isFinite(daysArg) && daysArg > 0 ? Math.floor(daysArg) : 30;

  const [byHour, campaigns, planPin] = await Promise.all([
    getOrdersByHourReport(),
    getCampaignReport(days),
    getPlanPinReport(days),
  ]);

  console.log("\n=== 1. Orders by Weekday & Hour (IST) ===");
  console.table(
    byHour.map((row) => ({
      day: WEEKDAYS[row.dow] ?? String(row.dow),
      hour_ist: `${String(row.hour).padStart(2, "0")}:00`,
      checkouts: row.checkouts,
      paid: row.paid,
    }))
  );

  console.log(`\n=== 2. Campaign Performance (Last ${days} Days) ===`);
  console.table(
    campaigns.map((row) => ({
      utm_source: row.utm_source,
      utm_medium: row.utm_medium,
      utm_campaign: row.utm_campaign,
      checkouts: row.checkouts,
      paid: row.paid,
      paid_pct: row.paid_pct !== null ? `${row.paid_pct}%` : "0.0%",
      revenue_inr: `₹${(Number(row.revenue_paise) / 100).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
      })}`,
    }))
  );

  console.log(`\n=== 3. Plans & Pin Codes (Last ${days} Days) ===`);
  console.table(planPin);
}

main().catch((err) => {
  console.error("Report failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});