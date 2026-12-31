"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { useFirstError } from "@/components/ui/use-first-error";
import type { FormState } from "@/features/auth/form-state";
import { setNoFixedCosts } from "@/server/no-fixed-costs-actions";

/**
 * "Ich habe keine Fixkosten" after the setup. The statement holds from `since`,
 * the start month of the setup, until `first`, the month of the earliest entry
 * when that is later; null without entries. The page leaves the form out when
 * entries cover the start month, because the statement then changes nothing.
 * It never hides after its own action, so answer and focus keep their place.
 */
export function NoFixedCostsForm({
  stated,
  since,
  first,
  href,
}: {
  stated: boolean;
  since: string;
  first: string | null;
  href: string;
}) {
  const [state, action, pending] = useActionState(setNoFixedCosts, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [text, note, label] = stated
    ? first
      ? [
          `Für die Monate ab ${since} bis zu deinem ersten Eintrag im ${first} gilt deine Angabe „keine Fixkosten“. Dort rechnet dein Planwert mit 0 € Fixkosten.`,
          "Nimmst du die Angabe zurück, fehlen für diese Monate wieder Angaben zu Fixkosten. Spätere Monate ändern sich nicht.",
          "Angabe zurücknehmen",
        ]
      : [
          `Du hast angegeben, dass du ab ${since} keine Fixkosten hast. Dein Planwert rechnet ab diesem Monat mit 0 € Fixkosten.`,
          "Nimmst du die Angabe zurück, fehlen wieder Angaben zu Fixkosten.",
          "Angabe zurücknehmen",
        ]
    : first
      ? [
          `Dein erster Eintrag beginnt im ${first}. Für die Monate davor ab ${since} fehlen Angaben zu Fixkosten.`,
          "Keine Fixkosten in dieser Zeit? Dann gib das hier an: Dein Planwert rechnet dort mit 0 € Fixkosten.",
          "Davor keine Fixkosten",
        ]
      : [
          "Du hast noch keine Fixkosten erfasst.",
          `Hast du ab ${since} keine? Dann gib das hier an: Dein Planwert rechnet ab diesem Monat mit 0 € Fixkosten, und es fehlen keine Angaben zu Fixkosten mehr.`,
          "Ich habe keine Fixkosten",
        ];
  return (
    <Card>
      <form
        ref={formRef}
        action={action}
        autoComplete="off"
        className="space-y-3"
      >
        <input type="hidden" name="stated" value={stated ? "no" : "yes"} />
        <p className="text-sm">{text}</p>
        <p className="text-sm text-muted-foreground">{note}</p>
        <FormAlert
          message={state.status === "error" ? state.message : undefined}
          recoveryHref={href}
          recoveryLabel="Aktuellen Stand neu laden"
        />
        {/* Disabled while saving; useFirstError gives the focus back afterwards. */}
        <Button variant={stated ? "secondary" : "primary"} disabled={pending}>
          {pending ? "Wird gespeichert …" : label}
        </Button>
        {/* Always mounted: screen readers announce changes inside an existing region. */}
        <div aria-live="polite">
          {state.status === "success" && (
            <FormAlert message={state.message} role="status" tone="success" />
          )}
        </div>
      </form>
    </Card>
  );
}
