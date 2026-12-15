import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Lock, MapPin } from "lucide-react";
import { pgrst } from "@/lib/postgrest";
import { getLiveGuwahatiPincodes } from "@/lib/pincodes";

export const revalidate = 300;

type PincodeRow = {
  pincode: string;
  area_name: string;
  district: string;
  state: string;
};

type SiteRow = {
  stage: string;
  field_checked: boolean;
  detected_at: string | null;
};

export async function generateStaticParams() {
  const live = await getLiveGuwahatiPincodes().catch(() => []);
  return live.map((p) => ({ pincode: p.pincode }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pincode: string }>;
}): Promise<Metadata> {
  const { pincode } = await params;
  if (!/^[0-9]{6}$/.test(pincode)) return {};

  const rows = await pgrst<PincodeRow[]>(
    `pincodes?select=pincode,area_name,district,state&pincode=eq.${pincode}&is_live=eq.true&limit=1`,
    { method: "GET" }
  ).catch(() => []);

  const pin = rows[0];
  if (!pin) return {};

  const title = `Ongoing Construction Sites in ${pin.area_name} (${pin.pincode}), Guwahati`;
  const description = `Live satellite count of active construction projects in ${pin.area_name}, Guwahati (${pin.pincode}, ${pin.district}, ${pin.state}). Preview build stages and unlock exclusive coordinates.`;

  return {
    title,
    description,
    keywords: [
      `construction sites in ${pin.area_name}`,
      `ongoing construction in ${pin.pincode}`,
      `new construction projects ${pin.area_name} Guwahati`,
      `${pin.area_name} ${pin.pincode} building construction`,
    ],
    alternates: {
      canonical: `/guwahati/${pin.pincode}`,
    },
    openGraph: {
      title,
      description,
      url: `https://sitefindr.dulfercement.co.in/guwahati/${pin.pincode}`,
    },
  };
}

export default async function LocalityConstructionPage({
  params,
}: {
  params: Promise<{ pincode: string }>;
}) {
  const { pincode } = await params;
  if (!/^[0-9]{6}$/.test(pincode)) notFound();

  const [pinRows, siteRows, allLive] = await Promise.all([
    pgrst<PincodeRow[]>(
      `pincodes?select=pincode,area_name,district,state&pincode=eq.${pincode}&is_live=eq.true&limit=1`,
      { method: "GET" }
    ).catch(() => []),
    pgrst<SiteRow[]>(
      `site_data?select=stage,field_checked,detected_at&pincode=eq.${pincode}&review=eq.approved&availability=eq.available&limit=1000`,
      { method: "GET" }
    ).catch(() => []),
    getLiveGuwahatiPincodes().catch(() => []),
  ]);

  const pin = pinRows[0];
  if (!pin) notFound();

  const total = siteRows.length;
  const groundwork = siteRows.filter((s) => s.stage === "groundwork").length;
  const rising = siteRows.filter((s) => s.stage === "structure_rising").length;
  const standing = siteRows.filter((s) => s.stage === "structure_standing").length;
  const checked = siteRows.filter((s) => s.field_checked).length;

  const siblingPins = allLive.filter((p) => p.pincode !== pincode).slice(0, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How many active construction sites are currently in ${pin.area_name} (${pin.pincode})?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `SiteFindr currently tracks ${total} available satellite-detected construction sites in ${pin.area_name} (${pin.pincode}), Guwahati: ${groundwork} in groundwork, ${rising} with structure rising, and ${standing} with structure standing.`,
        },
      },
      {
        "@type": "Question",
        name: `How can I get exact locations for construction projects in ${pin.area_name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `You can preview locked sites on SiteFindr for pin code ${pin.pincode} or unlock 1 trial site at ₹49 + GST (or packs of 10 to 35 sites) with exact Google Maps pins and a 15-to-30-day exclusive buyer lock.`,
        },
      },
    ],
  };

  return (
    <main className="min-h-dvh bg-obsidian text-ink py-10 sm:py-14 px-4 sm:px-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="max-w-4xl mx-auto space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-white/60 flex items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href="/construction-sites-guwahati" className="hover:text-ink">
            Guwahati Construction Sites
          </Link>
          <span>/</span>
          <span className="text-ink font-semibold">
            {pin.area_name} ({pin.pincode})
          </span>
        </nav>

        <header className="space-y-3 border-b border-white/15 pb-7">
          <span className="accent-rule" />
          <p className="eyebrow">
            {pin.district}, {pin.state} · Pin {pin.pincode}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
            Ongoing Construction Sites in {pin.area_name} ({pin.pincode}), Guwahati
          </h1>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            There are currently{" "}
            <strong className="text-emerald-300">{total} active construction sites</strong>{" "}
            available to inspect and lock in <strong className="text-ink">{pin.area_name}</strong>{" "}
            (pin code {pin.pincode}), {pin.district}, {pin.state}.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/sites?pin=${pin.pincode}`}
              className="min-h-11 px-5 rounded-sm bg-ink text-navy-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4" />
              Preview {pin.pincode} map & sites
            </Link>
            <Link
              href={`/checkout?plan=trial&pin=${pin.pincode}`}
              className="min-h-11 px-5 rounded-sm bg-[#F5C542] text-navy-primary font-bold text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              Unlock 1 site in {pin.pincode} (₹49)
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="font-display text-lg sm:text-xl font-bold">
            Construction stage breakdown in {pin.area_name} ({pin.pincode})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
              <p className="text-xs text-white/65">Groundwork</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-emerald-300 tabular-nums">
                {groundwork}
              </p>
            </div>
            <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
              <p className="text-xs text-white/65">Structure Rising</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-accent tabular-nums">
                {rising}
              </p>
            </div>
            <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
              <p className="text-xs text-white/65">Structure Standing</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-amber-300 tabular-nums">
                {standing}
              </p>
            </div>
            <div className="p-4 rounded-sm border border-white/15 bg-navy-primary">
              <p className="text-xs text-white/65">Field-Checked</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                {checked}
              </p>
            </div>
          </div>
        </section>

        <section className="p-5 rounded-sm border border-white/15 bg-navy-logo space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Exclusive Territory Protection
          </p>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            When you unlock sites in {pin.area_name} ({pin.pincode}), SiteFindr locks those exact coordinates to your order for 15 to 30 days so competing suppliers in Guwahati cannot buy the same leads.
          </p>
        </section>

        {siblingPins.length > 0 && (
          <section className="space-y-3 pt-2 border-t border-white/10">
            <h2 className="font-display text-base sm:text-lg font-bold">
              Other active construction areas in Guwahati
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {siblingPins.map((s) => (
                <Link
                  key={s.pincode}
                  href={`/guwahati/${s.pincode}`}
                  className="p-3 rounded-sm border border-white/15 bg-navy-primary hover:border-accent text-xs space-y-0.5"
                >
                  <p className="font-bold text-ink">{s.areaName}</p>
                  <p className="text-white/65 tabular-nums">
                    {s.pincode} · {s.activeCount} sites
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
}