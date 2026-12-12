import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "Terms and Conditions | SiteFindr" };

export default function Terms() {
  return (
    <LegalPage
      title="Terms and Conditions"
      updated={B.updated}
      sections={[
        { title: "1. Who we are", body: `SiteFindr is operated by ${B.legalName} (GSTIN ${B.gstin}), trading as Brixta, at ${B.address}. By placing an order or using this website you agree to these terms, our Privacy Policy, our Cancellation and Refund Policy and our Delivery Policy.` },
        { title: "2. What we sell", body: "SiteFindr sells information about active construction sites: where each site is and an estimate of its construction stage. Information is detected from satellite data. We deliver it digitally as a Google Sheet and a Google My Maps link. We do not sell building materials, and we are not a party to any dealings between you and a site owner, contractor or mason." },
        { title: "3. Accuracy: please read this", items: [
          "Sites are detected from satellite data and are not individually visited or verified by us, unless a site is marked as field-checked.",
          "In our testing, detection accuracy is currently about 70%. It can be lower or higher depending on the area and season.",
          "Some sites (including a trial pack site) may turn out to be wasteland, a dump yard, a shed, a cleared plot with no work, or a finished building. The stage we show is an estimate.",
          "Sites that turn out not to be active construction are not eligible for a refund. See our Cancellation and Refund Policy for what is covered.",
        ]},
        { title: "4. Plan Site Limits, Trial Pack & Local Availability", body: "The site count stated on each standard plan (10, 20, or 35 sites) represents the maximum number of active construction sites delivered under that plan. The ₹49 + GST trial pack delivers 1 qualified active site in the chosen pin code, selected automatically by our server, with a 15-day exclusive lock (no 30-day lock add-on) and is limited to one trial per WhatsApp number and per email address. Actual construction density varies across pin codes and search radii; shortfall and non-delivery remedies apply strictly as set out in our Refund Policy." },
        { title: "5. Plans, prices and tax", body: "Prices are in Indian rupees and are shown before GST. GST at 18% is added to the plan price and, separately, to the optional 30-day lock on eligible plans. The total, including GST, is shown at checkout before you pay. Plans are described on our Plans page." },
        { title: "6. Locks", body: "During the lock period of your order (15 days for trial and standard plans, or 30 days if you add the lock option on Basic, Advanced, or Super) we will not supply the same sites to another buyer. A lock can be extended for the whole order only while it is still active. Once a lock ends, the sites may be supplied to others." },
        { title: "7. Orders and delivery", body: "You place an order by choosing a plan and pin code area, giving your email and WhatsApp number, and paying online. We deliver all orders (including the trial pack) within 24 hours of confirmed payment. See our Delivery Policy. You are responsible for giving correct contact details." },
        { title: "8. Payments", body: "Payments are processed by Razorpay. We do not see or store your card, UPI or bank details. A tax invoice is sent to your email." },
        { title: "9. Refunds and cancellations", body: "These are governed by our Cancellation and Refund Policy, which forms part of these terms." },
        { title: "10. How you may use the information", items: [
          "Use it for your own business, to contact site owners and contractors about your products and services.",
          "Do not resell, share publicly or redistribute the sheet or map link, or use it to build a competing data product.",
          "Do not copy or scrape this website, or try to get site locations without buying them.",
          "Visit sites lawfully. Do not enter private property without permission, and respect the privacy of the people you meet.",
        ]},
        { title: "11. No guarantee of results", body: "We do not guarantee that a site will buy from you, that it is still active when you visit, or that you will make any sales. Information is provided as available." },
        { title: "12. Limit of liability", body: "To the extent permitted by law, our total liability for any claim relating to an order is limited to the amount you paid for that order. We are not liable for indirect or consequential loss, including lost sales or travel costs." },
        { title: "13. Intellectual property", body: "The website, its design, and the compiled site data belong to Brixta. Buying a plan gives you a limited, non-transferable licence to use the delivered information as described in section 10." },
        { title: "14. Support and complaints", body: `Contact us at ${B.email} or ${B.phone}. Our grievance officer's details are on the Contact page. We aim to reply within 2 business days.` },
        { title: "15. Changes", body: "We may update these terms. The version on this page when you place an order applies to that order." },
        { title: "16. Governing law and disputes", body: "These terms are governed by the laws of India. We will first try to settle any dispute by talking to you. If that fails, the courts at Guwahati, Assam have jurisdiction." },
      ]}
    />
  );
}