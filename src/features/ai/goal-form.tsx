"use client";
import {
  aiGoalRows,
  aiGoalSource,
  type AiGoalFacts,
  type AiGoalAnswerState,
} from "@/domain/ai-goal";
import { askAiGoal } from "@/server/ai-actions";
import { ExplanationForm } from "@/features/ai/explanation-form";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";

export function GoalExplanationForm({
  id,
  facts,
  fingerprint,
  configured,
}: {
  id: string;
  facts: AiGoalFacts;
  fingerprint: string;
  configured: boolean;
}) {
  const source = aiGoalSource(id);
  return (
    <ExplanationForm<AiGoalAnswerState>
      subject="goal"
      configured={configured}
      fingerprint={fingerprint}
      hiddenFields={{ goal_id: id }}
      sources={{ projection: source }}
      reloadHref={`/account/ai/goals/${id}`}
      initialState={{ status: "idle" }}
      submit={askAiGoal}
    >
      <section aria-label="Verwendete Prognosedaten">
        <Card>
          <h2 className="text-lg font-semibold">
            Deine berechnete Sparprognose
          </h2>
          <p className="text-sm text-muted-foreground">
            {facts.time_zone} · EUR
          </p>
          <dl className="space-y-2">
            {aiGoalRows(facts).map(([label, value]) => (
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
          <p className="text-sm leading-relaxed text-muted-foreground">
            Die Prognose startet beim tatsächlichen Sparstand. Geplante Beiträge
            zählen am Monatsende ab dem Folgemonat; gespeicherte Ratenänderungen
            und Pausen sind berücksichtigt. Vergangene oder laufende Monate
            werden nicht aufgefüllt. Die letzte Rate gilt bis zur nächsten
            Änderung. Die letzte nötige Einzahlung kann kleiner sein.
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ohne Zinsen oder Rendite. Die Prognose setzt tatsächliches Sparen
            voraus und prüft nicht, ob dein Monatsbudget ausreicht. Es wird kein
            Geld gebucht. Der Zielname bleibt in LifeOS, sofern du ihn nicht
            selbst in die Frage schreibst.
          </p>
          <TextLink href={source.href} className="self-start">
            Sparziel und Prognose prüfen
          </TextLink>
        </Card>
      </section>
    </ExplanationForm>
  );
}
