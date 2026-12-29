import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { Callout } from "@/components/ui/callout";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { homeInsightHref, type HomeQuery } from "@/domain/home";
import { monthLabel } from "@/domain/money";
import { loadHomeInsight } from "@/server/ai/home-data";
import { aiConfig } from "@/server/ai/provider";
import { MonthForm } from "@/features/ai/month-form";
import { PlanExplanationForm } from "@/features/ai/plan-form";
import { GoalsExplanationForm } from "@/features/ai/goals-form";

type Props = {
  client: SupabaseClient<Database>;
  query: HomeQuery;
  now: Date;
};

export function HomeAiInsight(props: Props) {
  const { query } = props;
  const configured = !!aiConfig();
  return (
    <section id="home-ai" aria-labelledby="home-ai-title">
      <Card>
        <CardHeader>
          <CardTitle id="home-ai-title" className="flex items-center gap-2">
            <Sparkles
              aria-hidden="true"
              className="size-5 shrink-0 text-primary"
            />
            Dein Überblick mit Life AI
          </CardTitle>
          <CardDescription>
            {configured
              ? "Wähle einen Bereich, prüfe die Vorschau und entscheide dann, ob du die Daten an OpenAI senden möchtest. Deine Erklärung erscheint hier. Beim Öffnen oder Wechseln wird noch nichts gesendet."
              : "Erklärungen von Life AI gibt es noch nicht. Du kannst dir schon ansehen, welche Angaben später dafür verwendet würden. Es wird nichts gesendet."}
          </CardDescription>
        </CardHeader>
        <nav
          aria-label="Bereich für die KI-Einordnung"
          className="grid gap-2 sm:grid-cols-3"
        >
          {(
            [
              ["month", "Meinen Monat einordnen", monthLabel(query.month)],
              [
                "plan",
                "Meine Woche einordnen",
                "Aktuelle Woche · Aufgaben und Termine",
              ],
              [
                "goals",
                "Meine Ziele einordnen",
                query.goal_page
                  ? `Ziele auf Seite ${query.goal_page + 1}`
                  : "Sparziele und persönliche Ziele",
              ],
            ] as const
          ).map(([insight, label, detail]) => (
            <a
              key={insight}
              href={homeInsightHref({ ...query, insight })}
              aria-current={query.insight === insight ? "true" : undefined}
              className="group min-w-0 space-y-1 rounded-md border border-input-border p-4 text-sm transition-colors hover:bg-muted aria-[current=true]:border-transparent aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
            >
              <span className="block font-medium">{label}</span>
              <span className="block text-muted-foreground group-aria-[current=true]:text-accent-foreground">
                {detail}
              </span>
            </a>
          ))}
        </nav>
        {query.insight && (
          <div>
            <TextLink
              href={homeInsightHref({ ...query, insight: undefined })}
              reload
            >
              KI-Bereich schließen
            </TextLink>
          </div>
        )}
        <Suspense
          key={homeInsightHref(query)}
          fallback={
            <p role="status" className="text-sm text-muted-foreground">
              Deine Datenvorschau wird geladen …
            </p>
          }
        >
          <HomeAiPreview {...props} />
        </Suspense>
      </Card>
    </section>
  );
}

export async function HomeAiPreview({ client, query, now }: Props) {
  const result = await loadHomeInsight(client, query, now);
  const reloadHref = homeInsightHref(query);
  if (result.status === "idle")
    return (
      <p className="text-sm text-muted-foreground">
        Noch kein Bereich ausgewählt. Die Hinweise weiter oben beruhen auf
        festen Regeln und kommen ohne KI aus.
      </p>
    );
  if (result.status === "unavailable")
    return (
      <Callout tone="destructive" role="alert">
        <p>
          Die KI-Datenvorschau ist gerade nicht verfügbar. Deinen Überblick und
          die Originaldaten kannst du weiter nutzen.
        </p>
        <TextLink href={reloadHref} reload tone="default">
          Datenvorschau erneut laden
        </TextLink>
      </Callout>
    );
  if (result.status === "page_limit")
    return (
      <div className="space-y-2 text-sm">
        <p>
          Diese Zielseite liegt außerhalb der KI-Vorschau. Deine Ziele bleiben
          oben im Dashboard erreichbar.
        </p>
        <TextLink href={homeInsightHref({ ...query, goal_page: 0 })} reload>
          Erste Zielseite für die KI öffnen
        </TextLink>
      </div>
    );
  const shared = { configured: !!aiConfig(), reloadHref };
  if (result.kind === "month")
    return (
      <MonthForm
        key={result.snapshot.fingerprint}
        {...result.snapshot}
        {...shared}
      />
    );
  if (result.kind === "plan")
    return (
      <PlanExplanationForm
        key={result.snapshot.fingerprint}
        {...result.snapshot}
        {...shared}
      />
    );
  if (!result.snapshot.facts.goals.length)
    return (
      <div className="space-y-2 text-sm">
        <p>
          {result.snapshot.facts.total
            ? "Auf dieser Zielseite gibt es keine Ziele für eine Erklärung."
            : "Noch keine Ziele für eine Erklärung erfasst."}
        </p>
        {result.snapshot.facts.total ? (
          <TextLink href={homeInsightHref({ ...query, goal_page: 0 })} reload>
            Erste Zielseite für die KI öffnen
          </TextLink>
        ) : (
          <TextLink href="/account/goals">
            Ziele für die KI-Übersicht anlegen
          </TextLink>
        )}
      </div>
    );
  return (
    <GoalsExplanationForm
      key={result.snapshot.fingerprint}
      {...result.snapshot}
      {...shared}
    />
  );
}
