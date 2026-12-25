import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "info" | "success" | "warning" | "destructive";

const tones: Record<Tone, string> = {
  neutral: "border-border bg-card",
  info: "border-transparent bg-accent text-accent-foreground",
  success: "border-transparent bg-success-soft text-success",
  warning: "border-transparent bg-warning-soft text-warning",
  destructive: "border-transparent bg-destructive-soft text-destructive",
};

export function Callout({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  className,
  ...divProps
}: ComponentProps<"div"> & {
  tone?: Tone;
  icon?: LucideIcon;
  title?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-lg border p-4 text-sm leading-relaxed",
        tones[tone],
        className,
      )}
      {...divProps}
    >
      {Icon ? (
        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      ) : null}
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}
