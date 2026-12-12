import { BUSINESS } from "@/lib/business";

interface OrderEmailParams {
  to: string;
  orderRef: string;
  paymentId: string;
  plan: string;
  siteCount: number;
  pincode: string;
  lockDays: number;
  basePaise: number;
  gstPaise: number;
  invoicePdf?: Buffer | null;
}

export async function sendOrderConfirmationEmail(params: OrderEmailParams) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    console.warn("Resend env vars missing; skipping confirmation email.");
    return;
  }

  const totalInr = ((params.basePaise + params.gstPaise) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  });
  const baseInr = (params.basePaise / 100).toFixed(2);
  const gstInr = (params.gstPaise / 100).toFixed(2);

  const planDescription =
    params.plan === "trial"
      ? "Trial (1 qualified site)"
      : `${params.plan} (Up to ${params.siteCount} active sites)`;

  const issueSubject = encodeURIComponent(`Issue with Order ${params.orderRef}`);
  const reportIssueUrl = `mailto:${BUSINESS.email}?subject=${issueSubject}`;

  const html = `
    <div style="font-family: sans-serif; color: #0b0e12; max-width: 560px; margin: 0 auto; line-height: 1.5;">
      <h2 style="color: #082848;">Order Confirmed — ${params.orderRef}</h2>
      <p>Thank you for your order with <strong>SiteFindr</strong>. Your exclusive lock is now active, and your Google Sheet + Google My Maps link will be delivered within <strong>24 hours</strong>.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
        <tr><td style="padding: 6px 0; color: #555;">Order ID</td><td style="padding: 6px 0; font-weight: 600;">${params.orderRef}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Transaction ID</td><td style="padding: 6px 0;">${params.paymentId}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Pin Code</td><td style="padding: 6px 0;">${params.pincode}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Plan & Sites</td><td style="padding: 6px 0; text-transform: capitalize;">${planDescription}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Exclusive Lock</td><td style="padding: 6px 0;">${params.lockDays} days</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Base + 18% GST</td><td style="padding: 6px 0;">₹${baseInr} + ₹${gstInr}</td></tr>
        <tr><td style="padding: 6px 0; color: #555; font-weight: 600;">Total Paid</td><td style="padding: 6px 0; font-weight: 700;">₹${totalInr}</td></tr>
      </table>
      ${
        params.invoicePdf
          ? `<p style="font-size: 13px;">Your GST tax invoice is attached to this email.</p>`
          : `<p style="font-size: 13px;">Your GST tax invoice will follow separately.</p>`
      }
      <p style="font-size: 12px; color: #666; margin-top: 24px;">
        Need help? <a href="${reportIssueUrl}" style="color: #082848;">Report an issue</a> with your Order ID (${params.orderRef}) and Transaction ID.
      </p>
    </div>
  `;

  const payload: Record<string, unknown> = {
    from,
    to: [params.to],
    reply_to: BUSINESS.email,
    subject: `SiteFindr Order Confirmed (${params.orderRef})`,
    html,
  };

  if (params.invoicePdf) {
    payload.attachments = [
      {
        filename: `${params.orderRef}-GST-Invoice.pdf`,
        content: params.invoicePdf.toString("base64"),
      },
    ];
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    console.error("Resend email failed:", res.status, await res.text());
  }
}