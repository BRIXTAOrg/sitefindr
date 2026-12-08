import type { Metadata } from "next";
import { Suspense } from "react";
import PlanCards from "@/components/commons/planCards";

export const metadata: Metadata = { title: "Plans | SiteMind by Brixta" };

export default function Plans() {
  return (
    <div className="bg-space text-white">
      <section className="arch-grid border-b border-white/10 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h1 className="max-w-2xl font-sans text-4xl font-semibold md:text-5xl">Pick a plan. Get your sites in 24 hours.</h1>
          <p className="mt-4 max-w-xl text-white/70">Enter your pin code, choose how many active construction sites you want, and we send a Google Sheet and a My Maps link to your WhatsApp and email.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-14">
        <Suspense fallback={null}><PlanCards /></Suspense>
        <div className="mt-12 max-w-3xl space-y-3 text-sm text-white/65">
          <p><b className="text-white/85">What the sheet contains:</b> site tag, location, coordinates and the stage of construction.</p>
          <p><b className="text-white/85">Locked sites:</b> during your lock period we do not give the same sites to another buyer.</p>
          <p><b className="text-white/85">Good to know:</b> sites are detected from satellite data and are not individually visited. Stage is our best estimate, and a few detections may be cleared land or finished buildings.</p>
        </div>
      </section>
    </div>
  );
}