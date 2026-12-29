import { countLabel } from "@/domain/count-label";
import { notFound } from "next/navigation";
import {
  taskQuerySchema,
  taskViews,
  taskPriorities,
  taskListHref,
  taskWeek,
  taskDateLabel,
  taskIsOverdue,
} from "@/domain/tasks";
import { dateInZone } from "@/domain/transactions";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import { TaskForm } from "@/features/plan/task-form";
import { requireMoneyAccount } from "@/server/money";
import { loadTasks } from "@/server/tasks";

export type TaskSearch = {
  view?: string;
  status?: string;
  day?: string;
  page?: string;
};
export async function TasksScreen({ query }: { query: TaskSearch }) {
  const account = await requireMoneyAccount();
  const today = dateInZone(new Date(), account.profile.time_zone);
  const parsed = taskQuerySchema.safeParse({
    ...query,
    day: query.day ?? today,
  });
  if (!parsed.success) notFound();
  const selected = parsed.data;
  const data = await loadTasks(account, selected);
  const week = taskWeek(selected.day);
  const suffix = taskListHref(selected).slice("/account/plan".length);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Plan · Aufgaben"
        title="Deine Aufgaben"
        description={
          <>
            Ein nächster Schritt nach dem anderen. Heute ist der{" "}
            {taskDateLabel(today)} in deiner Profilzeitzone{" "}
            {account.profile.time_zone}.
          </>
        }
        actions={
          <>
            <TextLink href="/account/plan/calendar">Kalender öffnen</TextLink>
            <TextLink href="/account/ai/plan">
              Diese Woche mit Life AI einordnen
            </TextLink>
          </>
        }
      />
      <ButtonLink href={`/account/plan/new${suffix}`} size="lg">
        Aufgabe anlegen
      </ButtonLink>
      <div className="space-y-4">
        <SegmentedNav
          label="Aufgabenstatus"
          items={(["open", "completed"] as const).map((status) => ({
            href: taskListHref({ ...selected, status, page: 0 }),
            label: status === "open" ? "Offen" : "Erledigt",
            current: selected.status === status,
          }))}
        />
        <SegmentedNav
          label="Aufgabenansicht"
          items={(Object.keys(taskViews) as (keyof typeof taskViews)[]).map(
            (view) => ({
              href: taskListHref({ ...selected, view, page: 0 }),
              label: taskViews[view],
              current: selected.view === view,
            }),
          )}
        />
        {(selected.view === "day" || selected.view === "week") && (
          <form method="get" className="space-y-3">
            <input type="hidden" name="view" value={selected.view} />
            <input type="hidden" name="status" value={selected.status} />
            <Field
              id="task-day"
              label={
                selected.view === "week"
                  ? "Tag in der gewünschten Woche"
                  : "Tag auswählen"
              }
            >
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  name="day"
                  defaultValue={selected.day}
                  required
                  min="2000-01-01"
                  max="2100-12-31"
                />
              )}
            </Field>
            <Button variant="secondary">Zeitraum anzeigen</Button>
            <p className="text-sm">
              {selected.view === "week"
                ? `${taskDateLabel(week.start)} – ${taskDateLabel(week.end)} · Montag bis Sonntag`
                : taskDateLabel(selected.day)}
            </p>
          </form>
        )}
      </div>
      <section className="space-y-4">
        <div className="space-y-1">
          <p role="status" className="text-sm font-medium">
            {selected.status === "open"
              ? countLabel(data.total, "offene Aufgabe", "offene Aufgaben")
              : countLabel(
                  data.total,
                  "erledigte Aufgabe",
                  "erledigte Aufgaben",
                )}{" "}
            in dieser Ansicht
          </p>
          <p className="text-xs text-muted-foreground">
            Nach Fälligkeit, dann Priorität sortiert. Aufgaben ohne Datum stehen
            am Ende.
          </p>
        </div>
        {data.items.length ? (
          <ul className="space-y-4">
            {data.items.map((task) => (
              <li
                key={task.id}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <h2 className="break-words font-semibold">{task.title}</h2>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>
                    Priorität: {taskPriorities[task.priority]} ·{" "}
                    {task.completed_at ? "Erledigt" : "Offen"}
                  </p>
                  <p>
                    {task.due_on
                      ? `Fällig am ${taskDateLabel(task.due_on)}`
                      : "Ohne Fälligkeitsdatum"}
                    {taskIsOverdue(task, today) && (
                      <span className="ml-2">
                        · <Badge tone="destructive">Überfällig</Badge>
                      </span>
                    )}
                  </p>
                </div>
                <TaskForm
                  initial={{
                    ...selected,
                    ...task,
                    due_on: task.due_on ?? "",
                    operation: task.completed_at ? "reopen" : "complete",
                  }}
                />
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <TextLink
                    href={`/account/plan/${task.id}${suffix}`}
                    aria-label={`${task.title} bearbeiten`}
                  >
                    Bearbeiten
                  </TextLink>
                  <TextLink
                    href={`/account/plan/${task.id}${suffix}&action=remove`}
                    aria-label={`${task.title} löschen`}
                    tone="destructive"
                  >
                    Löschen
                  </TextLink>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <p className="text-sm">
              {data.total
                ? "Auf dieser Seite gibt es keine Aufgaben. Gehe zur vorherigen Seite."
                : "In dieser Ansicht gibt es noch keine Aufgaben. Lege eine Aufgabe an oder wähle einen anderen Filter."}
            </p>
          </Card>
        )}
        <Pagination
          label="Aufgabenseiten"
          page={selected.page}
          count={data.total}
          unit="Aufgaben"
          href={(page) => taskListHref({ ...selected, page })}
        />
      </section>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <TextLink href="/account/goals">Zu deinen Zielen</TextLink>
        <TextLink href="/account/money">Zur Finanzübersicht</TextLink>
      </div>
    </div>
  );
}
