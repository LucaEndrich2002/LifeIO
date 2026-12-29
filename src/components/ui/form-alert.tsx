"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { TextLink } from "./text-link";

const tones = {
  destructive: "border-transparent bg-destructive-soft text-destructive",
  info: "border-transparent bg-accent text-accent-foreground",
  success: "border-transparent bg-success-soft text-success",
} as const;

/**
 * Inside a form it is hidden while the form is being sent and inserted anew with
 * the answer: screen readers read out a change only, and a repeated message has
 * the same text.
 */
export function FormAlert({
  message,
  role = "alert",
  tone = "destructive",
  recoveryHref,
  recoveryLabel = "Aktuellen Stand öffnen",
  className,
}: {
  message?: string;
  role?: "alert" | "status";
  tone?: keyof typeof tones;
  recoveryHref?: string;
  recoveryLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  if (!message) return null;
  return (
    <div
      key={String(pending)}
      role={role}
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-4 text-sm leading-relaxed",
        tones[tone],
        pending && "invisible",
        className,
      )}
    >
      <p>{message}</p>
      {recoveryHref ? (
        <TextLink href={recoveryHref} reload tone="default">
          {recoveryLabel}
        </TextLink>
      ) : null}
    </div>
  );
}
