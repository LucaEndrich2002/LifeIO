"use client";

import { useState } from "react";

/**
 * An error names the position a row had when it was sent. This finds it by the
 * row's key, because rows can be removed since. `errors` has to be the object
 * from the action result: a new one means a new answer.
 */
export function useRowErrors(
  errors: Record<string, string> | undefined,
  items: { key: number }[],
) {
  const now = { errors, keys: items.map((item) => item.key) };
  const [sent, setSent] = useState(now);
  if (sent.errors !== errors) setSent(now);
  return (key: number, field: string) =>
    errors?.[`items.${sent.keys.indexOf(key)}.${field}`];
}
