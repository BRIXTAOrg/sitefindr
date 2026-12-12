import PlanCards from "@/components/commons/planCards";
import { getLiveGuwahatiPincodes } from "@/lib/pincodes";

export const revalidate = 300;

export default async function PlansPage() {
  const livePincodes = await getLiveGuwahatiPincodes();

  return (
    <main className="min-h-dvh bg-obsidian text-ink py-8 sm:py-12 px-4 sm:px-5">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        <div className="space-y-2.5 sm:space-y-3">
          <span className="accent-rule" />
          <p className="eyebrow">Pricing & Plans</p>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl">
            <span className="font-light text-white/85">Simple site packs. </span>
            <span className="font-extrabold text-ink">Exclusive locks.</span>
          </h1>
          <p className="text-xs sm:text-sm text-white/70 max-w-2xl leading-relaxed">
            All prices are base amounts + 18% GST. Sites you buy are locked to your order for 15 days (or 30 days with the add-on) so other dealers cannot buy them.
          </p>
        </div>

        <PlanCards livePincodes={livePincodes} />
      </div>
    </main>
  );
}