type FetchOpts = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  cache?: RequestCache;
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
};

/**
 * Server-only PostgREST client for the `sitefindr` schema.
 * Never import this in client components.
 * Defaults to no-store; pass `next: { revalidate: 300 }` only for safe, public read queries.
 */
export async function pgrst<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  const method = opts.method ?? "GET";
  const isWrite = method !== "GET";
  const isCacheableRead = !isWrite && opts.next?.revalidate !== undefined;

  const init: RequestInit & { next?: FetchOpts["next"] } = {
    method,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      ...(isWrite
        ? { "Content-Profile": "sitefindr", Prefer: "return=representation" }
        : { "Accept-Profile": "sitefindr" }),
      ...opts.headers,
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  };

  if (isCacheableRead) {
    init.next = opts.next;
  } else {
    init.cache = opts.cache ?? "no-store";
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, init);

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PostgREST ${method} ${path} failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as T;
}