"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";
import { formatEuro, monthLabel } from "@/domain/money";
import { taskDateLabel } from "@/domain/tasks";
import { saveGoal } from "@/server/goal-actions";

export type GoalInitial = {
  id: string;
  entry_id: string;
  revision: number;
  operation: "create" | "update" | "contribute" | "cancel";
  name: string;
  target: string;
  opening: string;
  monthly: string;
  month: string;
  /** First month of the rate in force; a new one can only begin later. */
  startedMonth?: string;
  /** That month is still running, so its rate takes a corrected amount. */
  startedThisMonth?: boolean;
  deadline: string;
  amount: string;
  date: string;
  note: string;
  cancelledAmount?: number;
};
export function GoalForm({ initial }: { initial: GoalInitial }) {
  const [state, action, pending] = useSaveAction(saveGoal);
  const formRef = useFirstError(state);
  const [values, setValues] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const metadata =
    initial.operation === "create" || initial.operation === "update";
  const fields = metadata
    ? [
        { name: "name" as const, label: "Name deines Sparziels", type: "text" },
        { name: "target" as const, label: "Zielbetrag (€)", type: "text" },
        { name: "opening" as const, label: "Startguthaben (€)", type: "text" },
        {
          name: "monthly" as const,
          label: "Geplante monatliche Sparrate (€)",
          type: "text",
        },
        { name: "month" as const, label: "Sparrate gültig ab", type: "month" },
        {
          name: "deadline" as const,
          label: "Zieldatum (optional)",
          type: "date",
        },
      ]
    : initial.operation === "contribute"
      ? [
          { name: "amount" as const, label: "Einzahlung (€)", type: "text" },
          { name: "date" as const, label: "Einzahlungsdatum", type: "date" },
          { name: "note" as const, label: "Notiz (optional)", type: "text" },
        ]
      : [];
  const errors = state.errors ?? {};
  const started = initial.startedMonth && monthLabel(initial.startedMonth);
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-5"
    >
      {(["id", "entry_id", "revision", "operation"] as const).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <fieldset disabled={pending} className="min-w-0 space-y-5">
        <legend className="sr-only">Sparziel bearbeiten</legend>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {metadata
            ? "Das Startguthaben enthält nur den Betrag vor den hier erfassten Einzahlungen. Die geplante Sparrate ist keine automatische Einzahlung. Eine Rate von 0 pausiert die Planung."
            : initial.operation === "contribute"
              ? "Erfasse nur tatsächlich eingezahltes Geld, das noch nicht im Startguthaben oder einer anderen Einzahlung enthalten ist. Dies erhöht deinen Sparstand; Monatsbudget und geplante Sparrate bleiben unverändert."
              : "Die Einzahlung bleibt im Verlauf als storniert sichtbar und zählt nicht mehr zum Sparstand. Monatsbudget und geplante Sparrate bleiben unverändert."}
        </p>
        {initial.operation === "update" && (
          <p className="rounded-lg border bg-card p-4 text-sm">
            Für eine andere Sparrate wähle{" "}
            {!started
              ? "ihren ersten Monat"
              : initial.startedThisMonth
                ? `${started} oder einen späteren Monat: Die Rate für ${started} lässt sich bis zum Monatsende noch berichtigen`
                : `einen Monat nach ${started}`}
            . Frühere Monatspläne behalten ihre Rate, ab dem gewählten Monat
            geplante Raten werden ersetzt.{" "}
            {initial.startedMonth?.slice(0, 7) !== initial.month &&
              "Derselbe Betrag mit einem späteren Monat verschiebt den Beginn der geplanten Rate. "}
            Für Änderungen nur an Name, Zielbetrag, Startguthaben oder Zieldatum
            lasse Rate und Startmonat unverändert.
          </p>
        )}
        {fields.map((field) => {
          const monetary = ["target", "opening", "monthly", "amount"].includes(
            field.name,
          );
          return (
            <Field
              key={field.name}
              id={`goal-${field.name}`}
              label={field.label}
              error={errors[field.name]}
              describedBy={monetary ? "money-help" : undefined}
            >
              {(control) => (
                <Input
                  {...control}
                  name={field.name}
                  type={field.type}
                  inputMode={monetary ? "decimal" : undefined}
                  maxLength={
                    ["name", "note"].includes(field.name) ? 80 : undefined
                  }
                  min={
                    field.type === "month"
                      ? "2000-01"
                      : field.type === "date"
                        ? "2000-01-01"
                        : undefined
                  }
                  max={
                    field.type === "month"
                      ? "2100-12"
                      : field.type === "date"
                        ? "2100-12-31"
                        : undefined
                  }
                  value={values[field.name]}
                  onChange={({ target: { value } }) =>
                    setValues((current) => ({
                      ...current,
                      [field.name]: value,
                    }))
                  }
                />
              )}
            </Field>
          );
        })}
        {initial.operation !== "cancel" && (
          <p id="money-help" className="text-xs text-muted-foreground">
            Beträge unter 1 Milliarde €, höchstens zwei Nachkommastellen, ohne
            Tausendertrennzeichen.
            {metadata && " Startguthaben und Sparrate dürfen 0 sein."}
          </p>
        )}
        {initial.operation === "cancel" && (
          <>
            <p className="rounded-lg border bg-card p-4 text-sm break-words">
              {formatEuro(initial.cancelledAmount!)} ·{" "}
              {taskDateLabel(initial.date)}
              {initial.note ? ` · ${initial.note}` : ""}
            </p>
            <ConfirmCheckbox
              name="confirm"
              value="yes"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            >
              Diese Einzahlung stornieren
            </ConfirmCheckbox>
          </>
        )}
        <FormAlert
          message={state.message}
          // A new entry has no saved state, and leaving the form drops the input.
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : `/account/goals/${initial.id}`
          }
        />
        <Button size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending
            ? "Speichern …"
            : metadata
              ? "Sparziel speichern"
              : initial.operation === "contribute"
                ? "Einzahlung speichern"
                : "Stornierung bestätigen"}
        </Button>
      </fieldset>
      <TextLink
        href={
          initial.operation === "create"
            ? "/account/goals"
            : `/account/goals/${initial.id}`
        }
      >
        Abbrechen und zurück
      </TextLink>
    </form>
  );
}
