import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Lock, ShieldAlert, FileSpreadsheet, MapPinned } from "lucide-react";
import LinkButton from "@/components/ui/link-button";
import PinForm from "@/components/commons/pinForm";
import TrialHighlightCard from "@/components/commons/TrialHighlightCard";
import TrackLink from "@/components/analytics/TrackLink";
import { getLiveGuwahatiPincodes, getLatestUpdatedLabel } from "@/lib/pincodes";

export const revalidate = 300;

// Outline of the foundation in /public/unsplash_site_pic.jpg, as % of the image.
const PLOT: [number, number][] = [[41.4, 34.1], [87, 32], [87, 76.6], [68, 77.8], [67.6, 69.3], [44.6, 70]];
const clip = `polygon(${PLOT.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
const points = PLOT.map(([x, y]) => `${x},${y}`).join(" ");

const steps = [
  { t: "Tap your pin code", d: "See active construction sites in your locality with estimated stage. Exact coordinates stay hidden until delivery after payment." },
  { t: "Lock your site pack", d: "Claim up to 10, 20, or 35 sites, or test with 1 qualified site for ₹49 + GST. Sites you buy are locked to your order for 15 or 30 days so other dealers cannot buy them." },
  { t: "Visit before competitors", d: "Your Google Sheet and Google My Maps link arrive on WhatsApp and email within 24 hours." },
];

const receive = [
  ["Site tag", "An order-specific number for each site."],
  ["Location and coordinates", "Tap once to open in Google Maps."],
  ["Estimated stage", "Groundwork, structure rising, or structure standing."],
  ["Google Sheet and My Maps link", "Delivered within 24 hours on WhatsApp and email."],
];

const stages = [
  { stage: "Foundation", who: "Cement, TMT steel, bricks, sand, ready-mix", dot: "bg-orange-500" },
  { stage: "Structure and walls", who: "PVC and CPVC pipes, electrical conduit and wiring, doors and windows, roofing", dot: "bg-brixta-accent" },
  { stage: "Finishing", who: "Paints, tiles, sanitaryware, interiors, furnishing", dot: "bg-emerald-500" },
];

const proof = [
  { src: "/field/site-foundation.jpg", cap: "Foundation stage: excavation and column starters" },
  { src: "/field/site-upper-floors.jpg", cap: "Upper floors: slab shuttering and block walls" },
  { src: "/field/site-mixed-use.jpg", cap: "Mixed-use building: several floors up" },
];

const ghost = "border-white/30 bg-transparent text-white hover:bg-white/10";
const solid = "bg-brixta-accent text-space hover:bg-brixta-accent/85";

function publicFileExists(relPath: string): boolean {
  try {
    return fs.existsSync(path.join(process.cwd(), "public", relPath));
  } catch {
    return false;
  }
}

function Satellite() {
  const panel = (x: number) => (
    <g transform={`translate(${x} 0)`}>
      <rect width="120" height="64" y="68" rx="3" fill="#0f2a55" stroke="#5aa9e6" strokeWidth="1.5" />
      {[24, 48, 72, 96].map((i) => <line key={i} x1={i} x2={i} y1="68" y2="132" stroke="#5aa9e6" strokeOpacity=".5" />)}
      {[84, 100, 116].map((i) => <line key={i} x1="0" x2="120" y1={i} y2={i} stroke="#5aa9e6" strokeOpacity=".5" />)}
    </g>
  );
  return (
    <svg viewBox="0 0 360 200" className="sm-sat w-65 md:w-90" aria-hidden="true">
      {panel(0)}{panel(240)}
      <line x1="120" x2="240" y1="100" y2="100" stroke="#9fb3c8" strokeWidth="4" />
      <rect x="140" y="62" width="80" height="76" rx="6" fill="#d7dee6" stroke="#8da2b8" strokeWidth="2" />
      <rect x="150" y="72" width="60" height="14" rx="2" fill="#0EA5E9" fillOpacity=".7" />
      <circle cx="180" cy="112" r="10" fill="#1b2a3a" stroke="#8da2b8" strokeWidth="2" />
      <line x1="180" x2="180" y1="62" y2="30" stroke="#9fb3c8" strokeWidth="3" />
      <ellipse cx="180" cy="24" rx="22" ry="9" fill="#e9eef3" stroke="#8da2b8" strokeWidth="2" />
    </svg>
  );
}

export default async function Home() {
  const livePincodes = await getLiveGuwahatiPincodes();
  const hasLiveData = livePincodes.length > 0;
  const totalLiveSites = livePincodes.reduce((sum, p) => sum + p.activeCount, 0);
  const updatedLabel = getLatestUpdatedLabel(livePincodes);

  const hasSheetSample = publicFileExists("sample/sheet.png");
  const hasMyMapsSample = publicFileExists("sample/mymaps.png");

  return (
    <div className="bg-space text-white">
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <div className="sm-stars absolute inset-0 -z-30" />
        <div className="sm-earth-fallback absolute left-1/2 top-[62%] -z-20 aspect-square w-[160vw] -translate-x-1/2 rounded-full" />
        <div className="sm-earth-mask absolute inset-x-0 bottom-0 -z-10 h-[70%] pointer-events-none">
          <Image
            src="/nasa_earth.jpg"
            alt=""
            fill
            preload
            fetchPriority="high"
            quality={75}
            sizes="100vw"
            className="object-cover object-bottom"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-space via-space/60 to-space/85" />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-12 pt-8 sm:pt-16 lg:pt-20">
          <div className="max-w-2xl">
            {hasLiveData && totalLiveSites > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-sm border border-brixta-accent/40 bg-navy-logo/90 px-3 py-1.5 text-xs font-semibold text-brixta-accent tabular-nums">
                  <span>
                    {totalLiveSites.toLocaleString("en-IN")} sites across {livePincodes.length} Guwahati pin codes
                  </span>
                </div>
                {updatedLabel && (
                  <span className="text-xs text-white/60">
                    Updated {updatedLabel}
                  </span>
                )}
              </div>
            )}

            <h1 className="mt-4 font-sans text-[28px] leading-[1.16] font-semibold sm:text-4xl md:text-6xl">
              Reach new construction sites before competing dealers do.
            </h1>
            <p className="mt-3.5 sm:mt-5 max-w-xl text-sm sm:text-lg text-white/75 leading-relaxed">
              Satellite detection maps active construction sites across Guwahati by estimated stage. Sites you buy are locked to your order for 15 to 30 days so other dealers cannot buy them.
            </p>

            <div id="pin-form" className="mt-5 sm:mt-7 scroll-mt-20">
              <PinForm />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/65">
              <span>Packs from ₹999 + GST</span>
              <span>·</span>
              <span className="text-amber-300 font-medium">15 to 30 day single-buyer lock per pack</span>
            </div>

            {/* Gold Trial Highlight Box under pin form */}
            <TrialHighlightCard
              href="/checkout?plan=trial"
              className="mt-5 max-w-xl"
            />
          </div>

          <div className="pointer-events-none absolute right-[6%] top-[24%] hidden lg:block">
            <Satellite />
          </div>

          {/* LIVE PIN CODES BLOCK (hidden if database call fails or returns empty) */}
          {hasLiveData && (
            <div
              id="coverage"
              className="mt-8 sm:mt-12 scroll-mt-20 rounded-sm border border-white/20 bg-navy-logo/90 backdrop-blur-md p-4 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brixta-accent">
                    Guwahati Pin Codes · Tap to inspect sites
                  </p>
                  <p className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                    Available sites across {livePincodes.length} localities
                    {updatedLabel ? (
                      <span className="ml-2 text-xs font-normal text-white/55">
                        · Updated {updatedLabel}
                      </span>
                    ) : null}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  Purchased sites are locked off from other buyers
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {livePincodes.map((item) => (
                  <TrackLink
                    key={item.pincode}
                    href={`/sites?pin=${item.pincode}`}
                    event="pin_card_click"
                    tags={{ pin: item.pincode }}
                    className="group flex flex-col justify-between min-h-20 rounded-sm border border-white/15 bg-space/80 hover:border-brixta-accent hover:bg-navy-primary/90 p-3 sm:p-3.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-base sm:text-lg font-extrabold text-white tabular-nums">
                        {item.pincode}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-brixta-accent transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-1 text-xs text-white/75 group-hover:text-white truncate">
                      {item.areaName}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-emerald-300 tabular-nums">
                      {item.activeCount} sites in this pin code
                    </p>
                  </TrackLink>
                ))}
              </div>
            </div>
          )}

          {/* LOCK EXPLANATION CALLOUT */}
          <div className="mt-5 rounded-sm border border-amber-400/35 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Why dealers lock their pin code early
                </p>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  Materials are bought stage by stage. Early-stage sites have often not chosen their suppliers yet. When another dealer buys a pack, those sites are locked to them for 15 to 30 days.
                </p>
              </div>
            </div>
            <Link
              href={hasLiveData ? `/sites?pin=${livePincodes[0].pincode}` : "/#pin-form"}
              className="w-full sm:w-auto shrink-0 min-h-11 px-5 rounded-sm bg-amber-300 text-space hover:bg-amber-200 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              Check sites
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-8 grid max-w-xl grid-cols-2 gap-6 sm:gap-8 border-t border-dotted border-white/25 pt-5">
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">60+</p>
              <p className="text-xs sm:text-sm text-white/65">sites field-visited in Guwahati to benchmark accuracy</p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">24h</p>
              <p className="text-xs sm:text-sm text-white/65">from payment to your Google Sheet &amp; My Maps</p>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT YOU RECEIVE */}
      <section id="dossier" className="relative isolate scroll-mt-16 overflow-hidden border-t border-white/10">
        <div className="hidden md:block absolute right-0 top-0 -z-10 aspect-1239/822 w-full max-w-375">
          <div className="sm-site absolute inset-0" />
          <div className="absolute inset-0 bg-space/80" />
          <div className="sm-site absolute inset-0" style={{ clipPath: clip }} />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon points={points} fill="none" stroke="#9be15d" strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ filter: "drop-shadow(0 0 6px rgba(155,225,93,.9))" }} />
          </svg>
        </div>
        <div className="hidden md:block absolute inset-0 -z-10 bg-linear-to-r from-space via-space/75 to-transparent" />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-24">
          <h2 className="max-w-xl font-sans text-2xl sm:text-3xl md:text-4xl font-semibold">What you receive</h2>
          <p className="mt-2.5 max-w-lg text-sm sm:text-base text-white/70">
            The highlighted plot is an active build detected from satellite imagery. Every site in your order includes the details below.
          </p>

          {/* Mobile visual preview of the highlighted satellite plot */}
          <div className="mt-6 md:hidden relative aspect-16/10 w-full overflow-hidden rounded-sm border border-white/15">
            <div className="sm-site absolute inset-0" />
            <div className="absolute inset-0 bg-space/65" />
            <div className="sm-site absolute inset-0" style={{ clipPath: clip }} />
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polygon points={points} fill="none" stroke="#9be15d" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="absolute bottom-2.5 left-2.5 rounded-sm bg-space/90 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              Detected construction footprint
            </span>
          </div>

          <ul className="mt-6 sm:mt-10 grid max-w-md gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 backdrop-blur-sm">
            {receive.map(([t, d]) => (
              <li key={t} className="bg-space/85 px-4 sm:px-5 py-3.5">
                <p className="text-sm sm:text-base font-semibold">{t}</p>
                <p className="text-xs sm:text-sm text-white/65 mt-0.5">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SAMPLE DELIVERY SECTION */}
      <section className="bg-charcoal py-14 sm:py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-2xl font-sans text-2xl sm:text-3xl font-semibold">
            What your delivery looks like
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm text-white/70 leading-relaxed">
            Every order arrives within 24 hours on WhatsApp and email as two ready-to-use links: a structured Google Sheet for your sales register and a Google My Maps view for field visits.
          </p>

          <div className="mt-6 sm:mt-8 grid gap-5 md:grid-cols-2">
            {/* Slot 1: Google Sheet */}
            <figure className="space-y-2.5">
              <div className="relative aspect-16/10 w-full overflow-hidden rounded-sm border border-white/15 bg-navy-logo/70">
                {hasSheetSample ? (
                  <Image
                    src="/sample/sheet.png"
                    alt="Sample Google Sheet delivery showing site number, location, coordinates, and estimated stage"
                    fill
                    sizes="(min-width: 1200px) 544px, (min-width: 768px) 48vw, 94vw"
                    className="object-cover object-top"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center border-2 border-dashed border-white/15 m-3 rounded-sm">
                    <FileSpreadsheet className="w-8 h-8 text-brixta-accent/80" />
                    <p className="text-sm font-semibold text-white">Google Sheet preview</p>
                    <p className="text-xs text-white/60 max-w-xs">
                      Order-scoped site number, locality, coordinates, and estimated stage ready to share with your sales team.
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="flex items-center justify-between text-xs text-white/65">
                <span className="font-medium text-white/85">Google Sheet</span>
                <span>Sample, details changed</span>
              </figcaption>
            </figure>

            {/* Slot 2: Google My Maps */}
            <figure className="space-y-2.5">
              <div className="relative aspect-16/10 w-full overflow-hidden rounded-sm border border-white/15 bg-navy-logo/70">
                {hasMyMapsSample ? (
                  <Image
                    src="/sample/mymaps.png"
                    alt="Sample Google My Maps delivery with pinned construction sites"
                    fill
                    sizes="(min-width: 1200px) 544px, (min-width: 768px) 48vw, 94vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center border-2 border-dashed border-white/15 m-3 rounded-sm">
                    <MapPinned className="w-8 h-8 text-brixta-accent/80" />
                    <p className="text-sm font-semibold text-white">Google My Maps preview</p>
                    <p className="text-xs text-white/60 max-w-xs">
                      Every site pinned in one map so reps can tap a pin and navigate directly on their phone.
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="flex items-center justify-between text-xs text-white/65">
                <span className="font-medium text-white/85">Google My Maps</span>
                <span>Sample, details changed</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* THREE STEPS */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-16 px-4 sm:px-6 py-14 sm:py-24 border-t border-white/10">
        <h2 className="max-w-2xl font-sans text-2xl sm:text-3xl font-semibold">From pin code to site list in three steps</h2>
        <ol className="mt-8 sm:mt-10 grid gap-6 sm:gap-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.t} className="border-t border-white/25 pt-4">
              <p className="text-xs sm:text-sm font-semibold text-brixta-accent tabular-nums">Step {i + 1}</p>
              <h3 className="mt-1 font-sans text-lg sm:text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-xs sm:text-sm text-white/70 leading-relaxed">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* STAGE BREAKDOWN */}
      <section className="bg-charcoal py-14 sm:py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-2xl font-sans text-2xl sm:text-3xl font-semibold">Who uses it, and at which stage</h2>
          <p className="mt-2.5 text-sm sm:text-base text-white/70">Each estimated stage helps your team time its visit.</p>
          <div className="mt-6 sm:mt-8 grid gap-4 md:grid-cols-3">
            {stages.map((r) => (
              <div key={r.stage} className="rounded-lg border border-white/10 bg-space/50 p-5">
                <p className="font-semibold">
                  <span className={`mr-2 inline-block size-2.5 rounded-full ${r.dot}`} />
                  {r.stage}
                </p>
                <p className="mt-2 text-xs sm:text-sm text-white/70 leading-relaxed">{r.who}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FIELD VISITS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-24 border-t border-white/10">
        <h2 className="font-sans text-2xl sm:text-3xl font-semibold">From our Guwahati field visits</h2>
        <p className="mt-2.5 max-w-2xl text-xs sm:text-sm text-white/70 leading-relaxed">
          We visit a sample of sites on the ground to benchmark satellite accuracy. Here are three examples. Your order contains satellite-detected leads (including field-checked sites where available in your circle).
        </p>
        <div className="mt-6 sm:mt-8 grid gap-5 sm:grid-cols-3">
          {proof.map((p) => (
            <figure key={p.src}>
              <div className="relative aspect-4/3 sm:aspect-3/4 overflow-hidden rounded-lg border border-white/10">
                <Image
                  src={p.src}
                  alt={p.cap}
                  fill
                  sizes="(min-width: 1200px) 368px, (min-width: 640px) 32vw, 94vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs sm:text-sm text-white/65">{p.cap}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-5 max-w-2xl text-xs text-white/55">
          Stage is our best satellite estimate (~70% accuracy, not individually verified); a fraction of detections may be cleared land or completed buildings.
        </p>
      </section>

      {/* BOTTOM CTA */}
      <section className="relative isolate overflow-hidden bg-charcoal py-14 sm:py-24 border-t border-white/10">
        <div className="sm-stars absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-2xl font-sans text-2xl sm:text-3xl font-semibold">
            Start with 1 trial site for ₹49 + GST, or lock a full pack
          </h2>
          <p className="mt-2.5 max-w-xl text-sm text-white/70 leading-relaxed">
            Basic (up to 10 sites, ₹999 + GST), Advanced (up to 20 sites, ₹1,699 + GST) and Super (up to 35 sites across 3 km, ₹2,399 + GST) lock your sites away from other buyers for 15 or 30 days. Need custom volume across multiple pin codes? Contact our Guwahati team.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <LinkButton
              href={hasLiveData ? "/#coverage" : "/#pin-form"}
              size="lg"
              className={`w-full sm:w-auto min-h-12 ${solid}`}
            >
              {hasLiveData ? "Pick a Guwahati pin code" : "Check your pin code"}
            </LinkButton>
            <LinkButton
              href="/plans"
              size="lg"
              variant="outline"
              className={`w-full sm:w-auto min-h-12 ${ghost}`}
            >
              Compare plans
            </LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}