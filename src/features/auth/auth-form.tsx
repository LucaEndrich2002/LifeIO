"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFirstError } from "@/components/ui/use-first-error";
import type { AuthMode, FormState } from "@/features/auth/form-state";

export function AuthForm({
  mode,
  action,
  submitLabel,
  requireCurrentPassword,
}: {
  mode: AuthMode;
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  requireCurrentPassword?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  const formRef = useFirstError(state);
  const [values, setValues] = useState({
    email: state.email ?? "",
    currentPassword: "",
    password: "",
    token: "",
  });
  // The server also asks when an e-mail-code session expired meanwhile. Keep
  // the field from then on, even after other errors or while it is empty.
  const [askedCurrent, setAskedCurrent] = useState(false);
  if (state.errors?.currentPassword && !askedCurrent) setAskedCurrent(true);
  const fields = [
    ...(mode !== "password"
      ? [
          {
            name: "email" as const,
            label: "E-Mail-Adresse",
            type: "email",
            autoComplete: "email",
            maxLength: 254,
          },
        ]
      : []),
    ...(mode === "password" && (requireCurrentPassword || askedCurrent)
      ? [
          {
            name: "currentPassword" as const,
            label: "Aktuelles Passwort",
            type: "password",
            autoComplete: "current-password",
            maxLength: 128,
          },
        ]
      : []),
    ...(["login", "signup", "password", "confirm", "recovery"].includes(mode)
      ? [
          {
            name: "password" as const,
            label:
              mode === "password" || mode === "recovery"
                ? "Neues Passwort"
                : "Passwort",
            type: "password",
            autoComplete: ["login", "confirm"].includes(mode)
              ? "current-password"
              : "new-password",
            maxLength: 128,
          },
        ]
      : []),
    ...(["confirm", "recovery"].includes(mode)
      ? [
          {
            name: "token" as const,
            label: "Bestätigungscode",
            type: "text",
            autoComplete: "one-time-code",
            maxLength: 6,
          },
        ]
      : []),
  ];
  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}
      noValidate
      className="space-y-5"
    >
      {fields.map((field) => (
        <Field
          key={field.name}
          id={field.name}
          label={field.label}
          help={
            field.name !== "password" || mode === "login"
              ? undefined
              : mode === "confirm"
                ? "Das Passwort aus deiner Registrierung. Damit meldest du dich künftig an."
                : "12 bis 72 Zeichen. Ein Passwortmanager hilft dir dabei."
          }
          helpId="password-help"
          error={state.errors?.[field.name]}
        >
          {(control) => (
            <Input
              {...control}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              required
              maxLength={field.maxLength}
              minLength={
                field.name === "password" && mode !== "login" ? 12 : undefined
              }
              inputMode={field.name === "token" ? "numeric" : undefined}
              pattern={field.name === "token" ? "[0-9]{6}" : undefined}
              value={values[field.name]}
              onChange={({ target: { value } }) =>
                setValues((current) => ({ ...current, [field.name]: value }))
              }
            />
          )}
        </Field>
      ))}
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
        type="submit"
        size="lg"
        aria-disabled={pending}
        onClick={(event) => {
          if (event.detail) event.currentTarget.focus();
        }}
        className="w-full aria-disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Einen Moment …" : submitLabel}
      </Button>
    </form>
  );
}
