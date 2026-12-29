import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  as: Title = "h2",
  id,
  title,
  description,
  action,
  className,
}: {
  as?: "h2" | "h3";
  id?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap justify-between gap-4",
        description ? "items-start" : "items-center",
        className,
      )}
    >
      <div>
        <Title
          id={id}
          className={
            Title === "h2"
              ? "text-lg font-semibold tracking-tight"
              : "text-base font-semibold"
          }
        >
          {title}
        </Title>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
