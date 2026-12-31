import "server-only";
import {
  isAuthApiError,
  isAuthError,
  isAuthSessionMissingError,
} from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { isFreshCodeSession } from "@/domain/auth";
import type { FormState } from "@/features/auth/form-state";
import {
  createSupabaseReadClient,
  createSupabaseServerClient,
} from "@/server/supabase";

/**
 * True if Auth itself refused: wrong input or an ended session. A rate limit,
 * an outage, a used-up quota (402), too many renewals at once (409) or a
 * gateway page says nothing about either.
 */
export function authRefused(error: unknown) {
  return (
    isAuthSessionMissingError(error) ||
    (isAuthApiError(error) && [400, 401, 403, 404, 422].includes(error.status))
  );
}

export function authUnreachable(error: unknown) {
  if (!isAuthError(error)) return false;
  // A page instead of JSON comes from a gateway in front of Auth.
  if (error.name === "AuthUnknownError") return true;
  const status = error.status ?? -1;
  // Not 500, 501, 504: Auth also sends them after looking the address up.
  // With 0, 502, 520 and 524 Auth may still have got the request; from here
  // that cannot be told apart, and a retry then leads to the code page.
  return [0, 502, 503].includes(status) || status >= 520;
}

class SessionUnavailable extends Error {}

export async function requireIdentity(writable = false) {
  const reader = await createSupabaseReadClient();
  const { data, error } = await reader.auth.getUser();
  // The error page offers a retry; the login page would look like a lost session.
  if (error && !authRefused(error))
    throw new SessionUnavailable("Session could not be checked.");
  if (!data.user) redirect("/auth/login");
  // Only now: just creating a client that can write cookies already renews an
  // expired session, and deletes it when that fails for any reason.
  const supabase = writable ? await createSupabaseServerClient() : reader;
  return { supabase, user: data.user };
}

export const sessionUnavailable: FormState = {
  status: "error",
  message:
    "Speichern ist gerade nicht möglich. Deine Eingaben bleiben erhalten. Bitte versuche es in ein paar Minuten erneut.",
};

/**
 * For every action behind useSaveAction: null instead of a throw. The error
 * page drops typed input, and the hook reports a throw as a lost answer.
 */
export async function formIdentity() {
  try {
    return await requireIdentity(true);
  } catch (error) {
    if (error instanceof SessionUnavailable) return null;
    // Also the redirect to the login page.
    throw error;
  }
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
