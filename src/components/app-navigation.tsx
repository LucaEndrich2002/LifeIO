"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  House,
  Sparkles,
  Target,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  navigation,
  type NavigationIcon,
  type NavigationItem,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const icons = {
  home: House,
  money: Wallet,
  plan: CalendarDays,
  goals: Target,
  ai: Sparkles,
  notifications: Bell,
  profile: UserRound,
} satisfies Record<NavigationIcon, unknown>;

// "bottom" is the fixed mobile bar; from `lg` on it falls back to the sidebar
// list, so a single instance can serve both breakpoints (preview mode). Hide
// it with `className="lg:hidden"` when a separate sidebar instance exists.
const variants = {
  sidebar: {
    nav: "flex flex-col gap-1",
    item: "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium",
  },
  bottom: {
    nav: "safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card shadow-overlay lg:static lg:flex lg:flex-col lg:gap-1 lg:border-t-0 lg:bg-transparent lg:pb-0 lg:shadow-none",
    item: "flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-md lg:px-3 lg:py-2 lg:text-sm",
  },
} as const;

export function AppNavigation({
  items = navigation,
  label = "Hauptnavigation",
  variant = "sidebar",
  className,
}: {
  items?: readonly NavigationItem[];
  label?: string;
  variant?: keyof typeof variants;
  className?: string;
}) {
  const pathname = usePathname();
  const styles = variants[variant];
  return (
    <nav aria-label={label} className={cn(styles.nav, className)}>
      {items.map(({ href, label: itemLabel, icon, exact }) => {
        const Icon = icons[icon];
        const active = exact
          ? pathname === href
          : href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              styles.item,
              "transition-colors duration-150",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {itemLabel}
          </Link>
        );
      })}
    </nav>
  );
}
