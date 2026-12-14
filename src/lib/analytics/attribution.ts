export type Attribution = {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  landing_path: string | null;
  referrer_host: string | null;
};

const STORAGE_KEY = "sf_attr";

function readParam(params: URLSearchParams, key: string): string | null {
  const val = params.get(key)?.trim();
  return val ? val : null;
}

function getReferrerHost(): string | null {
  try {
    if (!document.referrer) return null;
    const refHost = new URL(document.referrer).hostname.toLowerCase();
    const ownHost = window.location.hostname.toLowerCase();
    if (!refHost || refHost === ownHost) return null;
    return refHost;
  } catch {
    return null;
  }
}

export function getAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Attribution>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      utm_source: typeof parsed.utm_source === "string" ? parsed.utm_source : null,
      utm_medium: typeof parsed.utm_medium === "string" ? parsed.utm_medium : null,
      utm_campaign: typeof parsed.utm_campaign === "string" ? parsed.utm_campaign : null,
      utm_content: typeof parsed.utm_content === "string" ? parsed.utm_content : null,
      utm_term: typeof parsed.utm_term === "string" ? parsed.utm_term : null,
      landing_path: typeof parsed.landing_path === "string" ? parsed.landing_path : null,
      referrer_host: typeof parsed.referrer_host === "string" ? parsed.referrer_host : null,
    };
  } catch {
    return null;
  }
}

/**
 * Captures UTM parameters, landing pathname, and external referrer hostname into
 * sessionStorage (`sf_attr`). First touch wins, except an empty-UTM session is
 * replaced if a later URL carries `utm_source`. No cookies used.
 */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;

  try {
    const params = new URLSearchParams(window.location.search);
    const incoming: Attribution = {
      utm_source: readParam(params, "utm_source"),
      utm_medium: readParam(params, "utm_medium"),
      utm_campaign: readParam(params, "utm_campaign"),
      utm_content: readParam(params, "utm_content"),
      utm_term: readParam(params, "utm_term"),
      landing_path: window.location.pathname || "/",
      referrer_host: getReferrerHost(),
    };

    const existing = getAttribution();

    if (!existing || (!existing.utm_source && incoming.utm_source)) {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(incoming));
    }
  } catch {
    // Ignore storage errors (private mode, blocked storage, etc.)
  }
}