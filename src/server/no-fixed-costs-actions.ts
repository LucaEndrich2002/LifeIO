"use server";
import "server-only";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/auth/form-state";
import { throwIfDisturbed } from "@/server/database-error";
import { formIdentity, sessionUnavailable } from "@/server/identity";

/** States "Ich habe keine Fixkosten" after the setup, or takes it back. */
export async function setNoFixedCosts(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const identity = await formIdentity();
  if (!identity) return sessionUnavailable;
  const { supabase } = identity;
  const stated = form.get("stated");
  if (stated !== "yes" && stated !== "no")
    return {
      status: "error",
      message: "Ungültiger Formularstand. Bitte lade die Seite neu.",
    };
  try {
    const { error } = await supabase.rpc("set_no_fixed_costs", {
      p_stated: stated === "yes",
    });
    throwIfDisturbed(error);
    if (error)
      return {
        status: "error",
        message:
          "Deine Angabe wurde nicht gespeichert. Bitte lade den aktuellen Stand neu.",
      };
  } catch {
    return {
      status: "error",
      message:
        "Die Verbindung wurde unterbrochen. Bitte lade den aktuellen Stand neu.",
    };
  }
  revalidatePath("/account", "layout");
  return {
    status: "success",
    message:
      stated === "yes"
        ? "Deine Angabe ist gespeichert."
        : "Deine Angabe ist zurückgenommen.",
  };
}
