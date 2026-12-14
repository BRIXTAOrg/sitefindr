declare global {
  interface Window {
    clarity?: (command: string, ...args: unknown[]) => void;
  }
}

export type TrackTags = {
  pin?: string;
  plan?: string;
};

const ALLOWED_PLANS = new Set(["trial", "basic", "advanced", "super", "custom"]);

/**
 * Fires a Microsoft Clarity custom event and optional safe tags (`pin`, `plan`).
 * Strictly never accepts or forwards personal data. Safe no-op on server or if blocked.
 */
export function track(event: string, tags?: TrackTags): void {
  if (typeof window === "undefined") return;

  try {
    const clarity = window.clarity;
    if (typeof clarity !== "function") return;

    if (tags) {
      if (typeof tags.pin === "string" && /^[0-9]{6}$/.test(tags.pin.trim())) {
        clarity("set", "pin", tags.pin.trim());
      }
      if (typeof tags.plan === "string") {
        const cleanPlan = tags.plan.trim().toLowerCase();
        if (ALLOWED_PLANS.has(cleanPlan)) {
          clarity("set", "plan", cleanPlan);
        }
      }
    }

    if (typeof event === "string" && event.trim().length > 0) {
      clarity("event", event.trim());
    }
  } catch {
    // Never throw from analytics
  }
}