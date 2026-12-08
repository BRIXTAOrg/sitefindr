import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";

export const metadata: Metadata = { title: "Terms of Use | SiteMind by Brixta" };

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="December 2026"
      sections={[
        { title: "1. Scope of this website", body: "This website showcases Brixta's software products and Northeast enterprise deployments in Field Force Tracking, weekly Pre-Journey Planning (PJP), Android companion apps, and Geo-Satellite Site Identification. Interactive UI previews use representative sample data." },
        { title: "2. Commercial deployments", body: "Production deployments, SLAs, hosting terms, and Android app distributions are governed by separate written commercial agreements executed between Brixta and the client organization." },
        { title: "3. Communications and promotional offers", body: "When you voluntarily contact Brixta via WhatsApp, phone, or email and provide your contact details, you agree that Brixta may contact you regarding your inquiry and send occasional promotional campaigns and offers from Brixta. You may withdraw consent at any time." },
        { title: "4. Intellectual property", body: "All brand marks, interface designs, copy, and software architecture showcased on this site belong to Brixta. Unauthorized reproduction or redistribution is prohibited." },
        { title: "5. Governing law and contact", body: "These terms are governed by the laws of India, with jurisdiction in Guwahati, Assam. For questions, email connect@brixta.site." },
      ]}
    />
  );
}