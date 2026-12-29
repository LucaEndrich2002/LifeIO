"use client";
import { useActionState, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import type { personalGoalMutationSchema } from "@/domain/personal-goals";
import type { FormState } from "@/features/auth/form-state";
import { savePersonalGoal } from "@/server/personal-goal-actions";

export type PersonalGoalInitial = z.output<
  typeof personalGoalMutationSchema
> & { name: string; deadline: string };
export function PersonalGoalForm({
  initial,
}: {
  initial: PersonalGoalInitial;
}) {
  const [state, action, pending] = useActionState(savePersonalGoal, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [values, setValues] = useState({
    name: initial.name,
    deadline: initial.deadline,
  });
  const destination =
    initial.operation === "create"
      ? "/account/goals?kind=personal"
      : `/account/goals/${initial.id}`;
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-4"
    >
      {(["id", "revision", "operation"] as const).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <legend className="sr-only">Persönliches Ziel</legend>
        {(["name", "deadline"] as const).map((key) => (
          <Field
            key={key}
            id={`personal-${key}`}
            label={key === "name" ? "Name des Ziels" : "Zieldatum (optional)"}
            error={state.errors?.[key]}
          >
            {(control) => (
              <Input
                {...control}
                name={key}
                type={key === "deadline" ? "date" : "text"}
                maxLength={key === "name" ? 160 : undefined}
                min={key === "deadline" ? "2000-01-01" : undefined}
                max={key === "deadline" ? "2100-12-31" : undefined}
                value={values[key]}
                onChange={({ target: { value } }) =>
                  setValues((current) => ({ ...current, [key]: value }))
                }
              />
            )}
          </Field>
        ))}
        <p className="text-sm text-muted-foreground">
          Deinen Fortschritt hältst du anschließend mit Meilensteinen fest.
        </p>
        <FormAlert
          message={state.message}
          // A new entry has no saved state, and leaving the form drops the input.
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : destination
          }
        />
        <Button size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Speichern …" : "Persönliches Ziel speichern"}
        </Button>
      </fieldset>
      <TextLink href={destination}>Abbrechen und zurück</TextLink>
    </form>
  );
}
