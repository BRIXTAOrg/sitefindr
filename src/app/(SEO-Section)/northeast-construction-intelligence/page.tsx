import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { getLiveGuwahatiPincodes } from "@/lib/pincodes";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Construction Sites & Building Activity in Assam & Northeast India",
  description:
    "Satellite-based construction intelligence for Assam and Northeast India (Guwahati, Byrnihat, Jorhat, Dibrugarh, Silchar, Shillong, Agartala, Itanagar, Dimapur). Built for cement, steel, and building material distributors.",
  keywords: [
    "construction sites in Assam",
    "construction sites in Northeast India",
    "upcoming construction projects in Assam",
    "construction news Northeast India",
    "cement and steel leads Assam",
    "building construction tracking Guwahati Shillong Silchar Dibrugarh",
  ],
  alternates: {
    canonical: "/northeast-construction-intelligence",
  },
};

const NE_CORRIDORS = [
  {
    state: "Assam",
    hubs: "Guwahati (Kamrup Metro), Byrnihat border belt, Jorhat, Dibrugarh, Silchar, Nagaon, Tezpur",
    status: "Live in Guwahati (11 pin codes) · Expanding statewide",
  },
  {
    state: "Meghalaya",
    hubs: "Shillong, Byrnihat industrial & residential corridor, Tura",
    status: "Upcoming rollout · Notify waitlist open",
  },
  {
    state: "Tripura",
    hubs: "Agartala urban expansion & highway corridors",
    status: "Upcoming rollout · Notify waitlist open",
  },
  {
    state: "Arunachal Pradesh",
    hubs: "Itanagar, Naharlagun, Pasighat",
    status: "Upcoming rollout · Notify waitlist open",
  },
  {
    state: "Nagaland & Manipur",
    hubs: "Dimapur, Kohima, Imphal",
    status: "Upcoming rollout · Notify waitlist open",
  },
  {
    state: "Mizoram & Sikkim",
    hubs: "Aizawl, Gangtok, Rangpo",
    status: "Upcoming rollout · Notify waitlist open",
  },
];

export default async function NortheastConstructionPage() {
  const livePincodes = await getLiveGuwahatiPincodes().catch(() => []);
  const totalGuwahatiSites = livePincodes.reduce((sum, p) => sum + p.activeCount, 0);

  return (
    <main className="min-h-dvh bg-obsidian text-ink py-10 sm:py-14 px-4 sm:px-5">
      <article className="max-w-5xl mx-auto space-y-10">
        <header className="space-y-4 border-b border-white/15 pb-8">
          <span className="accent-rule" />
          <p className="eyebrow">Assam & Seven Sisters Coverage</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
            Construction Sites & Building Activity Across Assam & Northeast India
          </h1>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-3xl">
            SiteFindr helps building material manufacturers, distributors, and field sales teams across Northeast India locate ongoing residential and commercial construction projects early using satellite change detection—starting with{" "}
            <strong className="text-ink">
              {totalGuwahatiSites > 0
                ? `${totalGuwahatiSites.toLocaleString("en-IN")} live tracked sites in Guwahati, Assam`
                : "live pin-code coverage across Guwahati, Assam"}
            </strong>
            .
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/construction-sites-guwahati"
              className="min-h-11 px-5 rounded-sm bg-ink text-navy-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              Explore Guwahati live sites
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="min-h-11 px-5 rounded-sm border border-white/25 text-ink font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 hover:bg-white/10"
            >
              Request scan for another NE city
            </Link>
          </div>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Northeast India Regional Rollout & Key Construction Corridors
          </h2>
          <div className="overflow-x-auto rounded-sm border border-white/15 bg-navy-logo">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/15 bg-navy-primary text-white/75 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Primary Construction Growth Corridors</th>
                  <th className="py-3 px-4">SiteFindr Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {NE_CORRIDORS.map((row) => (
                  <tr key={row.state}>
                    <td className="py-3.5 px-4 font-bold text-ink">{row.state}</td>
                    <td className="py-3.5 px-4 text-white/80">{row.hubs}</td>
                    <td className="py-3.5 px-4 text-accent font-medium">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="p-5 sm:p-6 rounded-sm border border-white/15 bg-navy-primary flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display text-base sm:text-lg font-extrabold text-ink flex items-center gap-2">
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              Need satellite site detection for an Assam or NE town?
            </p>
            <p className="text-xs text-white/75">
              Enter any pin code on the preview page to leave a notification request, or contact our Guwahati team for custom multi-district scans.
            </p>
          </div>
          <Link
            href="/active-sites"
            className="min-h-11 px-5 rounded-sm bg-accent text-obsidian font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            Check pin codes
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </article>
    </main>
  );
}