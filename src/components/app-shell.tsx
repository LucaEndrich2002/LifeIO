import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Bell, Orbit, UserRound } from "lucide-react";
import { AppNavigation } from "@/components/app-navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { TextLink } from "@/components/ui/text-link";
import { accountNavigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type ShellMode = "preview" | "account" | "auth";

function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only fixed top-3 left-3 z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only"
    >
      Zum Inhalt springen
    </a>
  );
}

function Brand() {
  return (
    <Link
      href="/"
      aria-label="LifeOS – Startseite"
      className="inline-flex min-h-11 items-center gap-2.5 rounded-md"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Orbit className="size-5" aria-hidden="true" />
      </span>
      <span className="font-display text-xl font-medium tracking-tight">
        LifeOS
      </span>
    </Link>
  );
}

function DashboardLink() {
  return (
    <TextLink href="/" tone="muted" icon={ArrowLeft}>
      Zur Dashboard-Vorschau
    </TextLink>
  );
}

function Main({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <main id="main-content" tabIndex={-1} className={className}>
      {children}
    </main>
  );
}

export function AppShell({
  mode,
  children,
}: {
  mode: ShellMode;
  children: ReactNode;
}) {
  if (mode === "auth") {
    return (
      <div className="flex min-h-dvh flex-col">
        <SkipLink />
        <header className="mx-auto flex w-full max-w-md items-center justify-between gap-4 px-6 py-6">
          <Brand />
          <ThemeToggle />
        </header>
        <Main className="mx-auto w-full max-w-md flex-1 px-6 py-8">
          {children}
        </Main>
        <footer className="mx-auto w-full max-w-md px-6 pb-8">
          <DashboardLink />
        </footer>
      </div>
    );
  }

  const account = mode === "account";
  return (
    <div className="min-h-dvh lg:flex">
      <SkipLink />
      <div
        className={cn(
          "lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-8 lg:border-r lg:bg-card lg:px-4 lg:py-6",
          account && "hidden",
        )}
      >
        <div className="hidden px-2 lg:block">
          <Brand />
        </div>
        {account ? (
          <AppNavigation
            items={accountNavigation}
            label="Persönliche Bereiche"
            variant="sidebar"
          />
        ) : (
          // One instance: fixed bottom bar on mobile, sidebar list from `lg`.
          <AppNavigation variant="bottom" />
        )}
        <div className="mt-auto hidden px-2 lg:block">
          <ThemeToggle />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <p className="eyebrow hidden lg:block">
            Dein LifeOS
            <span className="mx-2 text-muted-foreground" aria-hidden="true">
              /
            </span>
            {account ? "Persönlicher Bereich" : "Ein guter Anfang"}
          </p>
          <div className="flex items-center gap-2">
            {account ? (
              <>
                <TextLink
                  href="/account/notifications"
                  icon={Bell}
                  className="size-11 justify-center lg:hidden"
                >
                  <span className="sr-only">Hinweise</span>
                </TextLink>
                <TextLink
                  href="/account"
                  icon={UserRound}
                  className="size-11 justify-center lg:hidden"
                >
                  <span className="sr-only">Profil</span>
                </TextLink>
              </>
            ) : (
              <>
                <Badge>PREVIEW</Badge>
                <TextLink href="/account" prefetch={false} tone="primary">
                  Mein Konto
                </TextLink>
              </>
            )}
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
          </div>
        </header>
        <Main className="flex-1 px-6 pt-8 pb-24 lg:px-10 lg:pt-10 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </Main>
        <footer className="px-6 pb-24 lg:px-10 lg:pb-8">
          <div className="mx-auto w-full max-w-6xl">
            {account ? (
              <DashboardLink />
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                LifeOS entsteht Schritt für Schritt. Diese Vorschau speichert
                noch keine persönlichen Daten.
              </p>
            )}
          </div>
        </footer>
      </div>
      {account && (
        <AppNavigation
          items={accountNavigation.slice(0, 5)}
          label="Persönliche Bereiche"
          variant="bottom"
          className="lg:hidden"
        />
      )}
    </div>
  );
}
