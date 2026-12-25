"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { signOut } from "@/server/auth-actions";

export function SignOutButton() {
  const [state, action, pending] = useActionState(signOut, { status: "idle" });
  return (
    <form action={action}>
      <Button variant="secondary" disabled={pending}>
        {pending ? "Abmelden …" : "Abmelden"}
      </Button>
      <FormAlert message={state.message} className="mt-3" />
    </form>
  );
}
