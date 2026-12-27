"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  ConfirmCheckbox,
  Field,
  FieldError,
  Input,
} from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { deleteAccount } from "@/server/auth-actions";

const consentErrorId = "delete_confirm-error";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, {
    status: "idle",
  });
  const consentError = state.errors?.confirm;
  return (
    <form
      action={action}
      autoComplete="off"
      onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}
      className="space-y-5"
    >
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
          aria-describedby={consentError ? consentErrorId : undefined}
        >
          Ich verstehe, dass mein Konto und alle meine Daten in LifeOS endgültig
          gelöscht werden.
        </ConfirmCheckbox>
        {consentError ? (
          <FieldError id={consentErrorId}>{consentError}</FieldError>
        ) : null}
      </div>
      {/* A new alert after each answer, so a repeated error is announced again.
          Meanwhile the old one keeps its place, or the button would jump. */}
      <FormAlert
        key={String(pending)}
        message={state.message}
        className={pending ? "invisible" : undefined}
      />
      {/* `disabled` would drop the focus; Safari does not focus on click.
          Enter also arrives as a click, but the focus belongs in its field. */}
      <Button
        variant="destructive"
        size="lg"
        aria-disabled={pending}
        onClick={(event) => {
          if (event.detail) event.currentTarget.focus();
        }}
        className="aria-disabled:opacity-60"
      >
        {pending ? "Konto wird gelöscht …" : "Konto endgültig löschen"}
      </Button>
    </form>
  );
}
