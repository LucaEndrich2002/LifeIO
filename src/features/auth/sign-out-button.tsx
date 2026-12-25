"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { signOut, signOutAllDevices } from "@/server/auth-actions";

export function SignOutButton({ allDevices }: { allDevices?: boolean }) {
  const [state, action, pending] = useActionState(signOut, { status: "idle" });
  const [allState, allAction, allPending] = useActionState(signOutAllDevices, {
    status: "idle",
  });
  const disabled = pending || allPending;
  return (
    <div>
      {/* One form per action: a shared form loses the second one's error
          when it is submitted before hydration. */}
      <div className="flex flex-wrap gap-3">
        <form action={action}>
          <Button variant="secondary" disabled={disabled}>
            {pending ? "Abmelden …" : "Abmelden"}
          </Button>
        </form>
        {allDevices && (
          <form action={allAction}>
            <Button variant="secondary" disabled={disabled}>
              {allPending ? "Abmelden …" : "Auf allen Geräten abmelden"}
            </Button>
          </form>
        )}
      </div>
      <FormAlert message={allState.message ?? state.message} className="mt-3" />
    </div>
  );
}
