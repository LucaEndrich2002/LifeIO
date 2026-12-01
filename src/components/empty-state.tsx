import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  href,
  linkLabel,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  const resolvedAction =
    action ??
    (href && linkLabel ? (
      <TextLink tone="primary" icon={ArrowUpRight} href={href}>
        {linkLabel}
      </TextLink>
    ) : null);
  return (
    <div className={cn("flex h-full flex-col items-start", className)}>
      {Icon ? (
        <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      ) : null}
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {resolvedAction ? (
        <div className="mt-auto pt-5">{resolvedAction}</div>
      ) : null}
    </div>
  );
}
