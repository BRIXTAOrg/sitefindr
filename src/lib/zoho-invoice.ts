const ZOHO_ACCOUNTS_URL = "https://accounts.zoho.in/oauth/v2/token";
const ZOHO_API_BASE = "https://www.zohoapis.in/invoice/v3";

const STATE_CODES: Record<string, string> = {
  "andhra pradesh": "AD",
  "arunachal pradesh": "AR",
  assam: "AS",
  bihar: "BR",
  chhattisgarh: "CG",
  delhi: "DL",
  goa: "GA",
  gujarat: "GJ",
  haryana: "HR",
  "himachal pradesh": "HP",
  jharkhand: "JH",
  karnataka: "KA",
  kerala: "KL",
  "madhya pradesh": "MP",
  maharashtra: "MH",
  manipur: "MN",
  meghalaya: "ML",
  mizoram: "MZ",
  nagaland: "NL",
  odisha: "OR",
  punjab: "PB",
  rajasthan: "RJ",
  sikkim: "SK",
  "tamil nadu": "TN",
  telangana: "TS",
  tripura: "TR",
  "uttar pradesh": "UP",
  uttarakhand: "UK",
  "west bengal": "WB",
};

const GSTIN_PREFIX_TO_STATE: Record<string, string> = {
  "12": "AR",
  "18": "AS",
  "10": "BR",
  "07": "DL",
  "24": "GJ",
  "06": "HR",
  "29": "KA",
  "32": "KL",
  "27": "MH",
  "14": "MN",
  "17": "ML",
  "15": "MZ",
  "13": "NL",
  "21": "OR",
  "08": "RJ",
  "11": "SK",
  "33": "TN",
  "36": "TS",
  "16": "TR",
  "09": "UP",
  "19": "WB",
};

function resolveStateCode(billingState?: string | null, gstin?: string | null): string {
  const cleanGstin = (gstin || "").trim().toUpperCase();
  if (cleanGstin.length >= 2 && GSTIN_PREFIX_TO_STATE[cleanGstin.slice(0, 2)]) {
    return GSTIN_PREFIX_TO_STATE[cleanGstin.slice(0, 2)];
  }
  const normalized = (billingState || "").trim().toLowerCase();
  if (normalized.length === 2) return normalized.toUpperCase();
  return STATE_CODES[normalized] || "AS";
}

async function getZohoAccessToken(): Promise<string> {
  const clientId = process.env.ZOHO_INVOICE_SELF_CLIENT_ID;
  const clientSecret = process.env.ZOHO_INVOICE_SELF_CLIENT_SECRET;
  const refreshToken = process.env.ZOHO_INVOICE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Missing Zoho Invoice OAuth credentials.");
  }

  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
  });

  const res = await fetch(ZOHO_ACCOUNTS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Zoho token refresh failed: ${JSON.stringify(data)}`);
  }
  return data.access_token as string;
}

async function zohoFetch<T>(
  path: string,
  accessToken: string,
  orgId: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${ZOHO_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Zoho-oauthtoken ${accessToken}`,
      "X-com-zoho-invoice-organizationid": orgId,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  const data = await res.json();
  if (!res.ok || (typeof data.code === "number" && data.code !== 0)) {
    throw new Error(`Zoho API ${path} failed: ${JSON.stringify(data)}`);
  }
  return data as T;
}

export interface CreateZohoInvoiceParams {
  orderRef: string;
  paymentId: string;
  email: string;
  whatsapp: string;
  pincode: string;
  plan: string;
  siteCount: number;
  lockDays: number;
  basePaise: number;
  gstPaise: number;
  gstin?: string | null;
  billingState?: string | null;
}

export async function createZohoGstInvoicePdf(
  params: CreateZohoInvoiceParams
): Promise<Buffer | null> {
  const orgId = process.env.ZOHO_INVOICE_ORG_ID;
  if (!orgId || !process.env.ZOHO_INVOICE_REFRESH_TOKEN) {
    console.warn("Zoho Invoice env vars missing; skipping GST invoice generation.");
    return null;
  }

  const accessToken = await getZohoAccessToken();
  const stateCode = resolveStateCode(params.billingState, params.gstin);
  const isAssam = stateCode === "AS";
  const cleanGstin = (params.gstin || "").trim().toUpperCase();

  // 1. Find or create Zoho customer by email
  const searchRes = await zohoFetch<{ contacts?: Array<{ contact_id: string }> }>(
    `/contacts?email=${encodeURIComponent(params.email)}`,
    accessToken,
    orgId
  );

  let customerId = searchRes.contacts?.[0]?.contact_id;
  if (!customerId) {
    const createdContact = await zohoFetch<{ contact: { contact_id: string } }>(
      "/contacts",
      accessToken,
      orgId,
      {
        method: "POST",
        body: JSON.stringify({
          contact_name: params.email,
          contact_type: "customer",
          gst_treatment: cleanGstin ? "business_gst" : "consumer",
          ...(cleanGstin ? { gst_no: cleanGstin } : {}),
          place_of_contact: stateCode,
          contact_persons: [
            {
              email: params.email,
              phone: params.whatsapp,
              is_primary_contact: true,
            },
          ],
        }),
      }
    );
    customerId = createdContact.contact.contact_id;
  }

  // 2. Resolve 18% GST tax_id (intra-state CGST+SGST vs inter-state IGST)
  const taxSpec = isAssam ? "intra" : "inter";
  const taxList = await zohoFetch<{
    taxes?: Array<{
      tax_id: string;
      tax_percentage: number;
      tax_specification?: string;
    }>;
  }>("/settings/taxes", accessToken, orgId);

  const matchedTax = taxList.taxes?.find(
    (t) => Number(t.tax_percentage) === 18 && t.tax_specification === taxSpec
  );

  // 3. Build line items matching the exact checkout split
  const sacCode = process.env.ZOHO_INVOICE_SAC_CODE || "998313";
  const isTrial = params.plan === "trial";
  const hasLockAddon = !isTrial && params.lockDays === 30 && params.basePaise > 29900;
  const lockAddonInr = hasLockAddon ? 299 : 0;
  const planBaseInr = Math.round((params.basePaise / 100 - lockAddonInr) * 100) / 100;
  const planTitle = params.plan.charAt(0).toUpperCase() + params.plan.slice(1);

  const lineItems: Array<Record<string, unknown>> = [
    {
      name: `SiteFindr ${planTitle} Plan (Pin ${params.pincode})`,
      description: isTrial
        ? `Satellite-detected construction site lead (1 qualified site, ${params.lockDays}-day exclusive lock)`
        : `Satellite-detected construction site leads (up to ${params.siteCount} active sites, ${params.lockDays}-day exclusive lock)`,
      rate: planBaseInr,
      quantity: 1,
      hsn_or_sac: sacCode,
      ...(matchedTax ? { tax_id: matchedTax.tax_id } : {}),
    },
  ];

  if (hasLockAddon) {
    lineItems.push({
      name: "30-Day Exclusive Area Lock Add-on",
      description: `Extends exclusive site lock for order ${params.orderRef} from 15 to 30 days`,
      rate: lockAddonInr,
      quantity: 1,
      hsn_or_sac: sacCode,
      ...(matchedTax ? { tax_id: matchedTax.tax_id } : {}),
    });
  }

  // IST YYYY-MM-DD
  const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // 4. Create invoice
  const invoiceRes = await zohoFetch<{
    invoice: { invoice_id: string; total: number };
  }>("/invoices", accessToken, orgId, {
    method: "POST",
    body: JSON.stringify({
      customer_id: customerId,
      reference_number: params.orderRef,
      date: istDate,
      payment_terms: 0,
      is_inclusive_tax: false,
      gst_treatment: cleanGstin ? "business_gst" : "consumer",
      ...(cleanGstin ? { gst_no: cleanGstin } : {}),
      place_of_supply: stateCode,
      line_items: lineItems,
      notes: `Razorpay Payment ID: ${params.paymentId} | Order Ref: ${params.orderRef}`,
    }),
  });

  const invoiceId = invoiceRes.invoice.invoice_id;
  const invoiceTotal = invoiceRes.invoice.total;

  // 5. Mark Sent & record Razorpay payment so the PDF is stamped PAID (no DRAFT watermark)
  await zohoFetch(`/invoices/${invoiceId}/status/sent`, accessToken, orgId, {
    method: "POST",
  });

  await zohoFetch("/customerpayments", accessToken, orgId, {
    method: "POST",
    body: JSON.stringify({
      customer_id: customerId,
      payment_mode: "Online Payment",
      amount: invoiceTotal,
      date: istDate,
      reference_number: params.paymentId,
      invoices: [{ invoice_id: invoiceId, amount_applied: invoiceTotal }],
    }),
  });

  // 6. Download PDF buffer
  const pdfRes = await fetch(`${ZOHO_API_BASE}/invoices/${invoiceId}?accept=pdf`, {
    headers: {
      Authorization: `Zoho-oauthtoken ${accessToken}`,
      "X-com-zoho-invoice-organizationid": orgId,
    },
  });

  if (!pdfRes.ok) {
    throw new Error(`Zoho PDF download failed (${pdfRes.status})`);
  }

  return Buffer.from(await pdfRes.arrayBuffer());
}