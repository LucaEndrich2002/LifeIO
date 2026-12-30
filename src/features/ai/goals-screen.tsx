import { notFound } from "next/navigation";
import { aiGoalsHref, aiGoalsPageSchema } from "@/domain/ai-goals";
import { requireMoneyAccount } from "@/server/money";
import { loadAiGoals } from "@/server/ai/goals-data";
import { aiConfig } from "@/server/ai/provider";
import { GoalsExplanationForm } from "@/features/ai/goals-form";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { TextLink } from "@/components/ui/text-link";

export async function AiGoalsScreen({ page = "0" }: { page?: string }) {
  const { supabase } = await requireMoneyAccount();
  if (typeof page !== "string" || !/^\d{1,4}$/.test(page)) notFound();
  const parsed = aiGoalsPageSchema.safeParse(Number(page));
  if (!parsed.success) notFound();
  const selected = parsed.data;
  const snapshot = await loadAiGoals(supabase, selected).catch(() => null);
  if (!snapshot)
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <PageHeader
          eyebrow="Life AI · Ziele"
          title="Zielübersicht nicht verfügbar"
          description="Deine Ziele konnten gerade nicht vollständig geladen werden."
          actions={
            <>
              <TextLink href={aiGoalsHref(selected)} reload>
                Erneut laden
              </TextLink>
              <TextLink href="/account/goals">Zu deinen Zielen</TextLink>
            </>
          }
        />
      </div>
    );
  const { facts } = snapshot;
  const configured = !!aiConfig();
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Life AI · Ziele"
        title="Deine Ziele mit Life AI"
        // With goals the form below says that there is no AI yet.
        description={
          configured || facts.goals.length
            ? "Welche Ziele brauchen Aufmerksamkeit? Prüfe Fortschritt und Termin-Hinweise, bevor du eine Einordnung freigibst."
            : "Erklärungen von Life AI gibt es noch nicht. Hier stehen Fortschritt und Termin-Hinweise deiner Ziele."
        }
        actions={<TextLink href="/account/ai">Zur Monatserklärung</TextLink>}
      />
      {selected < 1000 ? (
        <Pagination
          label="KI-Zielseiten"
          page={selected}
          count={facts.total}
          pageSize={6}
          unit="Ziele"
          href={aiGoalsHref}
          reload
          previousLabel="Vorherige Zielseite"
          nextLabel="Nächste Zielseite"
        />
      ) : (
        <nav
          aria-label="KI-Zielseiten"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm"
        >
          <TextLink href={aiGoalsHref(selected - 1)} reload>
            Vorherige Zielseite
          </TextLink>
          <span className="py-3 text-muted-foreground">
            Seite {selected + 1} · {facts.total} Ziele
          </span>
          {(selected + 1) * 6 < facts.total && (
            <TextLink href="/account/home?goal_page=1001#home-goals">
              Weitere Ziele im Dashboard
            </TextLink>
          )}
        </nav>
      )}
      {facts.goals.length ? (
        <GoalsExplanationForm
          key={snapshot.fingerprint}
          facts={facts}
          names={snapshot.names}
          fingerprint={snapshot.fingerprint}
          configured={configured}
        />
      ) : (
        <Card className="gap-3">
          <h2 className="font-semibold">
            {facts.total
              ? "Keine Ziele auf dieser Seite"
              : "Noch keine Ziele erfasst"}
          </h2>
          <p className="text-sm">
            {facts.total
              ? "Lade die erste Zielseite, um vorhandene Ziele zu prüfen."
              : `Lege ein Sparziel oder persönliches Ziel an. Danach ${configured ? "kannst du seinen Fortschritt hier einordnen lassen" : "siehst du hier seinen Fortschritt"}.`}
          </p>
          <TextLink
            href={facts.total ? aiGoalsHref(0) : "/account/goals"}
            className="self-start"
          >
            {facts.total ? "Zur ersten Zielseite" : "Ziele verwalten"}
          </TextLink>
        </Card>
      )}
    </div>
  );
}
