import "server-only";
import {
  isAuthApiError,
  isAuthSessionMissingError,
} from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { isFreshCodeSession } from "@/domain/auth";
import {
  createSupabaseReadClient,
  createSupabaseServerClient,
} from "@/server/supabase";

/**
 * True if Auth itself refused: wrong input or an ended session. A rate limit,
 * an outage or a gateway page says nothing about either.
 */
export function authRefused(error: unknown) {
  return (
    isAuthSessionMissingError(error) ||
    (isAuthApiError(error) && error.status < 500 && error.status !== 429)
  );
}

export async function requireIdentity(writable = false) {
  const supabase = await (writable
    ? createSupabaseServerClient()
    : createSupabaseReadClient());
  const { data, error } = await supabase.auth.getUser();
  // The error page offers a retry; the login page would look like a lost session.
  if (error && !authRefused(error))
    throw new Error("Session could not be checked.");
  if (!data.user) redirect("/auth/login");
  return { supabase, user: data.user };
}

/** False only right after an e-mail-code sign-in; any doubt asks for it. */
export async function passwordChangeNeedsCurrent(
  supabase: Awaited<ReturnType<typeof createSupabaseReadClient>>,
) {
  const { data, error } = await supabase.auth.getClaims();
  return (
    Boolean(error) ||
    !data ||
    !isFreshCodeSession(data.claims.amr, Math.floor(Date.now() / 1000))
  );
}
