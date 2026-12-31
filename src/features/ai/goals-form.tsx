"use client";
import {
  aiGoalsHref,
  aiGoalsSource,
  aiGoalAssessment,
  aiGoalAssessmentLabels,
  aiOverviewGoalRows,
  type AiGoalsFacts,
  type AiGoalsAnswerState,
} from "@/domain/ai-goals";
import { countLabel } from "@/domain/count-label";
import { taskDateLabel } from "@/domain/tasks";
import { askAiGoals } from "@/server/ai-actions";
import { ExplanationForm } from "@/features/ai/explanation-form";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/utils";

export function GoalsExplanationForm({
  facts,
  names,
  fingerprint,
  configured,
  reloadHref,
}: {
  facts: AiGoalsFacts;
  names: { id: string; name: string }[];
  fingerprint: string;
  configured: boolean;
  reloadHref?: string;
}) {
  return (
    <ExplanationForm<AiGoalsAnswerState>
      subject="goals"
      configured={configured}
      fingerprint={fingerprint}
      hiddenFields={{ page: String(facts.page) }}
      sources={{ goals: aiGoalsSource(facts.page) }}
      reloadHref={reloadHref ?? aiGoalsHref(facts.page)}
      initialState={{ status: "idle" }}
      submit={askAiGoals}
    >
      <section aria-label="Verwendete Zieldaten">
        <Card>
          <h2 className="text-lg font-semibold">
            Deine Ziele auf dieser Seite
          </h2>
          <p className="text-sm">
            Stand: {taskDateLabel(facts.as_of)} · {facts.time_zone} ·
            Sparbeträge in EUR
          </p>
          <p className="text-sm">
            Seite {facts.page + 1} · {facts.goals.length} von{" "}
            {countLabel(facts.total, "Ziel", "Zielen")}. Offene Ziele zuerst,
            nach Zieldatum.
          </p>
          {facts.total > facts.goals.length && (
            <Callout tone="warning">
              Ausschnitt: Die Erklärung umfasst nur die Ziele dieser Seite.
              Wechsle die Seite, um weitere Ziele zu prüfen und neu freizugeben.
            </Callout>
          )}
          <p className="text-sm text-muted-foreground">
            Die Namen dienen hier zur Zuordnung. OpenAI erhält nur die Kürzel
            Ziel A bis Ziel F; auf jeder Seite beginnen diese neu.
          </p>
          <ul className="space-y-4">
            {facts.goals.map((goal, index) => {
              const entry = names[index]!;
              const assessment = aiGoalAssessment(goal, facts.as_of);
              return (
                <li
                  key={goal.label}
                  className="space-y-3 rounded-lg border bg-card p-4"
                >
                  <h3 className="font-semibold break-words">
                    Ziel {goal.label}: {entry.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {goal.kind === "financial"
                      ? "Sparziel"
                      : "Persönliches Ziel"}
                  </p>
                  <p
                    className={cn(
                      "text-sm font-medium",
                      (assessment === "overdue" || assessment === "late") &&
                        "text-destructive",
                    )}
                  >
                    {aiGoalAssessmentLabels[assessment]}
                  </p>
                  <dl className="space-y-2">
                    {aiOverviewGoalRows(goal).map(([label, value]) => (
                      <div
                        key={label}
                        className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm"
                      >
                        <dt>{label}</dt>
                        <dd className="ml-auto min-w-0 text-right font-semibold tabular-nums break-words">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <TextLink href={`/account/goals/${entry.id}`}>
                    Ziel {goal.label} prüfen
                  </TextLink>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted-foreground">
            Sparprognosen nehmen Beiträge am Monatsende ab dem Folgemonat an;
            geplante Ratenänderungen und Pausen gelten weiter. Keine automatisch
            nachgeholten Beiträge, Zinsen oder Renditen. Geplantes Sparen ist
            keine Einzahlung. Gemeinsame Finanzierbarkeit und Zielverknüpfungen
            werden hier nicht geprüft.
          </p>
          <p className="text-sm text-muted-foreground">
            Persönliche Ziele zeigen den Stand erfasster Meilensteine. Ohne
            Dauer und Zeitplan lässt sich kein zukünftiger Abschluss
            vorhersagen. Ein erreichtes Ziel belegt nicht, wann es erreicht
            wurde.
          </p>
          <TextLink
            href={aiGoalsSource(facts.page).href}
            className="self-start"
          >
            Ziele und Fortschritt im Dashboard prüfen
          </TextLink>
        </Card>
      </section>
    </ExplanationForm>
  );
}
