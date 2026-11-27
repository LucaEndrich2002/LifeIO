import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  titleAs: Title = "h1",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  titleAs?: "h1" | "h2";
  className?: string;
}) {
  return (
    <header className={cn("space-y-3", className)}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Title className="text-display break-words">{title}</Title>
      {description ? (
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {actions ? (
        <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">{actions}</div>
      ) : null}
    </header>
  );
}
