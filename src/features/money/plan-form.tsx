"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import { amountInput, formatEuro, monthLabel } from "@/domain/money";
import { nextMonth } from "@/domain/plans";
import type { FormState } from "@/features/auth/form-state";
import { savePlan } from "@/server/plan-actions";

export type PlanInitial = {
  id: string;
  new_id: string;
  revision: number;
  operation: "create" | "change" | "end" | "remove" | "update" | "delete";
  name: string;
  amount: number | null;
  month: string;
  end_month: string;
  start_month: string;
  /** Possible until the first month is over. */
  removable?: boolean;
  return_month: string;
  /** Amount of the version that applies again once this one is removed. */
  previous_amount?: number;
  previous_start?: string;
};
export function PlanForm({
  kind,
  initial,
}: {
  kind: "fixed" | "budget";
  initial: PlanInitial;
}) {
  const [state, action, pending] = useActionState(savePlan.bind(null, kind), {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [values, setValues] = useState({
    name: initial.name,
    amount: initial.amount === null ? "" : amountInput(initial.amount),
    month: initial.month,
    end_month: initial.end_month,
  });
  const [confirmed, setConfirmed] = useState(false);
  const removing =
    initial.operation === "remove" || initial.operation === "delete";
  const destructive = initial.operation === "end" || removing;
  const errors = state.errors ?? {};
  const fields = [
    ...(!destructive
      ? [
          { name: "name" as const, label: "Bezeichnung", type: "text" },
          {
            name: "amount" as const,
            label:
              kind === "budget" ? "Monatslimit (€)" : "Monatlicher Betrag (€)",
            type: "text",
          },
        ]
      : []),
    ...(!removing
      ? [
          {
            name: "month" as const,
            label:
              initial.operation === "end"
                ? "Letzter gültiger Monat"
                : kind === "budget"
                  ? "Budgetmonat"
                  : initial.operation === "change"
                    ? "Änderung gültig ab"
                    : "Erster gültiger Monat",
            type: "month",
          },
        ]
      : []),
    ...(kind === "fixed" && !destructive
      ? [
          {
            name: "end_month" as const,
            label: "Letzter gültiger Monat (optional)",
            type: "month",
          },
        ]
      : []),
  ];
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-5"
    >
      {(["id", "new_id", "revision", "operation", "return_month"] as const).map(
        (key) => (
          <input key={key} type="hidden" name={key} value={initial[key]} />
        ),
      )}
      <fieldset
        disabled={pending}
        className="min-w-0 space-y-5 disabled:opacity-60"
      >
        <legend className="sr-only">
          {kind === "fixed" ? "Fixkosten" : "Monatsbudget"}
        </legend>
        {initial.operation !== "create" && (
          <div className="space-y-2 rounded-lg border bg-card p-4 text-sm">
            <p className="break-words font-medium">
              {initial.name} · {formatEuro(initial.amount!)}
            </p>
            <p className="text-muted-foreground">
              {kind === "fixed"
                ? `Bisher ab ${monthLabel(initial.start_month)}${initial.end_month ? ` bis einschließlich ${monthLabel(initial.end_month)}` : " ohne Endmonat"}.`
                : monthLabel(initial.month)}
            </p>
          </div>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">
          {kind === "budget"
            ? "Dieses Limit gilt für alle erfassten variablen Ausgaben dieses Monats, unabhängig von ihrer Kategorie. Fixkosten und Sparraten zählen nicht dazu. Das Limit wird nicht zusätzlich vom verfügbaren Betrag abgezogen."
            : initial.operation === "end"
              ? "Der gewählte letzte Monat zählt noch vollständig. Ab dem Folgemonat entfällt diese Fixkostenposition. Frühere Monate bleiben erhalten."
              : initial.operation === "remove"
                ? `Für irrtümlich angelegte Einträge. Der Eintrag zählt dann in keinem Monat mehr.${initial.previous_amount === undefined ? "" : ` Die vorherige Fassung mit ${formatEuro(initial.previous_amount)} gilt dann wieder, ${initial.end_month ? `bis einschließlich ${monthLabel(initial.end_month)}` : "ohne Endmonat"}.`}`
                : initial.operation === "change"
                  ? `Der neue Betrag gilt ab einem späteren Monat innerhalb der bisherigen Laufzeit. Monate davor behalten ihre bisherigen Werte. Die bisherigen Angaben werden als Verlauf aufbewahrt.${!initial.removable ? "" : initial.previous_amount === undefined ? " Stimmt schon der erste Monat nicht, entferne den Eintrag unter „Fixkosten verwalten“ und lege ihn neu an." : ` Stimmt schon der erste Monat nicht, entferne diese Fassung unter „Fixkosten verwalten“. Dann gilt wieder die vorherige mit ${formatEuro(initial.previous_amount)}. Sie lässt sich ab ${monthLabel(nextMonth(initial.previous_start!)!)}${initial.end_month ? ` bis ${monthLabel(initial.end_month)} ändern. Für später lege bei ihr zuerst einen späteren Endmonat fest.` : " ändern."}`}`
                  : "Die Fixkosten zählen in jedem gültigen Monat einmal. Der letzte Monat zählt noch mit; ohne Endmonat läuft die Planung weiter. Erfasse diese Beträge nicht zusätzlich als variable Ausgabe."}
        </p>
        {fields.map((field) => (
          <Field
            key={field.name}
            id={`plan-${field.name}`}
            label={field.label}
            help={
              field.name === "amount"
                ? "Positiv und unter 1 Milliarde €. Komma oder Punkt, ohne Tausendertrennzeichen."
                : undefined
            }
            helpId={field.name === "amount" ? "amount-help" : undefined}
            error={errors[field.name]}
          >
            {(control) => (
              <Input
                {...control}
                name={field.name}
                type={field.type}
                inputMode={field.name === "amount" ? "decimal" : undefined}
                min={field.type === "month" ? "2000-01" : undefined}
                max={field.type === "month" ? "2100-12" : undefined}
                maxLength={field.name === "name" ? 80 : undefined}
                readOnly={
                  kind === "budget" &&
                  initial.operation === "update" &&
                  field.name === "month"
                }
                value={values[field.name]}
                onChange={({ target: { value } }) =>
                  setValues((current) => ({ ...current, [field.name]: value }))
                }
              />
            )}
          </Field>
        ))}
        {destructive && (
          <ConfirmCheckbox
            name="confirm"
            value="yes"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          >
            {initial.operation === "end"
              ? "Fixkosten nach dem gewählten Monat beenden"
              : initial.operation === "remove"
                ? "Diesen Eintrag endgültig entfernen"
                : "Dieses Monatsbudget endgültig löschen. Meine Ausgaben bleiben erhalten."}
          </ConfirmCheckbox>
        )}
        <FormAlert
          message={state.message}
          recoveryHref={
            state.errors || (kind === "fixed" && initial.operation === "create")
              ? undefined
              : kind === "fixed"
                ? `/account/money/fixed?month=${initial.return_month}`
                : // The month that already has a budget may be another one.
                  `/account/money?month=${values.month || initial.return_month}#budget`
          }
        />
        <Button
          disabled={pending}
          size="lg"
          variant={destructive ? "destructive" : "primary"}
          className="w-full sm:w-auto"
        >
          {pending
            ? "Speichern …"
            : initial.operation === "end"
              ? "Fixkosten beenden"
              : initial.operation === "remove"
                ? "Fixkosten entfernen"
                : initial.operation === "delete"
                  ? "Budget löschen"
                  : kind === "fixed"
                    ? "Fixkosten speichern"
                    : "Budget speichern"}
        </Button>
      </fieldset>
      <TextLink href={`/account/money?month=${initial.return_month}`}>
        Abbrechen und zurück
      </TextLink>
    </form>
  );
}
