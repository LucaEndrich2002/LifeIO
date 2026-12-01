import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "Money" };

export default function MoneyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Money"
        title="Dein Geld, gut sortiert."
        description="Erfasse deine Einnahmen und variablen Ausgaben und sieh, was nach Fixkosten und geplanter Sparrate bleibt."
      />
      <Card className="items-start">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Wallet className="size-5" aria-hidden="true" />
        </span>
        <CardTitle>Deine persönliche Monatsübersicht</CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Melde dich an und schließe deine Einrichtung ab, um mit deinen eigenen
          Angaben zu arbeiten. Verwalte laufende Fixkosten und plane ein
          Monatsbudget für deine variablen Ausgaben.
        </p>
        <ButtonLink href="/account/money" prefetch={false} size="lg">
          Private Finanzübersicht öffnen
        </ButtonLink>
      </Card>
      <TextLink href="/" tone="primary">
        Zum Überblick
      </TextLink>
    </div>
  );
}
