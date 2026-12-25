import { cn } from "@/lib/utils";
import { TextLink } from "./text-link";

const tones = {
  destructive: "border-transparent bg-destructive-soft text-destructive",
  info: "border-transparent bg-accent text-accent-foreground",
  success: "border-transparent bg-success-soft text-success",
} as const;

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
  if (!message) return null;
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-4 text-sm leading-relaxed",
        tones[tone],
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
