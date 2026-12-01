import "server-only";
import type { CookieOptions } from "@supabase/ssr";

/** Longest life of an unused session; every token refresh rewrites the cookies. */
export const sessionCookieMaxAge = 30 * 24 * 60 * 60;

/**
 * @supabase/ssr 0.12.7 writes `httpOnly: false` and 400 days and ignores
 * `cookieOptions.maxAge`, so both `setAll` adapters harden every write here.
 * No browser code reads the session; deletions keep `maxAge: 0`.
 */
export function sessionCookieOptions(
  options: CookieOptions,
  supabaseUrl: string,
): CookieOptions {
  return {
    ...options,
    httpOnly: true,
    secure: new URL(supabaseUrl).protocol === "https:",
    maxAge: Math.min(
      options.maxAge ?? sessionCookieMaxAge,
      sessionCookieMaxAge,
    ),
  };
}
