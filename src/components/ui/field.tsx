import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const controlClasses =
  "min-h-12 w-full min-w-0 rounded-md border border-input-border bg-card px-3 text-base text-foreground read-only:bg-muted disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClasses, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea className={cn(controlClasses, "py-3", className)} {...props} />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClasses, className)} {...props} />;
}

export function Checkbox({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      className={cn("size-5 shrink-0 rounded-sm accent-primary", className)}
      {...props}
    />
  );
}

export function ConfirmCheckbox({
  children,
  className,
  ...inputProps
}: ComponentProps<"input">) {
  return (
    <label
      className={cn(
        "flex min-h-12 items-start gap-3 rounded-md border border-input-border bg-card p-4 text-sm",
        className,
      )}
    >
      <Checkbox {...inputProps} />
      <span>{children}</span>
    </label>
  );
}

export function FieldError({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p id={id} className="mt-2 text-sm font-medium text-destructive">
      <span className="sr-only">Fehler:</span> {children}
    </p>
  );
}

export type FieldControl = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

export function Field({
  id,
  label,
  help,
  error,
  helpId = `${id}-help`,
  describedBy,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  helpId?: string;
  describedBy?: string;
  className?: string;
  children: (control: FieldControl) => ReactNode;
}) {
  const describedByIds = [
    help ? helpId : undefined,
    error ? `${id}-error` : undefined,
    describedBy,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        "aria-describedby": describedByIds || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {help ? (
        <p
          id={helpId}
          className="mt-2 text-xs leading-relaxed text-muted-foreground"
        >
          {help}
        </p>
      ) : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}
