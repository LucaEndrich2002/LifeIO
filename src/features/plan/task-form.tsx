"use client";
import { useActionState, useState } from "react";
import type { z } from "zod";
import {
  taskListHref,
  taskPriorities,
  type taskMutationSchema,
  type taskInputSchema,
} from "@/domain/tasks";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import type { FormState } from "@/features/auth/form-state";
import { saveTask } from "@/server/task-actions";

export type TaskInitial = z.output<typeof taskMutationSchema> &
  z.output<typeof taskInputSchema>;
export function TaskForm({ initial }: { initial: TaskInitial }) {
  const [state, action, pending] = useActionState(saveTask, {
    status: "idle",
  } as FormState);
  const formRef = useFirstError(state);
  const [title, setTitle] = useState(initial.title);
  const [priority, setPriority] = useState<string>(initial.priority);
  const [due, setDue] = useState(initial.due_on);
  const [confirmed, setConfirmed] = useState(false);
  const editing =
    initial.operation === "create" || initial.operation === "update";
  const compact =
    initial.operation === "complete" || initial.operation === "reopen";
  const label = editing
    ? "Aufgabe speichern"
    : initial.operation === "remove"
      ? "Aufgabe löschen"
      : initial.operation === "complete"
        ? "Als erledigt markieren"
        : "Wieder öffnen";
  const destination = taskListHref(initial);
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-3"
    >
      {(
        [
          "id",
          "revision",
          "operation",
          "view",
          "status",
          "day",
          "page",
        ] as const
      ).map((key) => (
        <input key={key} type="hidden" name={key} value={initial[key]} />
      ))}
      <fieldset
        disabled={pending}
        className="min-w-0 space-y-4 disabled:opacity-60"
      >
        <legend className="sr-only">{initial.title || "Neue Aufgabe"}</legend>
        {editing && (
          <>
            <Field
              id="task-title"
              label="Titel der Aufgabe"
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
            <Field
              id="task-priority"
              label="Priorität"
              error={state.errors?.priority}
            >
              {(control) => (
                <Select
                  {...control}
                  name="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {Object.entries(taskPriorities).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              id="task-due"
              label="Fällig am (optional)"
              helpId="task-due-help"
              help="Ohne Datum bleibt die Aufgabe in „Alle“ und „Ohne Datum“ sichtbar."
              error={state.errors?.due_on}
            >
              {(control) => (
                <Input
                  {...control}
                  name="due_on"
                  type="date"
                  min="2000-01-01"
                  max="2100-12-31"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              )}
            </Field>
          </>
        )}
        {initial.operation === "remove" && (
          <>
            <p className="break-words rounded-lg border bg-card p-4 text-sm">
              {initial.title}
            </p>
            <p className="text-sm text-muted-foreground">
              Du kannst die Aufgabe danach nicht wiederherstellen. Ihre
              Verknüpfungen mit Zielen enden.
            </p>
            <ConfirmCheckbox
              name="confirm"
              value="yes"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            >
              Diese Aufgabe löschen
            </ConfirmCheckbox>
          </>
        )}
        <FormAlert
          message={state.message}
          // A new task has no saved state, and leaving the form drops the input.
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : destination
          }
        />
        <Button
          disabled={pending}
          aria-label={compact ? `${label}: ${initial.title}` : undefined}
          variant={
            compact
              ? "secondary"
              : initial.operation === "remove"
                ? "destructive"
                : "primary"
          }
          size={compact ? "md" : "lg"}
          className={compact ? undefined : "w-full sm:w-auto"}
        >
          {pending ? "Speichern …" : label}
        </Button>
      </fieldset>
      {!compact && <TextLink href={destination}>Abbrechen und zurück</TextLink>}
    </form>
  );
}
