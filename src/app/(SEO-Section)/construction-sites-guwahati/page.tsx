import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, MapPin, Radar } from "lucide-react";
import { getLiveGuwahatiPincodes, getLatestUpdatedLabel } from "@/lib/pincodes";
import { pgrst } from "@/lib/postgrest";
import PinForm from "@/components/commons/pinForm";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Construction Sites in Guwahati & Assam (Live Pin Code Directory)",
  description:
    "Explore ongoing construction sites in Guwahati, Assam across Beltola, Kahilipara, Dispur, Six Mile, Hengrabari, Odalbakra, and Panjabari with live satellite counts.",
  keywords: [
    "construction sites in Guwahati",
    "ongoing construction in Guwahati",
    "major construction areas in Guwahati",
    "upcoming construction projects in Guwahati",
    "construction news in Assam",
    "latest construction in my area Guwahati",
    "building construction projects Assam",
  ],
  alternates: {
    canonical: "/construction-sites-guwahati",
  },
};

type StageCountRow = {
  stage: string;
  field_checked: boolean;
};

export default async function ConstructionSitesGuwahatiPage() {
  const livePincodes = await getLiveGuwahatiPincodes();
  const totalSites = livePincodes.reduce((sum, p) => sum + p.activeCount, 0);
  const updatedLabel = getLatestUpdatedLabel(livePincodes) ?? "recently";

  let groundworkCount = 0;
  let risingCount = 0;
  let standingCount = 0;
  let fieldCheckedCount = 0;

  try {
    const rows = await pgrst<StageCountRow[]>(
      "site_data?select=stage,field_checked&review=eq.approved&availability=eq.available&limit=5000",
      { method: "GET" }
    );
    for (const r of rows) {
      if (r.stage === "groundwork") groundworkCount++;
      else if (r.stage === "structure_rising") risingCount++;
      else if (r.stage === "structure_standing") standingCount++;
      if (r.field_checked) fieldCheckedCount++;
    }
  } catch {
    // Fallback gracefully if aggregate read fails
  }

  const faqs = [
    {
      q: "Which areas in Guwahati currently have the most active construction sites?",
      a:
        livePincodes.length > 0
          ? `Based on satellite scan data updated ${updatedLabel}, the highest concentration of active construction sites in Guwahati is in ${livePincodes
              .slice(0, 4)
              .map((p) => `${p.areaName} (${p.pincode}: ${p.activeCount} sites)`)
              .join(", ")}.`
          : "Beltola (781028), Kahilipara (781019), Hengrabari (781036), Odalbakra (781034), and Dispur (781006) consistently show the highest concentration of ongoing building activity in Guwahati.",
    },
    {
      q: "How does SiteFindr detect ongoing construction projects in Guwahati and Assam?",
      a: "SiteFindr analyzes multi-date high-resolution satellite imagery across Guwahati pin codes to identify earthwork, foundation excavation, rising RCC columns, and standing structures, classifying each site into Groundwork, Structure rising, or Structure standing.",
    },
    {
      q: "How can cement, steel, and building material dealers check construction sites in their pin code?",
      a: "Enter any 6-digit Guwahati pin code on SiteFindr to preview the number of active sites and construction stages in that locality, or unlock a qualified site pack starting at ₹49 + GST with exact Google Maps coordinates and a 15-to-30-day exclusive buyer lock.",
    },
    {
      q: "Are purchased construction site leads shared with competing dealers in Guwahati?",
      a: "No. Every unlocked site is exclusively locked to the buyer's order for 15 days (or 30 days with the extended lock add-on) and removed from public availability so competing dealers cannot purchase the same site.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        name: "Guwahati Active Construction Sites Index",
        description:
          "Pin-code-level index of satellite-detected ongoing residential and commercial construction sites across Guwahati, Assam.",
        url: "https://sitefindr.dulfercement.co.in/construction-sites-guwahati",
        creator: {
          "@type": "Organization",
          name: "SiteFindr",
        },
        spatialCoverage: {
          "@type": "Place",
          name: "Guwahati, Kamrup Metropolitan, Assam, India",
        },
        variableMeasured: [
          "Active construction site count by pin code",
          "Estimated construction stage (Groundwork, Structure rising, Structure standing)",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <main className="min-h-dvh bg-obsidian text-ink py-10 sm:py-14 px-4 sm:px-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="max-w-5xl mx-auto space-y-10">
        {/* Direct Answer-First Hero */}
        <header className="space-y-4 border-b border-white/15 pb-8">
          <span className="accent-rule" />
          <p className="eyebrow">Guwahati & Assam Construction Intelligence</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
            Ongoing Construction Sites & Active Building Areas in Guwahati, Assam
          </h1>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-3xl">
            {totalSites > 0 ? (
              <>
                SiteFindr tracks{" "}
                <strong className="text-ink">
                  {totalSites.toLocaleString("en-IN")} active construction sites across{" "}
                  {livePincodes.length} Guwahati pin codes
                </strong>{" "}
                (scan updated {updatedLabel}), spanning Beltola, Kahilipara, Hengrabari, Odalbakra, Dispur, Panjabari, Basistha, Six Mile, Amerigog, GS Road, and Zoo Road.
              </>
            ) : (
              <>
                SiteFindr maps active residential and commercial construction sites across Guwahati, Assam using satellite change detection, categorized by build stage and pin code.
              </>
            )}
          </p>

          <div className="pt-2">
            <PinForm />
          </div>
        </header>

        {/* Stage Breakdown Summary */}
        {totalSites > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              What stages are active construction sites in Guwahati currently in?
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              Every site is classified by visible structural progress so suppliers of cement, TMT steel, RMC, bricks, electricals, and interior finishes can target projects at the exact procurement window:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
                <p className="text-xs text-white/65">Groundwork (6+ mo window)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-emerald-300 tabular-nums">
                  {groundworkCount.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
                <p className="text-xs text-white/65">Structure Rising (3–6 mo)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-accent tabular-nums">
                  {risingCount.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
                <p className="text-xs text-white/65">Structure Standing (1–3 mo)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-amber-300 tabular-nums">
                  {standingCount.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
                <p className="text-xs text-white/65">Field-Checked Sites</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                  {fieldCheckedCount.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Major Construction Areas Table (AI-extractable structured table) */}
        {livePincodes.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              Which localities are the major construction hubs in Guwahati?
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              The table below ranks live Guwahati pin codes by active construction site volume. Select any locality to inspect locked site previews or view the interactive radius map.
            </p>

            <div className="overflow-x-auto rounded-sm border border-white/15 bg-navy-logo">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-white/15 bg-navy-primary text-white/75 uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Locality / Corridor</th>
                    <th className="py-3 px-4">Pin Code</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Active Sites</th>
                    <th className="py-3 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {livePincodes.map((item) => (
                    <tr key={item.pincode} className="hover:bg-white/5">
                      <td className="py-3 px-4 font-semibold text-ink">
                        <Link
                          href={`/guwahati/${item.pincode}`}
                          className="hover:text-accent underline-offset-4 hover:underline"
                        >
                          {item.areaName}
                        </Link>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-white/85">{item.pincode}</td>
                      <td className="py-3 px-4 text-white/70">{item.district}</td>
                      <td className="py-3 px-4 font-bold text-emerald-300 tabular-nums">
                        {item.activeCount} sites
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/sites?pin=${item.pincode}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                        >
                          Preview
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* How SiteFindr Works for Assam & NE Suppliers */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-sm border border-white/15 bg-navy-primary space-y-2">
            <Radar className="w-5 h-5 text-accent" />
            <h3 className="font-display text-base font-bold">Satellite Scan Detection</h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Tracks new excavation and structural changes across Guwahati and Assam corridors before project signboards go up.
            </p>
          </div>
          <div className="p-5 rounded-sm border border-white/15 bg-navy-primary space-y-2">
            <MapPin className="w-5 h-5 text-accent" />
            <h3 className="font-display text-base font-bold">Exact Google Maps Coordinates</h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Delivered in a structured Google Sheet and custom My Maps layer so field sales executives can route directly to each site.
            </p>
          </div>
          <div className="p-5 rounded-sm border border-white/15 bg-navy-primary space-y-2">
            <Lock className="w-5 h-5 text-accent" />
            <h3 className="font-display text-base font-bold">15-to-30-Day Exclusive Lock</h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Purchased sites are locked off from other buyers on SiteFindr so your sales team gets an exclusive head start.
            </p>
          </div>
        </section>

        {/* Visible FAQ matching FAQPage JSON-LD */}
        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Frequently Asked Questions on Guwahati Construction Data
          </h2>
          <div className="space-y-3">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="p-4 sm:p-5 rounded-sm border border-white/15 bg-navy-logo space-y-1.5"
              >
                <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                  {item.q}
                </h3>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="p-5 sm:p-6 rounded-sm border border-accent/40 bg-navy-primary flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display text-base sm:text-lg font-extrabold text-ink">
              Test 1 qualified Guwahati construction site at ₹49 + GST
            </p>
            <p className="text-xs text-white/75 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Includes Google Sheet row, My Maps link, and 15-day exclusive lock.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/checkout?plan=trial"
              className="min-h-11 px-5 rounded-sm bg-[#F5C542] text-navy-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              Try 1 site (₹49)
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/northeast-construction-intelligence"
              className="min-h-11 px-4 rounded-sm border border-white/25 text-ink font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 hover:bg-white/10"
            >
              Northeast India coverage
            </Link>
          </div>
        </div>
      </article>
    </main>
  );
}