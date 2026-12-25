import { Callout } from "@/components/ui/callout";
import { TextLink } from "@/components/ui/text-link";
import { budgetAttention, homeGoalStatus } from "@/domain/home";
import { formatEuro, monthLabel } from "@/domain/money";
import { taskDateLabel } from "@/domain/tasks";
import type { loadHome } from "@/server/home";
export function HomeAttention({
  data,
}: {
  data: Awaited<ReturnType<typeof loadHome>>;
}) {
  const budget = budgetAttention(data.money);
  const late = data.goals.items.filter(
    (goal) =>
      homeGoalStatus(goal, data.day).forecast?.deadlineStatus === "late",
  );
  const hasHints =
    budget || data.overdue.total || data.goals.overdue || late.length;
  return (
    <section aria-labelledby="home-attention-title">
      <Callout tone={hasHints ? "warning" : "neutral"} className="sm:p-6">
        <div className="space-y-4">
          <h2
            id="home-attention-title"
            className="text-lg font-semibold tracking-tight"
          >
            Ein Blick lohnt sich
          </h2>
          {!hasHints && (
            <p className="text-muted-foreground">
              Aktuell keine Hinweise zu deinem Monatsbudget, überfälligen
              Aufgaben oder den angezeigten Zielen. Hinweise beruhen nur auf
              deinen gespeicherten Angaben.
            </p>
          )}
          <ul className="space-y-4">
            {budget && (
              <li>
                <TextLink
                  href={`/account/money?month=${data.month}#budget`}
                  className="font-medium"
                >
                  {budget === "over"
                    ? "Monatsbudget überschritten"
                    : "Mindestens 90 % deines Monatsbudgets genutzt"}
                </TextLink>
                <p>
                  {monthLabel(data.month)}:{" "}
                  {formatEuro(data.money.totals.variable)} variable Ausgaben bei{" "}
                  {formatEuro(data.money.budget!.amount_minor)} Budget.
                </p>
              </li>
            )}
            {data.overdue.total > 0 && (
              <li>
                <p className="font-medium">
                  {data.overdue.total}{" "}
                  {data.overdue.total === 1
                    ? "überfällige Aufgabe"
                    : "überfällige Aufgaben"}
                </p>
                <ul className="mt-2 space-y-1">
                  {data.overdue.items.map((task) => (
                    <li key={task.id}>
                      <TextLink
                        href={`/account/plan/${task.id}`}
                        className="break-words"
                      >
                        {task.title} · fällig {taskDateLabel(task.due_on!)}
                      </TextLink>
                    </li>
                  ))}
                </ul>
                {data.overdue.total > 3 && (
                  <TextLink href="/account/plan?view=all&status=open">
                    Alle offenen Aufgaben ansehen
                  </TextLink>
                )}
              </li>
            )}
            {data.goals.overdue > 0 && (
              <li>
                <TextLink
                  href={`/account/home?month=${data.month}#home-goals`}
                  className="font-medium"
                >
                  {data.goals.overdue}{" "}
                  {data.goals.overdue === 1
                    ? "offenes Ziel hat sein Zieldatum überschritten"
                    : "offene Ziele haben ihr Zieldatum überschritten"}
                </TextLink>
                <p>
                  Die frühesten offenen Zieldaten stehen auf der ersten
                  Zielseite.
                </p>
              </li>
            )}
            {late.map((goal) => (
              <li key={goal.id}>
                <TextLink
                  href={`/account/goals/${goal.id}`}
                  className="break-words font-medium"
                >
                  {goal.name}: Prognose nach dem Zieldatum
                </TextLink>
                <p>
                  Der tatsächliche Sparstand und die geplanten Raten reichen
                  voraussichtlich nicht bis {taskDateLabel(goal.deadline!)}.
                </p>
              </li>
            ))}
          </ul>
          <p className={hasHints ? "text-xs" : "text-xs text-muted-foreground"}>
            Budget: gewählter Monat. Fristen: heute. Sparprognose-Hinweise:
            Ziele auf dieser Seite.
          </p>
        </div>
      </Callout>
    </section>
  );
}
