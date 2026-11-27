import Link from "next/link";

const linkClasses =
  "inline-flex min-h-11 items-center rounded-md border border-input-border px-4 text-sm font-medium transition-colors aria-[current=page]:border-transparent aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground";

export function SegmentedNav({
  label,
  items,
  className,
}: {
  label: string;
  items: { href: string; label: string; current: boolean; reload?: boolean }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const props = {
            href: item.href,
            className: linkClasses,
            "aria-current": item.current ? ("page" as const) : undefined,
          };
          return item.reload ? (
            <a key={item.href} {...props}>
              {item.label}
            </a>
          ) : (
            <Link key={item.href} {...props}>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
