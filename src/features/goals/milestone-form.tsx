"use client";
import { useActionState, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import type { milestoneMutationSchema } from "@/domain/milestones";
import type { FormState } from "@/features/auth/form-state";
import { saveMilestone } from "@/server/milestone-actions";

export type MilestoneInitial = z.output<typeof milestoneMutationSchema> & {
  title: string;
};
export function MilestoneForm({ initial }: { initial: MilestoneInitial }) {
  const [state, action, pending] = useActionState(saveMilestone, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [title, setTitle] = useState(initial.title);
  const [confirmed, setConfirmed] = useState(false);
  const editing =
    initial.operation === "create" || initial.operation === "rename";
  const compact =
    initial.operation === "complete" || initial.operation === "reopen";
  const destination = `/account/goals/${initial.goal_id}${initial.return_page ? `?milestone_page=${initial.return_page}` : ""}#milestones`;
  const label = editing
    ? "Meilenstein speichern"
    : initial.operation === "remove"
      ? "Entfernen bestätigen"
      : initial.operation === "complete"
        ? "Als erledigt markieren"
        : "Wieder öffnen";
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-3"
    >
      {(["goal_id", "id", "revision", "operation", "return_page"] as const).map(
        (key) => (
          <input key={key} type="hidden" name={key} value={initial[key]} />
        ),
      )}
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <legend className="sr-only">
          {initial.title || "Neuer Meilenstein"}
        </legend>
        {editing && (
          <Field
            id={`milestone-${initial.id}`}
            label="Name des Meilensteins"
            error={state.errors?.title}
          >
            {(control) => (
              <Input
                {...control}
                name="title"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
        )}
        {initial.operation === "remove" && (
          <>
            <p className="break-words rounded-lg border bg-card p-4 text-sm">
              {initial.title}
            </p>
            <p className="text-sm text-muted-foreground">
              Der Meilenstein zählt danach nicht mehr zum
              Meilenstein-Fortschritt.
            </p>
            <ConfirmCheckbox
              name="confirm"
              value="yes"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            >
              Diesen Meilenstein entfernen
            </ConfirmCheckbox>
          </>
        )}
        <FormAlert
          message={state.message}
          // A new entry has no saved state, and leaving the form drops the input.
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : destination
          }
        />
        {compact ? (
          <Button
            variant="secondary"
            disabled={pending}
            aria-label={`${label}: ${initial.title}`}
          >
            {pending ? "Speichern …" : label}
          </Button>
        ) : (
          <Button size="lg" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Speichern …" : label}
          </Button>
        )}
      </fieldset>
      {!compact && <TextLink href={destination}>Abbrechen und zurück</TextLink>}
    </form>
  );
}
