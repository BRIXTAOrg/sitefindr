const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

type FetchOpts = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  cache?: RequestCache;
};

/**
 * Server-only PostgREST client for the `sitefindr` schema.
 * Never import this in client components.
 */
export async function pgrst<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const isWrite = method !== "GET";

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    cache: opts.cache ?? "no-store",
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(isWrite
        ? { "Content-Profile": "sitefindr", Prefer: "return=representation" }
        : { "Accept-Profile": "sitefindr" }),
      ...opts.headers,
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PostgREST ${method} ${path} failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as T;
}