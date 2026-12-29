import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/env/public";
import { createContentSecurityPolicy } from "@/server/content-security-policy";
import { authRefused } from "@/server/identity";
import { sessionCookieOptions } from "@/server/session-cookies";
import { renewUntil } from "@/server/supabase";

// Other sites learn nothing. "no-referrer" would also send "Origin: null" with
// our own forms before hydration, and Next.js refuses such Server Actions.
const referrerPolicy = "same-origin";

export async function proxy(request: NextRequest) {
  const { nonce, policy } = createContentSecurityPolicy();
  const privateRoute = /^\/(auth|account)(\/|$)/.test(request.nextUrl.pathname);
  function nextResponse() {
    // Read current headers again after Supabase refreshes the request cookies.
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("Content-Security-Policy", policy);
    const next = NextResponse.next({ request: { headers } });
    next.headers.set("Content-Security-Policy", policy);
    // Never reuse HTML with a nonce or personalized data across requests.
    next.headers.set("Cache-Control", "private, no-store, max-age=0");
    if (privateRoute) next.headers.set("Referrer-Policy", referrerPolicy);
    return next;
  }
  let response = nextResponse();
  // Public pages get the same browser protection without contacting Auth.
  if (!privateRoute) return response;
  const { url, publishableKey } = getSupabasePublicEnv();
  let endSession: (() => void) | undefined;
  const supabase = createServerClient(url, publishableKey, {
    global: { fetch: renewUntil(Date.now() + 2_000) },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        const write = () => {
          for (const { name, value } of items) request.cookies.set(name, value);
          const previousCookies = response.cookies.getAll();
          response = nextResponse();
          for (const cookie of previousCookies) response.cookies.set(cookie);
          for (const { name, value, options } of items)
            response.cookies.set(
              name,
              value,
              sessionCookieOptions(options, url),
            );
          for (const [name, value] of Object.entries(headers))
            response.headers.set(name, value);
          response.headers.set("Content-Security-Policy", policy);
          response.headers.set("Cache-Control", "private, no-store, max-age=0");
          response.headers.set("Referrer-Policy", referrerPolicy);
        };
        if (items.some(({ value }) => value)) write();
        else endSession = write;
      },
    },
  });
  const { error } = await supabase.auth.getClaims();
  // The library also deletes an expired session when Auth is only overloaded.
  if (!error || authRefused(error)) endSession?.();
  return response;
}

export const config = {
  // Include RSC/prefetch requests and 404s (also the disabled /_next/image);
  // only static framework assets bypass CSP.
  matcher: ["/((?!_next/static/).*)"],
};
