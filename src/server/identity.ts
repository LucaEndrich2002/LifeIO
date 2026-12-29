import "server-only";
import {
  isAuthApiError,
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

/** For forms with typed input: null instead of the error page, which drops it. */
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
