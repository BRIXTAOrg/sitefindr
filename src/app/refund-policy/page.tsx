import type { Metadata } from "next";
import LegalPage from "@/components/commons/legalPage";
import { BUSINESS as B } from "@/lib/business";

export const metadata: Metadata = { title: "Cancellation and Refund Policy | SiteFindr" };

export default function Refund() {
  return (
    <LegalPage
      title="Cancellation and Refund Policy"
      updated={B.updated}
      sections={[
        { title: "1. What you are buying", body: "A digital delivery of construction site information: a Google Sheet and a Google My Maps link. Nothing is shipped. Sites are detected from satellite data and are not individually verified. This policy applies to all plans, including the ₹49 + GST trial pack." },
        { title: "2. Cancelling an order", body: "You can cancel before we send your sites. Message us on WhatsApp or email with your order ID. We will refund the full amount, including GST, as set out in section 6. Once your sites have been delivered, the order cannot be cancelled." },
        {
          title: "3. When you can claim a refund",
          items: [
            "Not delivered: we did not deliver within 24 hours of confirmed payment and could not deliver after you contacted us. You get a full refund (including GST). This applies equally to the ₹49 + GST trial pack if we cannot deliver your site.",
            "Fewer sites than available at order time: each plan covers up to its stated maximum number of sites, and if the chosen area itself has fewer active sites, no refund applies for the difference. However, if active sites were available in your area at checkout and we delivered fewer than those available sites due to an error on our part, you can choose additional sites in the same area (if available) or a refund of the per-site price plus GST for the undelivered sites.",
          ],
        },
        {
          title: "4. What is not refundable",
          items: [
            "Low site count in the chosen area: each plan provides up to the stated maximum number of sites. If the area or radius you selected simply has fewer active construction sites than the plan maximum, no partial or full refund is applicable.",
            "Sites (including a trial pack site) that turn out not to be active construction, for example wasteland, a dump yard, a shed, a cleared plot with no work, or a finished building. Detection accuracy is about 70% and is not guaranteed, as explained in our Terms.",
            "A different stage from the one shown. The stage is an estimate.",
            "Sites you did not visit, or where the owner or contractor did not buy from you.",
            "Sites that became inactive after delivery, or after your lock ended.",
            "Change of mind after delivery.",
            "Claims made after the 3-day claim window in section 5.",
          ],
        },
        { title: "5. How to make a claim", body: `Within 3 days of delivery, message us on WhatsApp at ${B.phone} and email ${B.email}, with your order ID and transaction ID. Say how many sites were missing. You can also use the Report an issue link in your delivery email.` },
        { title: "6. How and when we refund", body: "We acknowledge your claim and reply within 2 business days. Approved refunds are paid to the original payment method within 5 to 7 business days of approval. Refunds include the GST on the refunded amount, and we issue a credit note. Payment gateway fees are not separately deducted from your refund." },
        { title: "7. Lock extensions", body: "If you pay to extend a lock, the extension starts immediately and is not refundable once started. If we cannot apply it to your order, we refund it in full." },
        { title: "8. Contact", body: `Questions: ${B.email}, ${B.phone}, ${B.hours}.` },
      ]}
    />
  );
}