"use client";

import { useEffect, useRef } from "react";
import type { FormState } from "@/features/auth/form-state";

/**
 * Shows the first field with an error after every failed save. On a phone it
 * can be off screen, and the save then looks like a dead button. `state` is the
 * action result: a new object each time, so a repeated error counts as well.
 * Without such a field the button gets the focus back, which it loses while it
 * is disabled: Enter then tries again, and Tab does not start at the top.
 */
export function useFirstError(state: FormState) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const field = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    if (field) {
      // focus() alone can leave the label and the message outside the view.
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: "center" });
    } else if (
      state.status !== "idle" &&
      // Not taken from elsewhere: the focus is on the body, or in Safari on the
      // nearest focusable parent, because a click there does not focus a button.
      document.activeElement?.contains(form.current)
    )
      form.current
        ?.querySelector<HTMLElement>("button:not([type=button])")
        ?.focus({ preventScroll: true });
  }, [state]);
  return form;
}
