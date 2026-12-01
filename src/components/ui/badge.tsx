import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { Tone } from "./callout";

const tones: Record<Tone, string> = {
  neutral: "bg-muted text-foreground",
  info: "bg-accent text-accent-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  destructive: "bg-destructive-soft text-destructive",
};

export function Badge({
  tone = "neutral",
  className,
  ...spanProps
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...spanProps}
    />
  );
}
