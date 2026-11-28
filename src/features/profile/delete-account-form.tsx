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
      <ConfirmCheckbox name="confirm" required>
        Ich verstehe, dass mein Konto und alle meine Daten in LifeOS endgültig
        gelöscht werden.
      </ConfirmCheckbox>
      <FormAlert message={state.message} />
      <Button variant="destructive" size="lg" disabled={pending}>
        {pending ? "Konto wird gelöscht …" : "Konto endgültig löschen"}
      </Button>
    </form>
  );
}
