import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export const metadata: Metadata = { title: "AI" };

export default function AIPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="AI"
        title="Dein Alltag im Zusammenhang."
        description="Prüfe deine eigenen Monatssummen und lasse sie auf Wunsch erklären. Du entscheidest vor jeder Anfrage, ob du die angezeigten Daten an OpenAI senden möchtest."
      />
      <Card className="items-start">
        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Die private Monatsansicht setzt ein eingerichtetes Konto voraus.
          KI-Erklärungen benötigen zusätzlich eine eingerichtete KI-Verbindung.
          Im Konto findest du außerdem die Vorschau für deine Woche, deine Ziele
          und die Prognose einzelner Sparziele.
        </p>
        <ButtonLink href="/account/ai" size="lg">
          Privaten KI-Monatsüberblick öffnen
        </ButtonLink>
      </Card>
      <TextLink href="/" tone="primary">
        Zum Überblick
      </TextLink>
    </div>
  );
}
