import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stat } from "@/components/ui/stat";
import { TextLink } from "@/components/ui/text-link";
import { countLabel } from "@/domain/count-label";
import { formatEuro, monthLabel } from "@/domain/money";
import { budgetStatus } from "@/domain/plans";
import { goalProgress } from "@/domain/goals";
import { milestoneProgress } from "@/domain/milestones";
import { taskDateLabel, taskPriorities } from "@/domain/tasks";
import { calendarStamp } from "@/domain/calendar-time";
import {
  reviewDays,
  weeklyInsights,
  type WeeklySnapshot,
} from "@/domain/weekly-review";

export function ReviewDetails({
  data,
  today,
}: {
  data: WeeklySnapshot;
  /** The day of the data in the time zone of the review, not of the visit. */
  today: string;
}) {
  const days = reviewDays(data.week_start),
    insights = weeklyInsights(data);
  return (
    <div className="space-y-6">
      <section aria-labelledby="review-insights">
        <Card className="gap-4">
          <SectionHeading
            id="review-insights"
            title="Was sich aus deinen Angaben ergibt"
          />
          {insights.length ? (
            <ul className="space-y-4">
              {insights.map((hint) => (
                <li key={hint.id}>
                  <TextLink
                    href={hint.href}
                    className="font-medium wrap-anywhere"
                  >
                    {hint.title}
                  </TextLink>
                  <p className="text-sm text-muted-foreground">{hint.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Noch keine ausreichende Datengrundlage für einen Hinweis. Erfasse
              deine Angaben in Money, Goals oder Plan und aktualisiere den
              Rückblick.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Aus deinen gespeicherten Angaben berechnet. Fehlende oder später
            korrigierte Einträge können den Vergleich verändern.
          </p>
        </Card>
      </section>
      <section aria-labelledby="review-money">
        <Card className="gap-4">
          <SectionHeading id="review-money" title="Geld in dieser Woche" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat
              label={`Variable Ausgaben · ${countLabel(data.expenses.current_count, "Eintrag", "Einträge")}`}
              value={
                data.expenses.current_count
                  ? formatEuro(data.expenses.current_minor)
                  : "Keine erfasst"
              }
              testId="review-week-spent"
            />
            <Stat
              label={`Vorwoche ab ${taskDateLabel(days.previous)} · ${countLabel(data.expenses.previous_count, "Eintrag", "Einträge")}`}
              value={
                data.expenses.previous_count
                  ? formatEuro(data.expenses.previous_minor)
                  : "Keine erfasst"
              }
            />
          </div>
          <p className="text-sm">
            Spar-Einzahlungen mit Buchungsdatum in dieser Woche:{" "}
            <strong>
              {data.goals.contribution_count
                ? formatEuro(data.goals.contributions_minor)
                : "Keine erfasst"}
            </strong>
            .
          </p>
          <p className="text-xs text-muted-foreground">
            Nicht stornierte Einzahlungen; keine geplanten Sparraten. Einnahmen
            und Fixkosten sind nur Monaten zugeordnet und werden nicht künstlich
            auf Wochen aufgeteilt.
          </p>
          <SectionHeading
            as="h3"
            title="Monatskontext und Budgets"
            description="Volle Monatswerte zum Datenstand, einschließlich Angaben außerhalb der gewählten Woche."
            className="border-t pt-4"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {data.months.map((month) => (
              <section
                key={month.month}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <h4 className="font-semibold">{monthLabel(month.month)}</h4>
                <dl className="space-y-2">
                  {[
                    [
                      "Einnahmen",
                      month.totals.income_count
                        ? formatEuro(month.totals.income)
                        : "Keine erfasst",
                    ],
                    [
                      "Fixkosten",
                      month.fixed_known
                        ? formatEuro(month.totals.fixed)
                        : "Nicht angegeben",
                    ],
                    [
                      "Variable Ausgaben",
                      month.totals.expense_count
                        ? formatEuro(month.totals.variable)
                        : "Keine erfasst",
                    ],
                    ["Geplante Sparraten", formatEuro(month.totals.savings)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm"
                    >
                      <dt>{label}</dt>
                      <dd className="font-semibold tabular-nums break-words">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {month.budget ? (
                  <div className="space-y-2 border-t pt-3">
                    <p className="text-sm">
                      {month.budget.name}: {formatEuro(month.totals.variable)}{" "}
                      von {formatEuro(month.budget.amount_minor)}
                    </p>
                    <Progress
                      value={
                        budgetStatus(
                          month.budget.amount_minor,
                          month.totals.variable,
                        ).progress
                      }
                      label={`Budgetnutzung ${monthLabel(month.month)}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      {
                        budgetStatus(
                          month.budget.amount_minor,
                          month.totals.variable,
                        ).percent
                      }{" "}
                      % genutzt ·{" "}
                      {formatEuro(
                        month.budget.amount_minor - month.totals.variable,
                      )}{" "}
                      verbleibend
                    </p>
                    {month.totals.variable > month.budget.amount_minor && (
                      <Badge tone="destructive">Budget überschritten</Badge>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Kein Monatsbudget angegeben.
                  </p>
                )}
                <TextLink href={`/account/money?month=${month.month}`}>
                  Monat in Money öffnen
                </TextLink>
              </section>
            ))}
          </div>
        </Card>
      </section>
      <section aria-labelledby="review-goals">
        <Card className="gap-4">
          <SectionHeading
            id="review-goals"
            title="Deine Ziele zum Datenstand"
          />
          <p className="text-sm">
            {countLabel(data.goals.total, "Ziel", "Ziele")} ·{" "}
            {countLabel(
              data.goals.milestones_completed,
              "Meilenstein",
              "Meilensteine",
            )}{" "}
            in dieser Woche erledigt.
          </p>
          {!data.goals.total ? (
            <p className="text-sm text-muted-foreground">
              Noch keine Ziele erfasst. Ein Fortschritt wird nicht angenommen.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {data.goals.items.map((goal) => {
                const progress =
                  goal.kind === "financial"
                    ? goalProgress(goal.target_minor!, goal.balance!).progress
                    : milestoneProgress(
                        goal.milestone_total,
                        goal.milestone_completed,
                      );
                return (
                  <li
                    key={goal.id}
                    className="space-y-2 rounded-lg border bg-card p-4"
                  >
                    <TextLink
                      href={`/account/goals/${goal.id}`}
                      className="font-medium wrap-anywhere"
                    >
                      {goal.name}
                    </TextLink>
                    {!goal.reached &&
                      goal.deadline !== null &&
                      goal.deadline < today && (
                        <p>
                          <Badge tone="destructive">
                            Zieldatum überschritten
                          </Badge>
                        </p>
                      )}
                    {(goal.kind === "financial" ||
                      goal.milestone_total > 0) && (
                      <p className="text-sm">
                        {goal.kind === "financial"
                          ? `${formatEuro(goal.balance!)} von ${formatEuro(goal.target_minor!)}`
                          : `${goal.milestone_completed} von ${countLabel(goal.milestone_total, "Meilenstein", "Meilensteinen")} erledigt`}
                      </p>
                    )}
                    {progress !== null ? (
                      <Progress
                        value={progress}
                        label={`Zielfortschritt ${goal.name}`}
                      />
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Ohne Meilensteine ist kein Fortschritt ableitbar.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            Bis zu sechs Ziele, offene zuerst und dann nach Zieldatum. Der Stand
            stammt vom Erstellen oder Aktualisieren dieses Rückblicks; er
            rekonstruiert keinen früheren Zielstand.
          </p>
          <TextLink href="/account/goals" className="self-start">
            Alle aktuellen Ziele öffnen
          </TextLink>
        </Card>
      </section>
      <section aria-labelledby="review-tasks">
        <Card className="gap-4">
          <SectionHeading id="review-tasks" title="Aufgaben zum Datenstand" />
          <p className="text-sm">
            {data.tasks.open} offen · {data.tasks.undated} ohne Datum ·{" "}
            {data.tasks.due_by_end} bis zum Ende der gewählten Woche fällig.
          </p>
          <p className="text-sm">
            In dieser Woche erledigt:{" "}
            {countLabel(data.tasks.completed, "Aufgabe", "Aufgaben")}.
          </p>
          {!data.tasks.open ? (
            <p className="text-sm text-muted-foreground">
              Zum Datenstand sind keine offenen Aufgaben vorhanden.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.tasks.items.map((task) => (
                <li key={task.id}>
                  <TextLink
                    href={`/account/plan/${task.id}`}
                    className="font-medium wrap-anywhere"
                  >
                    {task.title}
                  </TextLink>
                  <p className="text-xs text-muted-foreground">
                    Priorität: {taskPriorities[task.priority]} ·{" "}
                    {task.due_on
                      ? `Fällig am ${taskDateLabel(task.due_on)}`
                      : "Ohne Datum"}
                    {task.due_on !== null && task.due_on < today && (
                      <span className="ml-2">
                        · <Badge tone="destructive">Überfällig</Badge>
                      </span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            Die drei frühesten Fälligkeiten, danach Priorität. Wieder geöffnete
            oder entfernte Aufgaben und Meilensteine zählen nicht als erledigt.
            Dies ist keine vollständige Änderungshistorie.
          </p>
          <TextLink
            href="/account/plan?view=all&status=open"
            className="self-start"
          >
            Alle aktuellen offenen Aufgaben
          </TextLink>
        </Card>
      </section>
      <section aria-labelledby="review-next">
        <Card className="gap-4">
          <SectionHeading
            id="review-next"
            title="Ausblick auf die Folgewoche"
          />
          <p className="text-sm">
            {taskDateLabel(days.next)} bis {taskDateLabel(days.nextEnd)} ·{" "}
            {data.time_zone}
          </p>
          <p className="text-sm">
            {countLabel(
              data.tasks.next_due,
              "offene Aufgabe wird fällig",
              "offene Aufgaben werden fällig",
            )}{" "}
            ·{" "}
            {countLabel(
              data.goals.next_count,
              "offenes Ziel hat sein Zieldatum",
              "offene Ziele haben ihr Zieldatum",
            )}{" "}
            · {countLabel(data.events.next_count, "Termin", "Termine")}
          </p>
          <ul className="space-y-3">
            {data.goals.next_items.map((goal) => (
              <li key={goal.id}>
                <TextLink
                  href={`/account/goals/${goal.id}`}
                  className="wrap-anywhere"
                >
                  {goal.name} · Zieltermin {taskDateLabel(goal.deadline)}
                </TextLink>
              </li>
            ))}
          </ul>
          <ul className="space-y-3">
            {data.events.items.map((event) => (
              <li key={event.id}>
                <TextLink
                  href={`/account/plan/calendar/${event.id}`}
                  className="wrap-anywhere"
                >
                  {event.title}
                </TextLink>
                <p className="text-xs text-muted-foreground">
                  {calendarStamp(event.starts_at, data.time_zone)} bis{" "}
                  {calendarStamp(event.ends_at, data.time_zone)}
                </p>
              </li>
            ))}
          </ul>
          {!data.tasks.next_due &&
            !data.goals.next_count &&
            !data.events.next_count && (
              <p className="text-sm text-muted-foreground">
                Für diese Folgewoche sind zum Datenstand keine offenen Fristen
                oder Termine erfasst.
              </p>
            )}
          <p className="text-xs text-muted-foreground">
            Bis zu drei Zieltermine und drei Kalendereinträge. Die Zahlen
            umfassen alle passenden eigenen Einträge. Bei älteren Rückblicken
            liegt auch dieser Ausblick in der Vergangenheit.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <TextLink
              href={`/account/plan?view=week&status=open&day=${days.next}`}
            >
              Aufgaben der Folgewoche öffnen
            </TextLink>
            <TextLink
              href={`/account/plan/calendar?view=week&day=${days.next}`}
            >
              Kalender der Folgewoche öffnen
            </TextLink>
          </div>
        </Card>
      </section>
    </div>
  );
}
