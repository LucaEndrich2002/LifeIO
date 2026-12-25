import type { LucideIcon } from "lucide-react";

export function Stat({
  label,
  value,
  description,
  icon: Icon,
  testId,
  className,
}: {
  label: string;
  value: string;
  description?: string;
  icon?: LucideIcon;
  testId?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dl>
        <dt className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          {label}
          {Icon ? (
            <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          ) : null}
        </dt>
        <dd className="mt-3 text-stat break-words" data-testid={testId}>
          {value}
        </dd>
      </dl>
      {description ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
