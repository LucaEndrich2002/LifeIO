import "server-only";
import { redirect } from "next/navigation";
import { isFreshCodeSession } from "@/domain/auth";
import {
  createSupabaseReadClient,
  createSupabaseServerClient,
} from "@/server/supabase";

export async function requireIdentity(writable = false) {
  const supabase = await (writable
    ? createSupabaseServerClient()
    : createSupabaseReadClient());
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/auth/login");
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
