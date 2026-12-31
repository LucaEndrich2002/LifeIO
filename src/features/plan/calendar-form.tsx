"use client";
import { useState } from "react";
import type { z } from "zod";
import {
  calendarHref,
  repeatedTimeMessage,
  type calendarMutationSchema,
  type calendarInputSchema,
} from "@/domain/calendar";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox, Field, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";
import type { FormState } from "@/features/auth/form-state";
import { saveCalendarEvent } from "@/server/calendar-actions";
export type CalendarInitial = z.output<typeof calendarMutationSchema> &
  z.output<typeof calendarInputSchema>;
export function CalendarForm({
  initial,
  timeZones,
}: {
  initial: CalendarInitial;
  timeZones: string[];
}) {
  const [state, action, pending] = useSaveAction(saveCalendarEvent);
  const formRef = useFirstError(state);
  const [values, setValues] = useState<Record<string, string>>({
    title: initial.title,
    time_zone: initial.time_zone,
    start_local: initial.start_local,
    end_local: initial.end_local,
    start_occurrence: initial.start_occurrence,
    end_occurrence: initial.end_occurrence,
  });
  // Whether to ask which of two equal clock times is meant: for a stored or a
  // given answer, and when the server asks. A new time or zone reopens that;
  // `moved` holds the reply that was about the time before.
  const [answered, setAnswered] = useState<Record<string, boolean>>({
    start: initial.start_occurrence !== "auto",
    end: initial.end_occurrence !== "auto",
  });
  const [moved, setMoved] = useState<Record<string, FormState>>({});
  function changeTime(field: string, value: string, parts: string[]) {
    const all = <T,>(entry: T) =>
      Object.fromEntries(parts.map((part) => [part, entry]));
    setValues((current) => ({
      ...current,
      [field]: value,
      ...Object.fromEntries(
        parts.map((part) => [`${part}_occurrence`, "auto"]),
      ),
    }));
    setAnswered((current) => ({ ...current, ...all(false) }));
    setMoved((current) => ({ ...current, ...all(state) }));
  }
  const [confirmed, setConfirmed] = useState(false);
  const removing = initial.operation === "remove";
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      noValidate
      className="space-y-4"
    >
      {(["id", "revision", "operation", "view", "day", "page"] as const).map(
        (key) => (
          <input key={key} type="hidden" name={key} value={initial[key]} />
        ),
      )}
      <fieldset
        disabled={pending}
        className="min-w-0 space-y-4 disabled:opacity-60"
      >
        <legend className="sr-only">Termindaten</legend>
        {removing ? (
          <>
            <p className="text-sm text-muted-foreground">
              Du kannst den Termin danach nicht wiederherstellen. Seine
              Verknüpfungen mit Zielen enden.
            </p>
            <ConfirmCheckbox
              name="confirm"
              value="yes"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            >
              Diesen Termin löschen
            </ConfirmCheckbox>
          </>
        ) : (
          <>
            <Field
              id="event-title"
              label="Titel des Termins"
              error={state.errors?.title}
            >
              {(control) => (
                <Input
                  {...control}
                  name="title"
                  value={values.title}
                  onChange={({ target: { value } }) =>
                    setValues((current) => ({ ...current, title: value }))
                  }
                  maxLength={160}
                />
              )}
            </Field>
            <Field
              id="event-zone"
              label="Zeitzone des Termins"
              help="Beginn und Ende gelten in dieser Zeitzone. Eine andere Auswahl behält die eingegebenen Uhrzeiten und verändert damit den Zeitpunkt."
              error={state.errors?.time_zone}
            >
              {(control) => (
                <Select
                  {...control}
                  name="time_zone"
                  value={values.time_zone}
                  onChange={({ target: { value } }) =>
                    changeTime("time_zone", value, ["start", "end"])
                  }
                >
                  {timeZones.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {(["start", "end"] as const).map((part) => {
              const name = `${part}_local`;
              const occurrence = `${part}_occurrence`;
              const label = part === "start" ? "Beginn" : "Ende";
              const repeated = state.errors?.[name] === repeatedTimeMessage;
              const outdated = repeated && moved[part] === state;
              const asks = answered[part] || (repeated && !outdated);
              return (
                <div key={part} className="space-y-4">
                  <Field
                    id={name}
                    label={label}
                    error={outdated ? undefined : state.errors?.[name]}
                  >
                    {(control) => (
                      <Input
                        {...control}
                        name={name}
                        type="datetime-local"
                        min="2000-01-01T00:00"
                        max="2100-12-31T23:59"
                        step="60"
                        value={values[name]}
                        onChange={({ target: { value } }) =>
                          changeTime(name, value, [part])
                        }
                      />
                    )}
                  </Field>
                  {asks ? (
                    <Field
                      id={occurrence}
                      label={`${label}: bei doppelter Uhrzeit`}
                      help="Bei der Zeitumstellung kommt diese Uhrzeit zweimal vor."
                    >
                      {(control) => (
                        <Select
                          {...control}
                          name={occurrence}
                          value={values[occurrence]}
                          onChange={({ target: { value } }) => {
                            setValues((current) => ({
                              ...current,
                              [occurrence]: value,
                            }));
                            setAnswered((current) => ({
                              ...current,
                              [part]: true,
                            }));
                          }}
                        >
                          <option value="auto">Nur eindeutige Uhrzeit</option>
                          <option value="earlier">Erstes Vorkommen</option>
                          <option value="later">Zweites Vorkommen</option>
                        </Select>
                      )}
                    </Field>
                  ) : (
                    <input type="hidden" name={occurrence} value="auto" />
                  )}
                </div>
              );
            })}
          </>
        )}
        <FormAlert
          message={state.message}
          // Only a conflict needs the saved state; a new event has none, and leaving
          // the form drops the input.
          recoveryHref={
            state.errors || initial.operation === "create"
              ? undefined
              : calendarHref(initial)
          }
        />
        <Button
          disabled={pending}
          variant={removing ? "destructive" : "primary"}
          size="lg"
          className="w-full sm:w-auto"
        >
          {pending
            ? "Speichern …"
            : removing
              ? "Termin löschen"
              : "Termin speichern"}
        </Button>
      </fieldset>
      <TextLink href={calendarHref(initial)}>Abbrechen und zurück</TextLink>
    </form>
  );
}
