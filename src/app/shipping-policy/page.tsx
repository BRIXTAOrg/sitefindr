import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "Delivery Policy | SiteFindr" };

export default function Delivery() {
  return (
    <LegalPage
      title="Delivery Policy"
      updated={B.updated}
      sections={[
        { title: "1. Digital delivery only", body: "SiteFindr sells information. There is no physical shipping, courier or delivery charge. This applies to all site packs, including the ₹49 + GST trial pack." },
        { title: "2. When you receive it", body: "Within 24 hours of confirmed payment. We deliver by hand, so the time starts when your payment is confirmed, not when you place the order. Trial pack orders follow the same 24-hour delivery timeline." },
        { title: "3. How you receive it", body: "By WhatsApp and/or email, to the number and email you gave at checkout. You receive a Google Sheet with an order-specific number for each site, the location, coordinates and estimated stage, and a Google My Maps link. Your order confirmation email, with the order ID and transaction ID, is sent when payment is confirmed." },
        { title: "4. Wrong contact details", body: "Please check your email and WhatsApp number at checkout. If you gave a wrong detail, contact us and we will send it again to the correct one." },
        { title: "5. Delays", body: `If we cannot deliver within 24 hours we will tell you why and when to expect your sites. If you have not received anything after 24 hours, contact us at ${B.phone} or ${B.email} with your order ID.` },
        { title: "6. If we cannot deliver", body: "If we cannot deliver your order (including a ₹49 + GST trial pack), we will refund you in full under our Cancellation and Refund Policy." },
      ]}
    />
  );
}