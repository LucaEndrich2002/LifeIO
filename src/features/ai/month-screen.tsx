import { notFound } from "next/navigation";
import { monthInZone, monthSchema } from "@/domain/money";
import { requireMoneyAccount } from "@/server/money";
import { loadAiMonth } from "@/server/ai/month-data";
import { aiConfig } from "@/server/ai/provider";
import { MonthForm } from "@/features/ai/month-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export async function AiMonthScreen({ month }: { month?: string }) {
  const account = await requireMoneyAccount();
  const parsed = monthSchema.safeParse(
    month ?? monthInZone(new Date(), account.profile.time_zone),
  );
  if (!parsed.success) notFound();
  const snapshot = await loadAiMonth(account.supabase, parsed.data);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Life AI · Monat"
        title="Dein Monat mit Life AI"
        description={
          aiConfig()
            ? "Verstehe deinen Finanzmonat – mit deinen Daten und nachvollziehbaren Quellen."
            : "Erklärungen von Life AI gibt es noch nicht. Hier siehst du schon, welche Angaben später dafür verwendet würden."
        }
      />
      <Card className="gap-2">
        <h2 className="font-semibold">Wann erreiche ich mein Sparziel?</h2>
        <p className="text-sm text-muted-foreground">
          Öffne ein Sparziel und wähle „Sparprognose mit Life AI verstehen“. Die
          berechnete Prognose ist auch ohne KI-Antwort verfügbar.
        </p>
        <TextLink href="/account/goals" className="self-start">
          Sparziel auswählen
        </TextLink>
      </Card>
      <Card className="gap-2">
        <h2 className="font-semibold">Was sollte ich diese Woche erledigen?</h2>
        <p className="text-sm text-muted-foreground">
          Prüfe deine offenen Aufgaben und anstehenden Termine, bevor du sie zur
          Einordnung freigibst.
        </p>
        <TextLink href="/account/ai/plan" className="self-start">
          Aufgaben und Termine mit Life AI
        </TextLink>
      </Card>
      <Card className="gap-2">
        <h2 className="font-semibold">Welche Ziele brauchen Aufmerksamkeit?</h2>
        <p className="text-sm text-muted-foreground">
          Vergleiche Sparziele und persönliche Ziele mit ihrem Fortschritt und
          nachvollziehbaren Termin-Hinweisen.
        </p>
        <TextLink href="/account/ai/goals" className="self-start">
          Ziele gemeinsam mit Life AI betrachten
        </TextLink>
      </Card>
      <form action="/account/ai" className="flex flex-wrap items-end gap-3">
        <Field
          id="ai-month"
          label="Monat auswählen"
          className="w-full min-w-0 sm:w-auto sm:flex-1"
        >
          {(control) => (
            <Input
              {...control}
              name="month"
              type="month"
              defaultValue={parsed.data}
              min="2000-01"
              max="2100-12"
              required
            />
          )}
        </Field>
        <Button variant="secondary" size="lg" className="w-full sm:w-auto">
          Daten anzeigen
        </Button>
      </form>
      <MonthForm
        key={snapshot.fingerprint}
        facts={snapshot.facts}
        fingerprint={snapshot.fingerprint}
        configured={!!aiConfig()}
      />
    </div>
  );
}
