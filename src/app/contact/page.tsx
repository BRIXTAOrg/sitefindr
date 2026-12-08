import type { Metadata } from "next";
import Link from "next/link";
import LinkButton from "@/components/ui/link-button";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "Contact | SiteMind by Brixta" };

const channels = [
  { title: "WhatsApp", detail: "+91 76358 74931", text: "Message us your pin code and what you need. Fastest way to reach us.", cta: "Open WhatsApp", href: "https://wa.me/917635874931" },
  { title: "Phone call", detail: "+91 76358 74931", text: "Speak directly with our team in Guwahati during IST business hours.", cta: "Call now", href: "tel:+917635874931" },
  { title: "Email", detail: "connect@brixta.site", text: "Send custom plan requirements or any questions.", cta: "Send email", href: "mailto:connect@brixta.site" },
];

export default function Contact() {
  return (
    <div className="bg-space text-white">
      <section className="relative isolate overflow-hidden border-b border-white/10 py-20">
        <div className="sm-stars absolute inset-0 -z-20" />
        <div className="arch-grid absolute inset-0 -z-10 opacity-60" />
        <div className="mx-auto max-w-6xl px-6">
          <h1 className="max-w-2xl font-sans text-3xl font-semibold md:text-5xl">Reach out directly</h1>
          <p className="mt-4 max-w-xl text-white/70">No forms or automated funnels. Message us, call, or email.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-5 px-6 py-14 md:grid-cols-3">
        {channels.map((c) => (
          <div key={c.title} className="flex flex-col rounded-lg border border-white/15 bg-white/[0.04] p-6">
            <h2 className="font-sans text-xl font-semibold">{c.title}</h2>
            <p className="mt-1 font-semibold text-brixta-accent">{c.detail}</p>
            <p className="mt-3 flex-1 text-sm text-white/65">{c.text}</p>
            <LinkButton href={c.href} className="mt-6 bg-brixta-accent text-space hover:bg-brixta-accent/85">{c.cta}</LinkButton>
          </div>
        ))}
      </section>
      <section className="mx-auto grid max-w-6xl gap-5 px-6 pb-20 md:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-white/[0.04] p-6 text-sm text-white/70">
          <h2 className="font-sans text-lg font-semibold text-white">Business details</h2>
          <p className="mt-3">{B.legalName}<br />Trading as Brixta (SiteMind)<br />GSTIN: {B.gstin}<br />{B.address}</p>
          <p className="mt-3">Phone: {B.phone}<br />Email: {B.email}<br />Hours: {B.hours}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.04] p-6 text-sm text-white/70">
          <h2 className="font-sans text-lg font-semibold text-white">Grievance officer</h2>
          <p className="mt-3">{B.grievance.name}, {B.grievance.designation}<br />Email: {B.grievance.email}<br />Phone: {B.grievance.phone}</p>
          <p className="mt-3">We acknowledge complaints within 2 business days. Read our <Link href="/privacy" className="font-semibold text-brixta-accent underline">Privacy Policy</Link> and <Link href="/refund-policy" className="font-semibold text-brixta-accent underline">Refund Policy</Link>.</p>
        </div>
      </section>
    </div>
  );
}