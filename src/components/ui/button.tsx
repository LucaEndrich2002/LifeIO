import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary:
    "border border-input-border bg-card text-foreground hover:bg-muted",
  ghost: "text-primary hover:bg-accent",
  destructive: "bg-destructive text-primary-foreground hover:bg-destructive/90",
};

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11",
  lg: "min-h-12 px-5",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  );
}

type StyleProps = { variant?: ButtonVariant; size?: ButtonSize };

// No default `type`: a bare <Button> inside a form submits (native semantics).
export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & StyleProps) {
  return (
    <button
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
}

// `reload` renders a plain <a> to force a full page load.
export function ButtonLink({
  variant,
  size,
  className,
  reload,
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> &
  StyleProps & { href: string; reload?: boolean }) {
  const classes = buttonClasses({ variant, size, className });
  if (reload) {
    return <a href={href} className={classes} {...props} />;
  }
  return <Link href={href} className={classes} {...props} />;
}
