"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Field, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";
import { saveProfile } from "@/server/profile-actions";

export function ProfileForm({
  initial,
  timeZones,
  clearNotice = false,
}: {
  initial: { display_name: string; time_zone: string };
  timeZones: string[];
  clearNotice?: boolean;
}) {
  const [state, action, pending] = useSaveAction(saveProfile);
  const formRef = useFirstError(state);
  const router = useRouter();
  useEffect(() => {
    // One status line per page: the saved profile replaces the password notice.
    if (clearNotice && state.status === "success")
      router.replace("/account", { scroll: false });
  }, [clearNotice, router, state]);
  const [name, setName] = useState(initial.display_name);
  const [timeZone, setTimeZone] = useState(initial.time_zone);
  return (
    <form
      ref={formRef}
      action={action}
      autoComplete="off"
      className="space-y-5"
    >
      <Field
        id="display_name"
        label="Anzeigename"
        error={state.errors?.display_name}
      >
        {(control) => (
          <Input
            {...control}
            name="display_name"
            autoComplete="nickname"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
          />
        )}
      </Field>
      <Field
        id="time_zone"
        label="Zeitzone"
        help="Diese Zeitzone bestimmt deine Tages- und Monatsgrenzen."
        helpId="timezone-help"
        error={state.errors?.time_zone}
      >
        {(control) => (
          <Select
            {...control}
            name="time_zone"
            value={timeZone}
            onChange={(event) => setTimeZone(event.target.value)}
          >
            {timeZones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Callout title="Euro · Deutsch · Wochenbeginn Montag">
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Diese Vorgaben gelten derzeit für alle Konten.
        </p>
        <input type="hidden" name="currency" value="EUR" />
      </Callout>
      {state.status === "error" && <FormAlert message={state.message} />}
      {/* Always mounted: screen readers announce changes in an existing region. */}
      <div aria-live="polite" className="empty:mb-0">
        {state.status === "success" && (
          <FormAlert message={state.message} role="status" tone="success" />
        )}
      </div>
      <Button size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Speichern …" : "Profil speichern"}
      </Button>
    </form>
  );
}
