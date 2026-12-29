"use client";
import { useActionState, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import type { goalBudgetMutationSchema } from "@/domain/goal-budget-links";
import type { FormState } from "@/features/auth/form-state";
import { saveGoalBudgetLink } from "@/server/goal-budget-link-actions";
export function GoalBudgetLinkForm({
  initial,
}: {
  initial: z.output<typeof goalBudgetMutationSchema>;
}) {
  const [state, action, pending] = useActionState(saveGoalBudgetLink, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [confirmed, setConfirmed] = useState(false);
  const removing = initial.operation === "remove";
  const destination = `/account/goals/${initial.goal_id}${initial.return_page ? `?budget_page=${initial.return_page}` : ""}#budgets`;
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      className="space-y-4"
    >
      {(
        ["id", "goal_id", "budget_id", "operation", "return_page"] as const
      ).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <legend className="sr-only">Budget-Verknüpfung</legend>
        {removing && (
          <ConfirmCheckbox
            name="confirm"
            value="yes"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          >
            Nur diese Verknüpfung entfernen. Ziel und Budget bleiben erhalten.
          </ConfirmCheckbox>
        )}
        <FormAlert message={state.message} recoveryHref={destination} />
        <Button size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending
            ? "Speichern …"
            : removing
              ? "Entfernen bestätigen"
              : "Dieses Budget verknüpfen"}
        </Button>
      </fieldset>
      <TextLink href={destination} reload>
        Abbrechen und zurück
      </TextLink>
    </form>
  );
}
