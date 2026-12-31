"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { ConfirmCheckbox } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";
import { OnboardingField } from "@/features/onboarding/onboarding-field";
import { amountInput } from "@/domain/money";
import type { OnboardingStep } from "@/domain/onboarding";
import { saveOnboarding } from "@/server/onboarding-actions";
import { OnboardingTasksFields } from "@/features/onboarding/onboarding-tasks-fields";
import { useRowErrors } from "@/features/onboarding/use-row-errors";

export type InitialOnboardingForm = {
  revision: number;
  month: string;
  decision: string;
  name: string;
  amount: number | null;
  expenses: { name: string; amount_minor: number }[];
  tasks: { title: string; priority: string; due_on: string }[];
  target: number | null;
  current: number | null;
  monthly: number | null;
};

export function OnboardingForm({
  step,
  initial,
}: {
  step: OnboardingStep;
  initial: InitialOnboardingForm;
}) {
  const [state, action, pending] = useSaveAction(
    saveOnboarding.bind(null, step),
  );
  const formRef = useFirstError(state);
  const [decision, setDecision] = useState(
    initial.decision === "skipped" || initial.decision === "none"
      ? initial.decision
      : "saved",
  );
  const [name, setName] = useState(initial.name);
  const [amount, setAmount] = useState(
    initial.amount === null ? "" : amountInput(initial.amount),
  );
  const [month, setMonth] = useState(initial.month);
  const [target, setTarget] = useState(
    initial.target === null ? "" : amountInput(initial.target),
  );
  const [current, setCurrent] = useState(
    initial.current === null ? "" : amountInput(initial.current),
  );
  const [monthly, setMonthly] = useState(
    initial.monthly === null ? "" : amountInput(initial.monthly),
  );
  const [items, setItems] = useState(
    initial.expenses.length
      ? initial.expenses.map((item, key) => ({
          key,
          name: item.name,
          amount: amountInput(item.amount_minor),
        }))
      : [{ key: 0, name: "", amount: "" }],
  );
  // A removed row's key is never issued again: its error would mark the new row.
  const nextKey = useRef(items.length);
  const errors = state.errors ?? {};
  const rowError = useRowErrors(state.errors, items);
  // Only fixed costs have "none": known and zero, unlike the skipped step.
  const choices: Record<OnboardingStep, [string, string][]> = {
    income: [
      ["saved", "Einkommen erfassen"],
      ["skipped", "Kein Einkommen angeben"],
    ],
    expenses: [
      ["saved", "Fixkosten erfassen"],
      ["none", "Ich habe keine Fixkosten"],
      ["skipped", "Fixkosten später erfassen"],
    ],
    goal: [
      ["saved", "Sparziel erfassen"],
      ["skipped", "Noch kein Sparziel angeben"],
    ],
    tasks: [
      ["saved", "Erste Aufgaben erfassen"],
      ["skipped", "Aufgaben vorerst überspringen"],
    ],
    review: [],
  };

  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-6"
    >
      <input type="hidden" name="revision" value={initial.revision} />
      <fieldset
        disabled={pending}
        className="min-w-0 space-y-6 disabled:opacity-60"
      >
        <legend className="sr-only">
          {step === "review" ? "Einrichtung abschließen" : "Deine Angaben"}
        </legend>
        {step === "income" && (
          <>
            <OnboardingField
              id="month"
              name="month"
              type="month"
              min="2000-01"
              max="2100-12"
              label="Dein Startmonat"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              error={errors.month}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Dieser Monat gilt für dein Einkommen und den Beginn deiner
              monatlichen Fixkosten. Du kannst ihn vor dem Abschluss noch
              ändern.
            </p>
          </>
        )}
        {step !== "review" && (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">
              Was möchtest du angeben?
            </legend>
            {choices[step].map(([value, label]) => (
              <ConfirmCheckbox
                key={value}
                type="radio"
                name="decision"
                value={value}
                checked={decision === value}
                onChange={() => setDecision(value)}
                className="cursor-pointer"
              >
                {label}
              </ConfirmCheckbox>
            ))}
          </fieldset>
        )}
        {decision === "skipped" && step !== "review" && (
          <Callout tone="info">
            <p>
              {step === "tasks"
                ? "Du startest ohne erste Aufgaben. Bereits in diesem Schritt gespeicherte Aufgaben werden beim Fortfahren entfernt. Später kannst du in Plan jederzeit Aufgaben anlegen."
                : step === "expenses"
                  ? "Dein Planwert bleibt unvollständig, bis du Fixkosten erfasst oder angibst, dass du keine hast. Bereits in diesem Schritt gespeicherte Fixkosten werden beim Fortfahren entfernt."
                  : "Wir speichern deine Entscheidung ohne einen Finanzdatensatz. Bereits in diesem Schritt gespeicherte Angaben werden beim Fortfahren entfernt."}
            </p>
          </Callout>
        )}
        {decision === "none" && step === "expenses" && (
          <Callout tone="info">
            <p>
              Dein Planwert rechnet ab deinem Startmonat mit 0 € Fixkosten.
              Bereits in diesem Schritt gespeicherte Fixkosten werden beim
              Fortfahren entfernt. Später kannst du in Money jederzeit Fixkosten
              anlegen.
            </p>
          </Callout>
        )}
        {decision === "saved" && (step === "income" || step === "goal") && (
          <OnboardingField
            id="name"
            name="name"
            label={
              step === "income"
                ? "Bezeichnung des Einkommens"
                : "Name deines Sparziels"
            }
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
        )}
        {decision === "saved" && step === "income" && (
          <OnboardingField
            id="amount"
            name="amount"
            label="Monatliches Nettoeinkommen (€)"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            error={errors.amount}
          />
        )}
        {decision === "saved" && step === "expenses" && (
          <div className="space-y-4">
            {items.map((item, index) => (
              <Card key={item.key}>
                <fieldset className="min-w-0 space-y-4">
                  <legend className="text-sm font-medium">
                    Fixkosten {index + 1}
                  </legend>
                  <OnboardingField
                    id={`expense-${item.key}-name`}
                    name="expense_name"
                    label={`Bezeichnung ${index + 1}`}
                    maxLength={80}
                    value={item.name}
                    onChange={({ target: { value } }) =>
                      setItems((current) =>
                        current.map((row) =>
                          row.key === item.key ? { ...row, name: value } : row,
                        ),
                      )
                    }
                    error={rowError(item.key, "name")}
                  />
                  <OnboardingField
                    id={`expense-${item.key}-amount`}
                    name="expense_amount"
                    label={`Monatsbetrag ${index + 1} (€)`}
                    inputMode="decimal"
                    value={item.amount}
                    onChange={({ target: { value } }) =>
                      setItems((current) =>
                        current.map((row) =>
                          row.key === item.key
                            ? { ...row, amount: value }
                            : row,
                        ),
                      )
                    }
                    error={rowError(item.key, "amount")}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setItems(items.filter((row) => row.key !== item.key))
                    }
                  >
                    Fixkosten {index + 1} entfernen
                  </Button>
                </fieldset>
              </Card>
            ))}
            <FormAlert message={errors.items} />
            <Button
              type="button"
              variant="secondary"
              disabled={items.length >= 20}
              className="w-full"
              onClick={() =>
                setItems([
                  ...items,
                  {
                    key: nextKey.current++,
                    name: "",
                    amount: "",
                  },
                ])
              }
            >
              Weitere Fixkosten hinzufügen
            </Button>
          </div>
        )}
        {decision === "saved" && step === "goal" && (
          <>
            <OnboardingField
              id="target"
              name="target"
              label="Zielbetrag (€)"
              inputMode="decimal"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              error={errors.target}
            />
            <OnboardingField
              id="current"
              name="current"
              label="Bereits gespart (€)"
              inputMode="decimal"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              error={errors.current}
            />
            <OnboardingField
              id="monthly"
              name="monthly"
              label="Geplante monatliche Sparrate (€)"
              inputMode="decimal"
              value={monthly}
              onChange={(event) => setMonthly(event.target.value)}
              error={errors.monthly}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Noch nichts gespart oder keine feste Sparrate? Gib 0 ein. Eine
              geplante Sparrate ist noch keine Einzahlung.
            </p>
          </>
        )}
        {step === "tasks" && (
          <OnboardingTasksFields
            initial={initial.tasks}
            errors={state.errors}
            hidden={decision !== "saved"}
          />
        )}
        {step !== "review" && step !== "tasks" && decision === "saved" && (
          <p className="text-xs text-muted-foreground">
            Alle Beträge in Euro. Komma oder Punkt als Dezimalzeichen, ohne
            Tausendertrennzeichen. Jeder Betrag muss unter 1 Milliarde € liegen.
          </p>
        )}
        <FormAlert
          message={state.message}
          recoveryHref={
            state.errors ? undefined : `/account/onboarding/${step}`
          }
          recoveryLabel="Aktuellen Stand neu laden"
        />
        <Button size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending
            ? "Speichern …"
            : step === "review"
              ? "Einrichtung abschließen"
              : "Speichern und weiter"}
        </Button>
      </fieldset>
    </form>
  );
}
