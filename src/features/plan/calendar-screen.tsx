import { notFound } from "next/navigation";
import {
  calendarQuerySchema,
  calendarHref,
  type CalendarSearch,
} from "@/domain/calendar";
import {
  calendarDays,
  calendarOverlaps,
  calendarStamp,
} from "@/domain/calendar-time";
import { countLabel } from "@/domain/count-label";
import { dateInZone } from "@/domain/transactions";
import { taskDateLabel } from "@/domain/tasks";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SectionHeading } from "@/components/ui/section-heading";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import { requireMoneyAccount } from "@/server/money";
import { loadCalendar } from "@/server/calendar";

const weekday = (day: string) =>
  new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));

export async function CalendarScreen({ query }: { query: CalendarSearch }) {
  const account = await requireMoneyAccount();
  const zone = account.profile.time_zone;
  const today = dateInZone(new Date(), zone);
  const parsed = calendarQuerySchema.safeParse({
    ...query,
    day: query.day ?? today,
  });
  if (!parsed.success) notFound();
  const selected = parsed.data,
    days = calendarDays(selected, zone);
  const data = await loadCalendar(
    account,
    days[0]!.start,
    days.at(-1)!.end,
    selected.page,
  );
  const paged = data.total > data.items.length;
  const suffix = calendarHref(selected).slice("/account/plan/calendar".length);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Plan · Kalender"
        title="Dein Kalender"
        description={`Tage und Uhrzeiten werden in deiner Profilzeitzone ${zone} angezeigt. Die Zeitzone des einzelnen Termins bleibt gespeichert.`}
      />
      <ButtonLink href={`/account/plan/calendar/new${suffix}`} size="lg">
        Termin anlegen
      </ButtonLink>
      <div className="space-y-4">
        <SegmentedNav
          label="Kalenderansicht"
          items={(["day", "week"] as const).map((view) => ({
            href: calendarHref({ ...selected, view, page: 0 }),
            label: view === "day" ? "Tag" : "Woche",
            current: selected.view === view,
          }))}
        />
        <form method="get" className="space-y-3">
          <input type="hidden" name="view" value={selected.view} />
          <Field
            id="calendar-day"
            label={
              selected.view === "week"
                ? "Tag in der gewünschten Woche"
                : "Tag auswählen"
            }
          >
            {(control) => (
              <Input
                {...control}
                name="day"
                type="date"
                min="1999-12-30"
                max="2101-01-02"
                defaultValue={selected.day}
                required
              />
            )}
          </Field>
          <Button variant="secondary">Zeitraum anzeigen</Button>
        </form>
        <p className="text-sm">
          {taskDateLabel(days[0]!.day)}
          {selected.view === "week"
            ? ` – ${taskDateLabel(days.at(-1)!.day)} · Montag bis Sonntag`
            : ""}
        </p>
      </div>
      <div className="space-y-1">
        <p role="status" className="text-sm font-medium">
          {countLabel(data.total, "Termin", "Termine")} im Zeitraum
          {paged && ` · ${data.items.length} auf dieser Seite`}
        </p>
        <p className="text-xs text-muted-foreground">
          Mehrtägige Termine erscheinen an jedem betroffenen Tag. Ein Termin,
          der um Mitternacht endet, gehört nicht zum folgenden Tag.
        </p>
      </div>
      {data.items.length ? (
        days.map((day) => {
          const events = data.items.filter((event) =>
            calendarOverlaps(event, day),
          );
          return (
            <section
              key={day.day}
              aria-label={`Termine am ${taskDateLabel(day.day)}`}
              className="space-y-4"
            >
              <SectionHeading
                as="h2"
                title={`${weekday(day.day)}, ${taskDateLabel(day.day)}${day.day === today ? " · Heute" : ""}`}
              />
              {events.length ? (
                <ul className="space-y-4">
                  {events.map((event) => (
                    <li
                      key={event.id}
                      className="space-y-2 rounded-lg border bg-card p-4"
                    >
                      <h3 className="break-words font-semibold">
                        {event.title}
                      </h3>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>Beginn: {calendarStamp(event.starts_at, zone)}</p>
                        <p>Ende: {calendarStamp(event.ends_at, zone)}</p>
                        <p className="text-xs">
                          Terminzeitzone: {event.time_zone}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                        <TextLink
                          href={`/account/plan/calendar/${event.id}${suffix}`}
                          aria-label={`${event.title} bearbeiten`}
                        >
                          Bearbeiten
                        </TextLink>
                        <TextLink
                          href={`/account/plan/calendar/${event.id}${suffix}&action=remove`}
                          aria-label={`${event.title} löschen`}
                          tone="destructive"
                        >
                          Löschen
                        </TextLink>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {paged
                    ? "Keine Termine auf dieser Seite für diesen Tag."
                    : "Keine Termine."}
                </p>
              )}
            </section>
          );
        })
      ) : (
        <Card>
          <p className="text-sm">
            {data.total
              ? "Auf dieser Seite gibt es keine Termine. Gehe zur vorherigen Seite."
              : "Keine Termine in diesem Zeitraum. Lege einen Termin an oder wähle einen anderen Zeitraum."}
          </p>
        </Card>
      )}
      <Pagination
        label="Kalenderseiten"
        page={selected.page}
        count={data.total}
        unit="Termine"
        href={(page) => calendarHref({ ...selected, page })}
      />
      <TextLink href="/account/plan">Zu deinen Aufgaben</TextLink>
    </div>
  );
}
