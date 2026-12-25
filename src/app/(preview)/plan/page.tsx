import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "Plan" };

export default function PlanPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Plan"
        title="Platz für das Wesentliche."
        description="Behalte deine nächsten Schritte im Blick – mit Priorität, Fälligkeit und einer übersichtlichen Aufgabenliste."
      />
      <Card className="items-start">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <CalendarDays className="size-5" aria-hidden="true" />
        </span>
        <CardTitle>Deine Aufgaben, dein Tempo</CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Melde dich an und schließe die Einrichtung ab. Danach kannst du
          Aufgaben verwalten, erledigen und nach Tag oder Woche anzeigen. Im
          Kalender verwaltest du eigene Termine mit Zeitzone und Tages- oder
          Wochenansicht. In deinen Zielen kannst du passende Aufgaben und
          Termine verknüpfen.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ButtonLink href="/account/plan" prefetch={false} size="lg">
            Private Aufgaben öffnen
          </ButtonLink>
          <TextLink href="/account/plan/calendar" prefetch={false}>
            Privaten Kalender öffnen
          </TextLink>
        </div>
      </Card>
      <TextLink href="/" tone="primary">
        Zum Überblick
      </TextLink>
    </div>
  );
}
