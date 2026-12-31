"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";
import { categories, type TransactionKind } from "@/domain/transactions";
import { amountInput, formatEuro, monthLabel } from "@/domain/money";
import { taskDateLabel } from "@/domain/tasks";
import { saveTransaction } from "@/server/money-actions";

export type TransactionInitial = {
  id: string;
  revision: number;
  name: string;
  amount: number | null;
  date: string;
  category: string;
  operation: "create" | "update" | "delete";
  returnMonth: string;
};
export function TransactionForm({
  kind,
  initial,
}: {
  kind: TransactionKind;
  initial: TransactionInitial;
}) {
  const [state, action, pending] = useSaveAction(
    saveTransaction.bind(null, kind),
  );
  const formRef = useFirstError(state);
  const [name, setName] = useState(initial.name);
  const [amount, setAmount] = useState(
    initial.amount === null ? "" : amountInput(initial.amount),
  );
  const [date, setDate] = useState(initial.date);
  const [category, setCategory] = useState(initial.category);
  const [confirmed, setConfirmed] = useState(false);
  const errors = state.errors ?? {};
  const dateName = kind === "income" ? "month" : "spent_on";
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-5"
    >
      {(["id", "revision", "operation"] as const).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <input type="hidden" name="return_month" value={initial.returnMonth} />
      <fieldset
        disabled={pending}
        className="min-w-0 space-y-5 disabled:opacity-60"
      >
        <legend className="sr-only">
          {kind === "income" ? "Einnahme" : "Ausgabe"}
        </legend>
        {initial.operation === "delete" ? (
          <>
            <div className="space-y-2 rounded-lg border bg-card p-4">
              <p className="break-words font-medium">{initial.name}</p>
              <p className="text-sm">
                {formatEuro(initial.amount!)} ·{" "}
                {kind === "income"
                  ? monthLabel(initial.date)
                  : taskDateLabel(initial.date)}
              </p>
              <p className="text-sm text-muted-foreground">
                Der Eintrag wird endgültig entfernt und zählt danach nicht mehr
                in der Monatsrechnung.
              </p>
            </div>
            <ConfirmCheckbox
              name="confirm_delete"
              value="yes"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            >
              Diesen Eintrag endgültig löschen
            </ConfirmCheckbox>
          </>
        ) : (
          <>
            <Field id="name" label="Bezeichnung" error={errors.name}>
              {(control) => (
                <Input
                  {...control}
                  name="name"
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </Field>
            <Field
              id="amount"
              label="Betrag (€)"
              help="Positiv und unter 1 Milliarde €. Komma oder Punkt, ohne Tausendertrennzeichen."
              error={errors.amount}
            >
              {(control) => (
                <Input
                  {...control}
                  name="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              )}
            </Field>
            <Field
              id="entry-date"
              label={kind === "income" ? "Monat" : "Datum"}
              error={errors[dateName]}
            >
              {(control) => (
                <Input
                  {...control}
                  name={dateName}
                  type={kind === "income" ? "month" : "date"}
                  min={kind === "income" ? "2000-01" : "2000-01-01"}
                  max={kind === "income" ? "2100-12" : "2100-12-31"}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              )}
            </Field>
            {kind === "expense" && (
              <Field id="category" label="Kategorie" error={errors.category}>
                {(control) => (
                  <Select
                    {...control}
                    name="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    {Object.entries(categories).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">
              {kind === "income"
                ? "Diese Einnahme gilt nur für den gewählten Monat und wird nicht automatisch wiederholt."
                : "Erfasse hier variable Ausgaben. Bereits eingeplante Fixkosten werden separat berücksichtigt; trage sie hier nicht noch einmal ein."}
            </p>
          </>
        )}
        <FormAlert
          message={state.message}
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : initial.operation === "delete"
                ? // The entry may be gone already; its page would be the 404 page.
                  `/account/money?month=${initial.returnMonth}`
                : `/account/money/${kind}/${initial.id}?month=${initial.returnMonth}`
          }
        />
        <Button
          disabled={pending}
          size="lg"
          variant={initial.operation === "delete" ? "destructive" : "primary"}
          className="w-full sm:w-auto"
        >
          {pending
            ? "Speichern …"
            : initial.operation === "delete"
              ? "Jetzt löschen"
              : "Eintrag speichern"}
        </Button>
      </fieldset>
      <TextLink href={`/account/money?month=${initial.returnMonth}`}>
        Abbrechen und zurück
      </TextLink>
    </form>
  );
}
