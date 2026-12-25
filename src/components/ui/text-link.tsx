import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type TextLinkTone = "default" | "muted" | "destructive" | "primary";

const tones: Record<TextLinkTone, string> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  destructive: "text-destructive",
  primary: "text-primary",
};

const sizes = { sm: "text-sm", base: "text-base" } as const;

// `reload` renders a plain <a> to force a full page load.
export function TextLink({
  href,
  tone = "default",
  size = "sm",
  reload,
  icon: Icon,
  className,
  children,
  ...anchorProps
}: Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  tone?: TextLinkTone;
  size?: keyof typeof sizes;
  reload?: boolean;
  icon?: LucideIcon;
}) {
  const classes = cn(
    "inline-flex min-h-11 items-center gap-1.5 rounded-sm underline decoration-1 underline-offset-4 hover:decoration-2",
    tones[tone],
    sizes[size],
    className,
  );
  const content = (
    <>
      {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
      {children}
    </>
  );
  if (reload) {
    return (
      <a href={href} className={classes} {...anchorProps}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...anchorProps}>
      {content}
    </Link>
  );
}
