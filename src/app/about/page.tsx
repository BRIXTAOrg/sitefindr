import type { Metadata } from "next";
import LinkButton from "@/components/ui/link-button";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "About | SiteMind by Brixta" };

export default function About() {
  return (
    <div className="bg-space text-white">
      <section className="relative isolate overflow-hidden border-b border-white/10 py-20">
        <div className="sm-stars absolute inset-0 -z-20" />
        <div className="arch-grid absolute inset-0 -z-10 opacity-60" />
        <div className="mx-auto max-w-4xl px-6">
          <p className="text-sm font-semibold text-brixta-accent">About</p>
          <h1 className="mt-3 font-sans text-3xl font-semibold leading-tight md:text-5xl">
            SiteMind - The satellite based construction intelligence platform by Brixta.
          </h1>
        </div>
      </section>
      <section className="mx-auto max-w-3xl space-y-5 px-6 py-16 leading-relaxed text-white/75">
        <p>SiteMind finds active construction sites from satellite data and tells you where they are and what stage they are at. Dealers, contractors and sales teams in cement, steel, paint, pipes, electricals and interiors use it to reach sites early.</p>
        <p>SiteMind is built by Brixta, a Guwahati company that makes field force tracking systems for distribution teams across the Northeast.</p>
        <p>Registered name: {B.legalName}. In business since {B.startedYear}. Address: {B.address}.</p>
        <LinkButton href="/plans" className="bg-brixta-accent text-space hover:bg-brixta-accent/85">See plans</LinkButton>
      </section>
    </div>
  );
}