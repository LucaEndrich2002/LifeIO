"use client";

import { useState, type ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PreviewSwitcher({
  example,
  empty,
}: {
  example: ReactNode;
  empty: ReactNode;
}) {
  const [view, setView] = useState<"example" | "empty">("example");
  return (
    <>
      <Card className="gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-start gap-3">
          <FlaskConical
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Das ist nicht dein Konto</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Du siehst die öffentliche Vorschau. Alle gezeigten Daten sind
              fiktiv.
            </p>
            <ButtonLink href="/account/home" prefetch={false} className="mt-3">
              Zu meinem Konto
            </ButtonLink>
          </div>
        </div>
        <div
          role="group"
          aria-label="Vorschauansicht"
          className="flex shrink-0 gap-1 rounded-lg bg-muted p-1"
        >
          {(
            [
              ["example", "Beispieldaten"],
              ["empty", "Ohne Einträge"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              variant="ghost"
              aria-pressed={view === value}
              aria-controls="dashboard-preview"
              onClick={() => setView(value)}
              className={cn(
                "flex-1 border sm:whitespace-nowrap",
                view === value
                  ? "border-input-border bg-card text-foreground hover:bg-card"
                  : "border-transparent text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              {label}
            </Button>
          ))}
        </div>
      </Card>
      <div id="dashboard-preview">{view === "example" ? example : empty}</div>
    </>
  );
}
