import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextLink } from "@/components/ui/text-link";
import { countLabel } from "@/domain/count-label";
import { formatEuro } from "@/domain/money";
import { taskDateLabel } from "@/domain/tasks";
import { homeGoalStatus } from "@/domain/home";
import type { loadHome } from "@/server/home";
export function HomeGoals({
  data,
  page,
}: {
  data: Awaited<ReturnType<typeof loadHome>>;
  page: number;
}) {
  const href = (value: number) =>
    `/account/home?month=${data.month}&goal_page=${value}#home-goals`;
  return (
    <section
      id="home-goals"
      aria-labelledby="home-goals-title"
      className="space-y-4"
    >
      <SectionHeading
        id="home-goals-title"
        title="Deine Ziele"
        className="flex-wrap items-center"
        action={<TextLink href="/account/goals">Ziele verwalten</TextLink>}
      />
      {data.goals.total > 0 && (
        <p className="text-sm text-muted-foreground">
          {countLabel(data.goals.total, "Ziel", "Ziele")} · Offene Ziele zuerst,
          nach Zieldatum. Fortschritt und Prognosen zeigen den aktuellen Stand.
        </p>
      )}
      {!data.goals.items.length ? (
        <Card className="gap-2 text-sm">
          <p>
            {data.goals.total
              ? "Auf dieser Seite gibt es keine Ziele. Gehe zur vorherigen Seite."
              : "Was möchtest du erreichen? Lege dein erstes Ziel an."}
          </p>
          {!data.goals.total && (
            <TextLink href="/account/goals/new?kind=personal" tone="primary">
              Erstes Ziel anlegen
            </TextLink>
          )}
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.goals.items.map((goal) => {
            const status = homeGoalStatus(goal, data.day);
            return (
              <li
                key={goal.id}
                className="min-w-0 space-y-3 rounded-lg border bg-card p-4"
              >
                <p className="text-xs text-muted-foreground">
                  {goal.kind === "financial" ? "Sparziel" : "Persönliches Ziel"}
                </p>
                <h3 className="font-semibold">
                  <TextLink
                    href={`/account/goals/${goal.id}`}
                    size="base"
                    className="wrap-anywhere"
                  >
                    {goal.name}
                  </TextLink>
                </h3>
                {status.progress !== null ? (
                  <>
                    <p className="font-display text-2xl font-medium tabular-nums">
                      {status.percent} %
                    </p>
                    <Progress
                      label={`Fortschritt: ${goal.name}`}
                      value={status.progress}
                    />
                  </>
                ) : (
                  <p className="text-sm">
                    Noch keine Meilensteine – Fortschritt offen.
                  </p>
                )}
                {goal.kind === "financial" ? (
                  <p className="text-sm tabular-nums">
                    {formatEuro(goal.balance)} von{" "}
                    {formatEuro(goal.target_minor)}
                  </p>
                ) : (
                  goal.milestone_total > 0 && (
                    <p className="text-sm tabular-nums">
                      {goal.milestone_completed} von{" "}
                      {countLabel(
                        goal.milestone_total,
                        "Meilenstein",
                        "Meilensteinen",
                      )}{" "}
                      erledigt
                    </p>
                  )
                )}
                <p className="text-sm">
                  {status.reached ? (
                    <Badge tone="success">Ziel erreicht</Badge>
                  ) : goal.deadline ? (
                    `Zieldatum: ${taskDateLabel(goal.deadline)}`
                  ) : (
                    "Ohne Zieldatum"
                  )}
                </p>
                {!status.reached &&
                  goal.deadline &&
                  goal.deadline < data.day && (
                    <p>
                      <Badge tone="destructive">Zieldatum überschritten</Badge>
                    </p>
                  )}
                {status.forecast?.status === "projected" && (
                  <p className="text-sm">
                    Voraussichtlich {taskDateLabel(status.forecast.date)}
                    {status.forecast.deadlineStatus === "late"
                      ? " · nach deinem Zieldatum"
                      : ""}
                  </p>
                )}
                {status.forecast &&
                  ["unplanned", "beyond_range"].includes(
                    status.forecast.status,
                  ) && (
                    <p className="text-sm">
                      Mit dem aktuellen Sparplan ist kein Erreichungsdatum
                      berechenbar.
                    </p>
                  )}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        label="Dashboard-Zielseiten"
        page={page}
        count={data.goals.total}
        pageSize={6}
        unit="Ziele"
        href={href}
        reload
        previousLabel="Vorherige Zielseite"
        nextLabel="Nächste Zielseite"
      />
      {data.goals.items.some((goal) => goal.kind === "financial") && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Prognosen verwenden den tatsächlichen Sparstand und die geplanten
          Raten. Der nächste mögliche Beitrag ist am Ende des nächsten Monats;
          geplante Beiträge sind noch keine Einzahlungen. Details und Annahmen
          findest du im Ziel.
        </p>
      )}
    </section>
  );
}
