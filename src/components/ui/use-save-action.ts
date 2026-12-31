"use client";

import {
  unstable_isUnrecognizedActionError,
  unstable_rethrow,
} from "next/navigation";
import { useActionState } from "react";
import type { FormState } from "@/features/auth/form-state";

const unconfirmed =
  "Das Speichern wurde nicht bestätigt, vielleicht wegen deiner Internetverbindung. Ob gespeichert wurde, ist nicht sicher. Deine Eingaben bleiben erhalten. Bitte versuche es erneut.";
const updated =
  "LifeOS wurde inzwischen aktualisiert. Bitte lade die Seite neu und trage deine Angaben erneut ein.";

// Thrown while rendering, a failed save would replace the form and its id.
// Only a request that fails is caught; one that stalls stays pending until
// the browser gives up.
export function useSaveAction<State extends FormState>(
  save: (previous: Awaited<State>, form: FormData) => Promise<State>,
) {
  return useActionState(
    // The server renders the plain action: it also submits before hydration.
    typeof window === "undefined"
      ? save
      : async (previous: Awaited<State>, form: FormData): Promise<State> => {
          try {
            return await save(previous, form);
          } catch (error) {
            // The redirect after a successful save arrives as a rejection, too.
            unstable_rethrow(error);
            // Sound as long as the further fields of State are optional.
            return {
              status: "error",
              message: unstable_isUnrecognizedActionError(error)
                ? updated
                : unconfirmed,
            } as Awaited<State>;
          }
        },
    { status: "idle" } as Awaited<State>,
  );
}
