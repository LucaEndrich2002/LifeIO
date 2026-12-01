import { cn } from "@/lib/utils";

export function Progress({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <progress
      aria-label={label}
      value={value}
      max={100}
      className={cn(
        "block h-2 w-full overflow-hidden rounded-full border-0 bg-muted text-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary",
        className,
      )}
    >
      {value} %
    </progress>
  );
}
