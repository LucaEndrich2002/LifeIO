import type { z } from "zod";
import { Card, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import { TextLink } from "@/components/ui/text-link";
import { countLabel } from "@/domain/count-label";
import {
  milestoneProgress,
  type milestoneSnapshotSchema,
} from "@/domain/milestones";
import { MilestoneForm } from "@/features/goals/milestone-form";

export function MilestonesSection({
  goalId,
  data,
  page,
  kind = "financial",
}: {
  goalId: string;
  data: z.output<typeof milestoneSnapshotSchema>;
  page: number;
  kind?: "financial" | "personal";
}) {
  const progress = milestoneProgress(data.total, data.completed);
  const base = `/account/goals/${goalId}`;
  return (
    <section id="milestones" aria-labelledby="milestones-heading">
      <Card className="gap-4">
        <CardTitle id="milestones-heading">Deine Meilensteine</CardTitle>
        <p className="text-sm text-muted-foreground">
          {kind === "personal"
            ? "Halte die Schritte zu deinem Ziel fest. Dein Fortschritt ergibt sich aus den erledigten Meilensteinen."
            : "Halte die Schritte zu deinem Ziel fest. Abhaken verändert weder deinen Sparstand noch die Sparprognose."}
        </p>
        {progress !== null ? (
          <div className="space-y-3">
            <p role="status" data-testid="milestone-count" className="text-sm">
              {data.completed} von{" "}
              {countLabel(data.total, "Meilenstein", "Meilensteinen")} erledigt
            </p>
            <Progress
              label="Fortschritt deiner Meilensteine"
              value={progress}
            />
            <p className="text-xs text-muted-foreground">
              Alle Meilensteine zählen gleich; der Balken ist gerundet.
              {kind === "financial" &&
                " Dein Sparfortschritt steht separat oben."}
            </p>
          </div>
        ) : (
          <p className="text-sm">Du hast noch keine Meilensteine angelegt.</p>
        )}
        <div>
          <TextLink href={`${base}/milestones/new`}>
            Meilenstein anlegen
          </TextLink>
        </div>
        {data.items.length ? (
          <ul className="space-y-4">
            {data.items.map((item) => (
              <li
                key={item.id}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <h3 className="break-words font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {item.completed_at ? "Erledigt" : "Offen"}
                </p>
                <MilestoneForm
                  key={`${item.id}-${item.revision}`}
                  initial={{
                    goal_id: goalId,
                    id: item.id,
                    title: item.title,
                    revision: item.revision,
                    return_page: page,
                    operation: item.completed_at ? "reopen" : "complete",
                  }}
                />
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <TextLink
                    href={`${base}/milestones/${item.id}?page=${page}`}
                    aria-label={`${item.title} bearbeiten`}
                  >
                    Bearbeiten
                  </TextLink>
                  <TextLink
                    href={`${base}/milestones/${item.id}?action=remove&page=${page}`}
                    aria-label={`${item.title} entfernen`}
                    tone="destructive"
                  >
                    Entfernen
                  </TextLink>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          data.total > 0 && (
            <p className="text-sm">
              Auf dieser Seite gibt es keine Meilensteine.
            </p>
          )
        )}
        <Pagination
          label="Meilensteine Seiten"
          page={page}
          count={data.total}
          unit="Meilensteine"
          href={(value) => `${base}?milestone_page=${value}#milestones`}
        />
      </Card>
    </section>
  );
}
