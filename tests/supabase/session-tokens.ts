import { createHmac } from "node:crypto";
import { testPublicKey, testSupabaseUrl } from "./fixtures";

// The local stack's own JWT secret (supabase status). It stays in this test
// process; the app server never receives it (playwright.auth.config.ts).
const secret = process.env.LIFEOS_TEST_JWT_SECRET;
if (!secret) throw new Error("Use the local Supabase test runner.");
const jwtSecret: string = secret;

export type TokenClaims = { sub: string; session_id: string; exp: number };

/** Claims of a token issued by local Auth, read without verifying it. */
export function tokenClaims(token: string) {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("Expected a JWT.");
  return JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8"),
  ) as TokenClaims;
}

/**
 * Copy of a real access token with only `exp` changed: same `sub`, same
 * `session_id`, signed HS256 without `kid` with the local JWT secret. Auth and
 * the Data API accept such tokens locally, so with a future `exp` the copy is
 * a positive control and with a past `exp` only the expiry can reject it.
 */
export function resignAccessToken(token: string, exp: number) {
  const unsigned = [
    { alg: "HS256", typ: "JWT" },
    { ...tokenClaims(token), exp },
  ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const signature = createHmac("sha256", jwtSecret)
    .update(unsigned)
    .digest("base64url");
  return `${unsigned}.${signature}`;
}

/** Raw request to local Auth or the Data API. Tokens stay in memory. */
export async function supabaseRequest(
  path: `/auth/v1/${string}` | `/rest/v1/${string}`,
  {
    token,
    body,
    method,
  }: { token?: string; body?: unknown; method?: string } = {},
) {
  const response = await fetch(`${testSupabaseUrl}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    redirect: "error",
    headers: {
      apikey: testPublicKey,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

/** Exchange a refresh token at local Auth, as auth-js does. */
export const refreshTokenGrant = (refreshToken: string) =>
  supabaseRequest("/auth/v1/token?grant_type=refresh_token", {
    body: { refresh_token: refreshToken },
  });
