import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { TextLink } from "@/components/ui/text-link";
import { homeQuerySchema, homePeriod, type HomeSearch } from "@/domain/home";
import { formatEuro, monthLabel } from "@/domain/money";
import { availableMinor, missingBasis } from "@/domain/transactions";
import { taskDateLabel, taskPriorities } from "@/domain/tasks";
import { calendarStamp } from "@/domain/calendar-time";
import { requireMoneyAccount } from "@/server/money";
import { loadHome } from "@/server/home";
import { HomeGoals } from "@/features/home/personal-goals";
import { HomeAttention } from "@/features/home/attention";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { HomeAiInsight } from "@/features/home/ai-insight";
export async function PersonalHome({ query }: { query: HomeSearch }) {
  const account = await requireMoneyAccount(),
    now = new Date();
  const parsed = homeQuerySchema.safeParse({
    ...query,
    month: query.month ?? homePeriod(now, account.profile.time_zone).month,
  });
  if (!parsed.success) notFound();
  const data = await loadHome(
    account,
    parsed.data.month,
    parsed.data.goal_page,
    now,
  );
  const complete = data.money.totals.income_count > 0 && data.money.fixed_known;
  const moneyHref = `/account/money?month=${data.month}`;
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <PageHeader
        eyebrow="Dein persönliches Home"
        title={`Hallo, ${account.profile.display_name}.`}
        description={
          <>
            <span className="block text-sm">
              Heute ist der {taskDateLabel(data.day)} ·{" "}
              {account.profile.time_zone}
            </span>
            <span className="mt-1 block text-foreground">
              Dein Tag, dein Geld und deine nächsten Ziele.
            </span>
          </>
        }
        actions={
          <>
            <TextLink href="/account/review" className="font-medium">
              Wochenrückblick öffnen
            </TextLink>
            <TextLink href="/account/notifications" className="font-medium">
              Hinweise öffnen
            </TextLink>
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="home-today-title">
          <Card>
            <CardTitle id="home-today-title">Heute</CardTitle>
            <div className="space-y-3">
              <h3 className="font-medium">
                {data.tasks.total}{" "}
                {data.tasks.total === 1 ? "offene Aufgabe" : "offene Aufgaben"}{" "}
                für heute
              </h3>
              {!data.tasks.total ? (
                <p className="text-sm text-muted-foreground">
                  Für heute sind keine offenen Aufgaben fällig.
                </p>
              ) : (
                <ul className="divide-y">
                  {data.tasks.items.slice(0, 3).map((task) => (
                    <li key={task.id} className="py-2">
                      <TextLink
                        href={`/account/plan/${task.id}`}
                        className="wrap-anywhere font-medium"
                      >
                        {task.title}
                      </TextLink>
                      <p className="text-xs text-muted-foreground">
                        Priorität: {taskPriorities[task.priority]}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <TextLink
                  href={`/account/plan?view=day&status=open&day=${data.day}`}
                >
                  Alle heutigen Aufgaben
                </TextLink>
                <TextLink href="/account/plan/new">Aufgabe anlegen</TextLink>
              </div>
            </div>
            <div className="space-y-3 border-t pt-4">
              <h3 className="font-medium">
                {data.events.total}{" "}
                {data.events.total === 1 ? "Termin" : "Termine"} heute
              </h3>
              {!data.events.total ? (
                <p className="text-sm text-muted-foreground">
                  Für heute sind keine Termine eingetragen.
                </p>
              ) : (
                <ul className="divide-y">
                  {data.events.items.slice(0, 3).map((event) => (
                    <li key={event.id} className="py-2">
                      <TextLink
                        href={`/account/plan/calendar/${event.id}`}
                        className="wrap-anywhere font-medium"
                      >
                        {event.title}
                      </TextLink>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {calendarStamp(
                          event.starts_at,
                          account.profile.time_zone,
                        )}{" "}
                        bis{" "}
                        {calendarStamp(
                          event.ends_at,
                          account.profile.time_zone,
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <TextLink
                  href={`/account/plan/calendar?view=day&day=${data.day}`}
                >
                  Heutigen Kalender öffnen
                </TextLink>
                <TextLink href="/account/plan/calendar/new">
                  Termin anlegen
                </TextLink>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Bis zu drei Aufgaben nach Priorität und drei Termine nach Beginn.
              Die Gesamtzahlen umfassen alle heutigen Einträge.
            </p>
          </Card>
        </section>
        <section aria-labelledby="home-money-title">
          <Card>
            <CardContent className="space-y-4">
              <CardTitle id="home-money-title">Dein Monat</CardTitle>
              <form
                action="/account/home"
                className="flex flex-wrap items-end gap-3"
              >
                <Field
                  id="home-month"
                  label="Monat auswählen"
                  className="w-full min-w-0 sm:w-auto sm:flex-1"
                >
                  {(control) => (
                    <Input
                      {...control}
                      name="month"
                      type="month"
                      defaultValue={data.month}
                      min="2000-01"
                      max="2100-12"
                      required
                    />
                  )}
                </Field>
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Monat anzeigen
                </Button>
              </form>
              <p className="text-sm font-medium">
                {monthLabel(data.month)} · EUR
              </p>
              <dl className="space-y-3 text-sm">
                {[
                  [
                    "Erfasste Einnahmen",
                    data.money.totals.income_count
                      ? formatEuro(data.money.totals.income)
                      : "Keine erfasst",
                  ],
                  [
                    "Monatliche Fixkosten",
                    data.money.fixed_known
                      ? formatEuro(data.money.totals.fixed)
                      : "Nicht angegeben",
                  ],
                  [
                    "Variable Ausgaben",
                    data.money.totals.expense_count
                      ? formatEuro(data.money.totals.variable)
                      : "Keine erfasst",
                  ],
                  [
                    "Geplante Sparrate",
                    data.money.goal_count
                      ? formatEuro(data.money.totals.savings)
                      : "Kein Sparziel angegeben",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <dt>{label}</dt>
                    <dd className="ml-auto text-right font-medium tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <Stat
                className="border-t pt-4"
                label="Verbleibend nach erfassten Angaben"
                value={
                  complete
                    ? formatEuro(availableMinor(data.money.totals))
                    : "Noch unvollständig"
                }
                testId="home-available"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Einnahmen − Fixkosten − variable Ausgaben − geplante Sparrate.
                Kein Kontostand.{" "}
                {complete
                  ? "Fehlende Einträge können den Planwert verändern."
                  : `Es fehlen ${missingBasis(data.money)}.`}
              </p>
              <TextLink href={moneyHref} className="font-medium">
                Monatsdetails in Money
              </TextLink>
            </CardContent>
          </Card>
        </section>
      </div>
      <HomeAttention data={data} />
      <HomeGoals data={data} page={parsed.data.goal_page} />
      <HomeAiInsight client={account.supabase} query={parsed.data} now={now} />
      <p className="text-xs text-muted-foreground">
        Deine gespeicherten Angaben · Stand beim Laden dieser Seite. Öffne die
        Übersicht erneut, um Änderungen aus anderen Fenstern zu sehen.
      </p>
      <SignOutButton />
    </div>
  );
}
