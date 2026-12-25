import type { Metadata } from "next";
import { Target } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Goals"
        title="Aus Wünschen werden Ziele."
        description="Plane persönliche Ziele mit Meilensteinen und Sparziele mit echten Einzahlungen."
      />
      <Card className="items-start">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Target className="size-5" aria-hidden="true" />
        </span>
        <CardTitle>Dein Fortschritt im Blick</CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Melde dich an und schließe die Einrichtung ab. Danach kannst du
          persönliche Ziele mit Meilensteinen verfolgen, Sparziele verwalten und
          Einzahlungen erfassen.
        </p>
        <ButtonLink href="/account/goals" prefetch={false} size="lg">
          Private Ziele öffnen
        </ButtonLink>
      </Card>
      <TextLink href="/" tone="primary">
        Zum Überblick
      </TextLink>
    </div>
  );
}
