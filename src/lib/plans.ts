export type Plan = {
  id: "basic" | "advanced" | "super" | "custom";
  name: string;
  price: number | null; // rupees; null = contact us
  sites: number | null;
  radiusKm: number | null;
  lockDays: number;
  blurb: string;
};

export const LOCK_30_ADDON = 299;

export const plans: Plan[] = [
  { id: "basic", name: "Basic", price: 999, sites: 10, radiusKm: 1, lockDays: 15, blurb: "Try SiteFindr in one neighbourhood." },
  { id: "advanced", name: "Advanced", price: 1699, sites: 20, radiusKm: 1, lockDays: 15, blurb: "More sites in the same 1 km area." },
  { id: "super", name: "Super", price: 2399, sites: 35, radiusKm: 3, lockDays: 15, blurb: "Wider coverage across a 3 km radius." },
  { id: "custom", name: "Custom", price: null, sites: null, radiusKm: null, lockDays: 0, blurb: "Your area, volume, stages and lock period." },
];

export const WHATSAPP = "917635874931";