"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { onboardingTaskLimit } from "@/domain/onboarding";
import { taskPriorities } from "@/domain/tasks";
import { OnboardingField } from "@/features/onboarding/onboarding-field";
import { useRowErrors } from "@/features/onboarding/use-row-errors";

type TaskInput = { title: string; priority: string; due_on: string };
export function OnboardingTasksFields({
  initial,
  errors,
  hidden,
}: {
  initial: TaskInput[];
  errors?: Record<string, string>;
  hidden: boolean;
}) {
  const [items, setItems] = useState(() =>
    (initial.length
      ? initial
      : [{ title: "", priority: "normal", due_on: "" }]
    ).map((item, key) => ({ ...item, key })),
  );
  // A removed row's key is never issued again: its error would mark the new row.
  const nextKey = useRef(items.length);
  const rowError = useRowErrors(errors, items);
  function change(key: number, field: keyof TaskInput, value: string) {
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  }
  return (
    <fieldset hidden={hidden} disabled={hidden} className="min-w-0 space-y-4">
      <legend className="sr-only">Erste Aufgaben</legend>
      <p className="text-sm text-muted-foreground">
        Fälligkeiten sind Kalendertage ohne Uhrzeit. Ohne Datum bleibt eine
        Aufgabe jederzeit in Plan sichtbar.
      </p>
      {items.map((item, index) => (
        <Card key={item.key}>
          <fieldset className="min-w-0 space-y-4">
            <legend className="text-sm font-medium">Aufgabe {index + 1}</legend>
            <OnboardingField
              id={`task-${item.key}-title`}
              name="task_title"
              label={`Titel ${index + 1}`}
              value={item.title}
              onChange={(event) =>
                change(item.key, "title", event.target.value)
              }
              error={rowError(item.key, "title")}
            />
            <Field
              id={`task-${item.key}-priority`}
              label={`Priorität ${index + 1}`}
              error={rowError(item.key, "priority")}
            >
              {(control) => (
                <Select
                  {...control}
                  name="task_priority"
                  value={item.priority}
                  onChange={(event) =>
                    change(item.key, "priority", event.target.value)
                  }
                >
                  {Object.entries(taskPriorities).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <OnboardingField
              id={`task-${item.key}-date`}
              name="task_due_on"
              label={`Fällig am ${index + 1} (optional)`}
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              value={item.due_on}
              onChange={(event) =>
                change(item.key, "due_on", event.target.value)
              }
              error={rowError(item.key, "due_on")}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setItems(items.filter((row) => row.key !== item.key))
              }
            >
              Aufgabe {index + 1} entfernen
            </Button>
          </fieldset>
        </Card>
      ))}
      <FormAlert message={errors?.items} />
      <Button
        type="button"
        variant="secondary"
        disabled={items.length >= onboardingTaskLimit}
        className="w-full"
        onClick={() =>
          setItems([
            ...items,
            {
              key: nextKey.current++,
              title: "",
              priority: "normal",
              due_on: "",
            },
          ])
        }
      >
        Weitere Aufgabe hinzufügen
      </Button>
    </fieldset>
  );
}
