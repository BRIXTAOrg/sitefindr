import Image from "next/image";
import LinkButton from "@/components/ui/link-button";
import PinForm from "@/components/commons/pinForm";

// Outline of the foundation in /public/unsplash_site_pic.jpg, as % of the image. Retune if you swap the photo.
const PLOT: [number, number][] = [[41.4, 34.1], [87, 32], [87, 76.6], [68, 77.8], [67.6, 69.3], [44.6, 70]];
const clip = `polygon(${PLOT.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
const points = PLOT.map(([x, y]) => `${x},${y}`).join(" ");

const steps = [
  { t: "Enter your pin code", d: "See a list of active construction sites around you, with their stage. Locations stay hidden until you buy." },
  { t: "Choose a plan", d: "10, 20 or 35 sites, or a custom order. Add a 30-day lock if you need more time before others see them." },
  { t: "Get your sites in 24 hours", d: "A Google Sheet and a My Maps link arrive on your WhatsApp and email." },
];
const receive = [
  ["Site tag", "A reference for each site."],
  ["Location and coordinates", "Open it straight in Google Maps."],
  ["Stage of construction", "From foundation to upper floors."],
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

function Satellite() {
  const panel = (x: number) => (
    <g transform={`translate(${x} 0)`}>
      <rect width="120" height="64" y="68" rx="3" fill="#0f2a55" stroke="#5aa9e6" strokeWidth="1.5" />
      {[24, 48, 72, 96].map((i) => <line key={i} x1={i} x2={i} y1="68" y2="132" stroke="#5aa9e6" strokeOpacity=".5" />)}
      {[84, 100, 116].map((i) => <line key={i} x1="0" x2="120" y1={i} y2={i} stroke="#5aa9e6" strokeOpacity=".5" />)}
    </g>
  );
  return (
    <svg viewBox="0 0 360 200" className="sm-sat w-[260px] md:w-[360px]" aria-hidden="true">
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

export default function Home() {
  return (
    <div className="bg-space text-white">
      <section className="relative isolate min-h-[92vh] overflow-hidden">
        <div className="sm-stars absolute inset-0 -z-30" />
        <div className="sm-earth-fallback absolute left-1/2 top-[58%] -z-20 aspect-square w-[150vw] -translate-x-1/2 rounded-full" />
        <div className="sm-earth-photo absolute inset-x-0 bottom-0 -z-10 h-[75%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-space via-space/40 to-space/70" />

        <div className="mx-auto flex min-h-[92vh] max-w-6xl flex-col justify-between px-6 pb-10 pt-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brixta-accent">Construction intelligence from orbit</p>
            <h1 className="mt-4 font-sans text-4xl font-semibold leading-tight md:text-6xl">Find active construction sites near you, before anyone else does.</h1>
            <p className="mt-5 max-w-xl text-lg text-white/75">SiteMind detects construction from satellite data and shows you where it is and what stage it has reached. Enter a pin code to see sites around you.</p>
            <div className="mt-8"><PinForm /></div>
            <p className="mt-3 text-sm text-white/55">Plans from ₹999 + GST. Your sites arrive within 24 hours.</p>
          </div>
          <div className="pointer-events-none absolute right-[6%] top-[34%] hidden sm:block"><Satellite /></div>
          <div className="mt-16 grid max-w-xl grid-cols-2 gap-8 border-t border-dotted border-white/30 pt-6">
            <div><p className="font-display text-4xl font-extrabold tabular-nums">60+</p><p className="text-sm text-white/65">sites our team has visited to test accuracy</p></div>
            <div><p className="font-display text-4xl font-extrabold tabular-nums">24h</p><p className="text-sm text-white/65">from payment to your sheet</p></div>
          </div>
        </div>
      </section>

      <section id="dossier" className="relative isolate scroll-mt-16 overflow-hidden" style={{ minHeight: "min(66vw, 980px)" }}>
        <div className="absolute right-0 top-0 -z-10 aspect-[1239/822] w-full max-w-[1500px]">
          <div className="sm-site absolute inset-0" />
          <div className="absolute inset-0 bg-space/80" />
          <div className="sm-site absolute inset-0" style={{ clipPath: clip }} />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon points={points} fill="none" stroke="#9be15d" strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ filter: "drop-shadow(0 0 6px rgba(155,225,93,.9))" }} />
          </svg>
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-space via-space/70 to-transparent md:via-transparent" />
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="max-w-xl font-sans text-3xl font-semibold md:text-4xl">What you receive</h2>
          <p className="mt-3 max-w-lg text-white/70">The lit plot is a site found from orbit. For every site you buy, you get the details below.</p>
          <ul className="mt-10 grid max-w-md gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 backdrop-blur-sm">
            {receive.map(([t, d]) => (
              <li key={t} className="bg-space/75 px-5 py-3"><p className="font-semibold">{t}</p><p className="text-sm text-white/65">{d}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-16 px-6 py-24">
        <h2 className="max-w-2xl font-sans text-3xl font-semibold">From pin code to site list in three steps</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.t} className="border-t border-white/30 pt-4">
              <p className="text-sm font-semibold text-brixta-accent tabular-nums">Step {i + 1}</p>
              <h3 className="mt-1 font-sans text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-white/70">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-charcoal py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl font-sans text-3xl font-semibold">Who uses it, and at which stage</h2>
          <p className="mt-3 text-white/70">The stage tells you when to call.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {stages.map((r) => (
              <div key={r.stage} className="rounded-lg border border-white/10 p-5">
                <p className="font-semibold"><span className={`mr-2 inline-block size-2.5 rounded-full ${r.dot}`} />{r.stage}</p>
                <p className="mt-2 text-sm text-white/70">{r.who}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="font-sans text-3xl font-semibold">From our field visits</h2>
        <p className="mt-3 max-w-2xl text-white/70">We visit sites ourselves to test how well the satellite detection works. Here are three. Your sites are detected from satellite data and are not individually visited.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {proof.map((p) => (
            <figure key={p.src}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/10">
                <Image src={p.src} alt={p.cap} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-2 text-sm text-white/60">{p.cap}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-sm text-white/55">Stage is our best estimate, and a few detections may be cleared land or finished buildings. Satellite coverage also drops in monsoon cloud.</p>
      </section>

      <section className="relative isolate overflow-hidden bg-charcoal py-24">
        <div className="sm-stars absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl font-sans text-3xl font-semibold">Plans from ₹999 + GST</h2>
          <p className="mt-3 max-w-xl text-white/70">Basic, Advanced and Super plans cover 10 to 35 sites. Need a different area or volume? We build custom plans.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <LinkButton href="/plans" size="lg" className={solid}>See plans</LinkButton>
            <LinkButton href="/contact" size="lg" variant="outline" className={ghost}>Talk to us</LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}