"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import type { FormState } from "@/features/auth/form-state";
import { signOut, signOutAllDevices } from "@/server/auth-actions";

function SignOutForm({
  action,
  label,
}: {
  action: () => Promise<FormState>;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      {/* `disabled` would drop the focus; Safari does not focus on click. */}
      <Button
        variant="secondary"
        aria-disabled={pending}
        onClick={(event) => event.currentTarget.focus()}
        className="aria-disabled:opacity-60"
      >
        {pending ? "Abmelden …" : label}
      </Button>
      {!pending && <FormAlert message={state.message} className="mt-3" />}
    </form>
  );
}

export function SignOutButton({ allDevices }: { allDevices?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      <SignOutForm action={signOut} label="Abmelden" />
      {allDevices && (
        <SignOutForm
          action={signOutAllDevices}
          label="Auf allen Geräten abmelden"
        />
      )}
    </div>
  );
}
