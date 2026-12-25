"use client";

import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type ComponentProps,
} from "react";
import { cn } from "@/lib/utils";

const controlClasses =
  "min-h-12 w-full min-w-0 rounded-md border border-input-border bg-card px-3 text-base text-foreground read-only:bg-muted disabled:opacity-60";

// Firefox and desktop Safari have no month picker and show a text field, where
// these apply. Browsers with a picker ignore placeholder and pattern.
const monthFormat = {
  placeholder: "JJJJ-MM",
  pattern: "(20\\d{2}|2100)-(0[1-9]|1[0-2])",
  title: "Format JJJJ-MM, zum Beispiel 2027-01",
};

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * What someone typed, picked or autofilled before hydration stays in the DOM,
 * but React does not tell the form, and its next render would silently reset
 * it. Report such a value once as an ordinary change. Forms with several
 * values in one state must therefore update it with a function. Forms with
 * saved data need autoComplete="off": after Back the browser fills in old
 * values, which look the same here and would overwrite newer ones.
 */
function useEarlyChange<T extends Control>({
  value,
  checked,
  onChange,
}: {
  value?: ComponentProps<"input">["value"];
  checked?: boolean;
  onChange?: (event: ChangeEvent<T>) => void;
}) {
  const ref = useRef<T>(null);
  const report = useEffectEvent(() => {
    const node = ref.current;
    if (!node) return;
    const early =
      node instanceof HTMLInputElement &&
      (node.type === "checkbox" || node.type === "radio")
        ? // Browsers report only the radio button that was picked.
          checked !== undefined &&
          node.checked !== checked &&
          (node.type === "checkbox" || node.checked)
        : value !== undefined && node.value !== String(value);
    if (early)
      onChange?.({ target: node, currentTarget: node } as ChangeEvent<T>);
  });
  useLayoutEffect(() => report(), []);
  return ref;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      ref={useEarlyChange<HTMLInputElement>(props)}
      className={cn(controlClasses, className)}
      {...(props.type === "month" && monthFormat)}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      ref={useEarlyChange<HTMLTextAreaElement>(props)}
      className={cn(controlClasses, "py-3", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      ref={useEarlyChange<HTMLSelectElement>(props)}
      className={cn(controlClasses, className)}
      {...props}
    />
  );
}

export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      ref={useEarlyChange<HTMLInputElement>(props)}
      type="checkbox"
      className={cn("size-5 shrink-0 rounded-sm accent-primary", className)}
      {...props}
    />
  );
}
