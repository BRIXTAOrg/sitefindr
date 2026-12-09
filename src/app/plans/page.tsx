import PlanCards from "@/components/commons/planCards";

export default function PlansPage() {
  return (
    <main className="min-h-dvh bg-obsidian text-ink py-12 px-5">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="space-y-3">
          <span className="accent-rule" />
          <p className="eyebrow">Pricing & Plans</p>
          <h1 className="font-display text-3xl md:text-4xl">
            <span className="font-light text-white/85">Simple area packs. </span>
            <span className="font-extrabold text-ink">Exclusive locks.</span>
          </h1>
          <p className="text-xs text-white/65 max-w-xl">
            All prices are base amounts + 18% GST. Each plan delivers up to the maximum number of active satellite-detected sites available in your selected radius.
          </p>
        </div>

        <PlanCards />
      </div>
    </main>
  );
}