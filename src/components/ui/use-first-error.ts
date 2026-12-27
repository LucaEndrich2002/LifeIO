"use client";

import { useEffect, useRef } from "react";

/**
 * Shows the first field with an error after every failed save. On a phone it
 * can be off screen, and the save then looks like a dead button. `state` is the
 * action result: a new object each time, so a repeated error counts as well.
 */
export function useFirstError(state: object) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const field = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    // focus() alone can leave the label and the message outside the view.
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  }, [state]);
  return form;
}
