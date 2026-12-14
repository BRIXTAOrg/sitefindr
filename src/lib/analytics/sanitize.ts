import type { Attribution } from "./attribution";

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const ALLOWED_CHARS_RE = /[^a-zA-Z0-9 _\-.~/:]/g;

function cleanField(
  value: unknown,
  maxLen: number,
  options?: { lower?: boolean; mustStartWithSlash?: boolean; hostOnly?: boolean }
): string | null {
  if (typeof value !== "string") return null;

  let cleaned = value
    .replace(CONTROL_CHARS_RE, "")
    .replace(ALLOWED_CHARS_RE, "")
    .trim();

  if (!cleaned) return null;

  if (options?.mustStartWithSlash && !cleaned.startsWith("/")) {
    return null;
  }

  if (options?.hostOnly) {
    if (cleaned.includes("/") || cleaned.includes(" ")) {
      return null;
    }
    cleaned = cleaned.toLowerCase();
  }

  if (options?.lower) {
    cleaned = cleaned.toLowerCase();
  }

  cleaned = cleaned.slice(0, maxLen).trim();
  return cleaned || null;
}

/**
 * Server-side sanitizer for untrusted client attribution payloads.
 * Returns null for any invalid or empty field and enforces DB column limits.
 */
export function sanitizeAttribution(input: unknown): Attribution {
  const empty: Attribution = {
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    utm_content: null,
    utm_term: null,
    landing_path: null,
    referrer_host: null,
  };

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return empty;
  }

  const obj = input as Record<string, unknown>;

  return {
    utm_source: cleanField(obj.utm_source, 100, { lower: true }),
    utm_medium: cleanField(obj.utm_medium, 100, { lower: true }),
    utm_campaign: cleanField(obj.utm_campaign, 100),
    utm_content: cleanField(obj.utm_content, 100),
    utm_term: cleanField(obj.utm_term, 100),
    landing_path: cleanField(obj.landing_path, 200, { mustStartWithSlash: true }),
    referrer_host: cleanField(obj.referrer_host, 100, { hostOnly: true }),
  };
}