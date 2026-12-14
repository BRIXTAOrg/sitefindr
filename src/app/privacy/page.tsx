import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "Privacy Policy | SiteFindr" };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={B.updated}
      sections={[
        { title: "1. Who is responsible", body: `${B.legalName}, trading as Brixta, ${B.address}, decides how your personal data is used on SiteFindr. Contact: ${B.email}, ${B.phone}.` },
        { title: "2. What we collect", items: [
          "Contact details you give us: email address and WhatsApp number.",
          "Order details: pin code and area you searched, plan and lock option, the sites allotted to you, amount paid, and GSTIN and state if you provide them for an invoice.",
          "Technical data: IP address and device information, used to keep the site secure and to limit repeated searches.",
          "Analytics data: pages you view, taps and scrolls, device and browser type, approximate location (city level), and the website or advertisement you came from. We also save the campaign details of the link you arrived through (for example the advertisement name) together with your order, so we can measure which advertising works.",
          "Payment details are collected and processed by Razorpay. We receive only the payment status, payment ID and order ID. We do not see or store your card, UPI or bank details.",
        ]},
        { title: "3. Why we use it", items: [
          "To take your order, deliver your sites, and send order, delivery and payment emails.",
          "To issue GST invoices and keep tax and accounting records as the law requires.",
          "To answer your questions and handle refund claims.",
          "To prevent misuse, such as scraping or repeated searches to find site locations.",
          "To understand how people use SiteFindr and to find and fix problems, using analytics tools described below.",
          "To send you offers or updates by email or WhatsApp, only if you agreed. You can withdraw that agreement at any time.",
        ]},
        { title: "4. Who we share it with", body: "We share data only with services we use to run SiteFindr: Razorpay (payments), Zoho (invoices), Resend (email), WhatsApp (messages you receive from us), Microsoft Clarity (site analytics and anonymised session recordings), Cloudflare (hosting security and analytics), and our hosting and database providers. Map tiles are loaded from a map provider, which receives your IP address. We do not sell your data." },
        { title: "5. Cookies", body: "We do not use advertising cookies. We use Microsoft Clarity, which sets cookies (such as _clck and _clsk) to recognise a browser between pages and to record taps, scrolls and page views so we can improve the site. We mask form fields and do not record the content of the checkout or order pages. Cloudflare Web Analytics does not use cookies. Our payment provider, Razorpay, may set its own cookies during payment. You can block these cookies in your browser settings, and the site will still work." },
        { title: "6. How long we keep it", body: "We keep order and invoice records for as long as tax, accounting and other laws require. Other data is kept only as long as needed for the purposes above, then deleted or anonymised." },
        { title: "7. Your rights", body: `You can ask us to show, correct or delete your personal data, or withdraw your consent, by emailing ${B.email}. We will reply within 30 days. Some records must be kept by law. If you are not satisfied, contact our grievance officer (see the Contact page).` },
        { title: "8. Security", body: "We use reasonable technical and organisational measures to protect your data. No system is perfectly secure, so we cannot guarantee absolute security." },
        { title: "9. Children", body: "SiteFindr is for business use by adults. We do not knowingly collect data from anyone under 18." },
        { title: "10. Changes", body: "We may update this policy and will show the new date at the top of this page." },
      ]}
    />
  );
}