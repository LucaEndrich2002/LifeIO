import type { ComponentProps } from "react";
import { Field, Input } from "@/components/ui/field";

export function OnboardingField({
  label,
  error,
  id,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string; id: string }) {
  return (
    <Field id={id} label={label} error={error}>
      {(control) => <Input {...props} {...control} />}
    </Field>
  );
}
