"use client";
import { useActionState, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import {
  goalPlanReturn,
  goalPlanHref,
  planKindLabel,
  type goalPlanMutationSchema,
} from "@/domain/goal-plan-links";
import type { FormState } from "@/features/auth/form-state";
import { saveGoalPlanLink } from "@/server/goal-plan-link-actions";
export function GoalPlanLinkForm({
  initial,
}: {
  initial: z.output<typeof goalPlanMutationSchema>;
}) {
  const [state, action, pending] = useActionState(saveGoalPlanLink, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [confirmed, setConfirmed] = useState(false);
  const removing = initial.operation === "remove";
  const destination = removing
    ? goalPlanReturn(initial)
    : goalPlanHref(
        initial.goal_id,
        initial.kind,
        initial.return_page,
        "choose",
      );
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      className="space-y-4"
    >
      {(
        [
          "id",
          "goal_id",
          "target_id",
          "kind",
          "operation",
          "from",
          "return_page",
        ] as const
      ).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <legend className="sr-only">Ziel-Verknüpfung</legend>
        {removing && (
          <ConfirmCheckbox
            name="confirm"
            value="yes"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          >
            Nur diese Verknüpfung entfernen. Ziel und{" "}
            {planKindLabel[initial.kind]} bleiben erhalten.
          </ConfirmCheckbox>
        )}
        <FormAlert message={state.message} recoveryHref={destination} />
        <Button size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending
            ? "Speichern …"
            : removing
              ? "Entfernen bestätigen"
              : `${planKindLabel[initial.kind]} mit Ziel verknüpfen`}
        </Button>
      </fieldset>
      <TextLink href={destination} reload>
        Abbrechen und zurück
      </TextLink>
    </form>
  );
}
