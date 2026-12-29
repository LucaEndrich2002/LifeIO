import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "@/lib/env/public";
import { sessionCookieOptions } from "@/server/session-cookies";
import type { Database } from "@/types/database";

/**
 * auth-js repeats a failed renewal of the session for 25 seconds. From `until`
 * on, this fetch answers further attempts itself with 429, which ends them. An
 * attempt under way is never cut off: Auth may already have replaced the token.
 */
export function renewUntil(until: number): typeof fetch {
  return async (input, init) =>
    Date.now() >= until && String(input).includes("grant_type=refresh_token")
      ? Response.json({}, { status: 429 })
      : fetch(input, init);
}

/** Writable adapter: only for Server Actions and Route Handlers. */
export async function createSupabaseServerClient(until = Infinity) {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicEnv();

  return createServerClient<Database>(url, publishableKey, {
    global: { fetch: renewUntil(until) },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        for (const { name, value, options } of items) {
          cookieStore.set(name, value, sessionCookieOptions(options, url));
        }
      },
    },
  });
}

/** Proxy refreshes cookies before RSC rendering. This adapter never silently catches writes. */
export async function createSupabaseReadClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicEnv();
  return createServerClient<Database>(url, publishableKey, {
    // Never renews: only the proxy can hand the new cookie to the browser.
    global: { fetch: renewUntil(0) },
    cookies: { getAll: () => cookieStore.getAll() },
  });
}
