import { pgrst } from "../postgrest";

export type OrdersByHourRow = {
  dow: number;
  hour: number;
  checkouts: number;
  paid: number;
};

export type CampaignReportRow = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  checkouts: number;
  paid: number;
  paid_pct: number | null;
  revenue_paise: number;
};

export type PlanPinReportRow = {
  plan: string;
  pincode: string;
  checkouts: number;
  paid: number;
};

export async function getOrdersByHourReport(): Promise<OrdersByHourRow[]> {
  return pgrst<OrdersByHourRow[]>("rpc/report_orders_by_hour", {
    method: "GET",
    cache: "no-store",
  });
}

export async function getCampaignReport(days = 30): Promise<CampaignReportRow[]> {
  const safeDays = Math.max(1, Math.min(365, Math.floor(days)));
  return pgrst<CampaignReportRow[]>(
    `rpc/report_campaigns?p_days=${safeDays}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function getPlanPinReport(days = 30): Promise<PlanPinReportRow[]> {
  const safeDays = Math.max(1, Math.min(365, Math.floor(days)));
  return pgrst<PlanPinReportRow[]>(
    `rpc/report_plan_pin?p_days=${safeDays}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}