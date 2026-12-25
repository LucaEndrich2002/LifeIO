import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/utils";

export function Pagination({
  label,
  page,
  count,
  pageSize = 25,
  unit,
  href,
  reload = false,
  previousLabel = "Vorherige Seite",
  nextLabel = "Nächste Seite",
  firstLabel,
  className,
}: {
  label: string;
  page: number;
  count: number;
  pageSize?: number;
  unit: string;
  href: (page: number) => string;
  reload?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  firstLabel?: string;
  className?: string;
}) {
  if (count <= pageSize && page === 0) return null;
  const hasNext = (page + 1) * pageSize < count;
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-1 text-sm",
        className,
      )}
    >
      {page > 0 ? (
        <TextLink href={href(page - 1)} reload={reload}>
          {previousLabel}
        </TextLink>
      ) : null}
      <span className="py-3 text-muted-foreground">
        Seite {page + 1} · {count} {unit}
      </span>
      {hasNext ? (
        <TextLink href={href(page + 1)} reload={reload}>
          {nextLabel}
        </TextLink>
      ) : null}
      {firstLabel && page > 0 ? (
        <TextLink href={href(0)} reload={reload}>
          {firstLabel}
        </TextLink>
      ) : null}
    </nav>
  );
}
