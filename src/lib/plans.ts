export type PlanId = "trial" | "basic" | "advanced" | "super" | "custom";
export type PaidPlanId = Exclude<PlanId, "custom">;

export type Plan = {
  id: PlanId;
  name: string;
  price: number | null; // rupees; null = contact us
  sites: number | null;
  radiusKm: number | null;
  lockDays: number;
  allowLock30: boolean;
  blurb: string;
};

export const LOCK_30_ADDON = 299;
export const GST_RATE = 0.18;

export const plans: Plan[] = [
  {
    id: "trial",
    name: "Trial",
    price: 49,
    sites: 1,
    radiusKm: null,
    lockDays: 15,
    allowLock30: false,
    blurb: "1 qualified site in your chosen pin code. One trial per WhatsApp number and email.",
  },
  {
    id: "basic",
    name: "Basic",
    price: 999,
    sites: 10,
    radiusKm: 1,
    lockDays: 15,
    allowLock30: true,
    blurb: "Up to 10 active sites within 1 km.",
  },
  {
    id: "advanced",
    name: "Advanced",
    price: 1699,
    sites: 20,
    radiusKm: 1,
    lockDays: 15,
    allowLock30: true,
    blurb: "More sites in the same 1 km radius.",
  },
  {
    id: "super",
    name: "Super",
    price: 2399,
    sites: 35,
    radiusKm: 3,
    lockDays: 15,
    allowLock30: true,
    blurb: "Wider coverage across a 3 km radius.",
  },
  {
    id: "custom",
    name: "Custom",
    price: null,
    sites: null,
    radiusKm: null,
    lockDays: 0,
    allowLock30: false,
    blurb: "Your area, volume, stages and lock period.",
  },
];

export const CHECKOUT_PLANS = [
  {
    id: "trial" as const,
    name: "Trial",
    sites: 1,
    price: 49,
    radius: "Pin code",
    radiusM: 1000,
    allowLock30: false,
  },
  {
    id: "basic" as const,
    name: "Basic",
    sites: 10,
    price: 999,
    radius: "1 km",
    radiusM: 1000,
    allowLock30: true,
  },
  {
    id: "advanced" as const,
    name: "Advanced",
    sites: 20,
    price: 1699,
    radius: "1 km",
    radiusM: 1000,
    allowLock30: true,
  },
  {
    id: "super" as const,
    name: "Super",
    sites: 35,
    price: 2399,
    radius: "3 km",
    radiusM: 3000,
    allowLock30: true,
  },
] as const;

export const WHATSAPP = "919678562180";