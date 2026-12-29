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
  "min-h-12 w-full min-w-0 rounded-md border border-input-border bg-card px-3 text-base text-foreground aria-invalid:border-destructive disabled:opacity-60";
// Text fields only: CSS counts every dropdown as read-only.
const textClasses = `${controlClasses} read-only:bg-muted`;

// Firefox and desktop Safari have no month picker and show a text field, where
// these apply. Browsers with a picker ignore placeholder and pattern.
const monthFormat = {
  placeholder: "JJJJ-MM",
  pattern: "(20\\d{2}|2100)-(0[1-9]|1[0-2])",
  title: "Format JJJJ-MM, zum Beispiel 2027-01",
};

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Keeps the DOM and the state of a form field equal where React does not.
 * What someone typed, picked or autofilled before hydration stays in the DOM,
 * but React does not tell the form, and its next render would silently reset
 * it. Report such a value once as an ordinary change. Forms with several
 * values in one state must therefore update it with a function. Forms with
 * saved data need autoComplete="off": after Back the browser fills in old
 * values, which look the same here and would overwrite newer ones.
 */
function useControl<T extends Control>({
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
  // React resets the form after every action. Text fields keep their value
  // then, but a dropdown, checkbox or radio button falls back to its default
  // and would show and send something else than the state.
  useLayoutEffect(() => {
    const node = ref.current;
    if (node instanceof HTMLSelectElement && value !== undefined)
      for (const option of node.options)
        option.toggleAttribute("selected", option.value === String(value));
    if (node instanceof HTMLInputElement && checked !== undefined)
      node.toggleAttribute("checked", checked);
  }, [value, checked]);
  return ref;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      ref={useControl<HTMLInputElement>(props)}
      className={cn(textClasses, className)}
      {...(props.type === "month" && monthFormat)}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      ref={useControl<HTMLTextAreaElement>(props)}
      className={cn(textClasses, "py-3", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      ref={useControl<HTMLSelectElement>(props)}
      className={cn(controlClasses, className)}
      {...props}
    />
  );
}

export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      ref={useControl<HTMLInputElement>(props)}
      type="checkbox"
      className={cn("size-5 shrink-0 rounded-sm accent-primary", className)}
      {...props}
    />
  );
}
