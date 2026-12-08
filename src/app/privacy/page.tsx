import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";

export const metadata: Metadata = { title: "Privacy Policy | SiteMind by Brixta" };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 2026"
      sections={[
        { title: "1. Zero passive data collection and no cookies", body: "Brixta does not use tracking cookies, analytics trackers, or background scripts on this website. We collect zero personal data from visitors browsing our pages." },
        { title: "2. Information you explicitly provide", body: "We only collect contact details when you explicitly reach out via WhatsApp, phone, or email and voluntarily share your name, company name, phone number, or email address." },
        { title: "3. How we use your contact information", items: ["To respond directly to your inquiries regarding our Field Force systems, Android apps, and Satellite Site Identifier.", "To send you promotional campaigns, product updates, and offers from Brixta.", "We never sell, rent, or share your contact details with third-party data brokers."] },
        { title: "4. Enterprise deployments", body: "For corporate clients running Brixta's Field Force Management console, Android app, or Satellite Site Identifier, operational records are governed by the B2B service agreement with the deploying organization." },
        { title: "5. Opting out and deletion", body: "You may opt out of promotional campaigns or request deletion of your contact details anytime by emailing connect@brixta.site or calling +91 76358 74931." },
      ]}
    />
  );
}