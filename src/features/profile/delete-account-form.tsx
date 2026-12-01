"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { deleteAccount } from "@/server/auth-actions";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, {
    status: "idle",
  });
  const consentError = state.errors?.confirm;
  return (
    <form action={action} className="space-y-5">
      <Field
        id="delete_password"
        label="Aktuelles Passwort"
        error={state.errors?.password}
      >
        {(control) => (
          <Input
            {...control}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        )}
      </Field>
      <div>
        <ConfirmCheckbox
          name="confirm"
          required
          aria-invalid={consentError ? true : undefined}
          aria-describedby={consentError ? "delete_confirm-error" : undefined}
        >
          Ich verstehe, dass mein Konto und alle meine Daten in LifeOS endgültig
          gelöscht werden.
        </ConfirmCheckbox>
        {consentError ? (
          <p
            id="delete_confirm-error"
            className="mt-2 text-sm font-medium text-destructive"
          >
            <span className="sr-only">Fehler:</span> {consentError}
          </p>
        ) : null}
      </div>
      <FormAlert message={state.message} />
      <Button variant="destructive" size="lg" disabled={pending}>
        {pending ? "Konto wird gelöscht …" : "Konto endgültig löschen"}
      </Button>
    </form>
  );
}
