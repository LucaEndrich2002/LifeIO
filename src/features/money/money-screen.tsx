import { z } from "zod";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stat } from "@/components/ui/stat";
import { TextLink } from "@/components/ui/text-link";
import {
  formatEuro,
  monthInZone,
  monthLabel,
  monthSchema,
} from "@/domain/money";
import {
  availableMinor,
  categories,
  missingBasis,
  noFixedCostsNote,
} from "@/domain/transactions";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { BudgetCard } from "@/features/money/budget-card";
import { loadMoneyMonth, requireMoneyAccount } from "@/server/money";

export type MoneyQuery = {
  month?: string;
  income_page?: string;
  expense_page?: string;
};
const pageSchema = z
  .string()
  .regex(/^\d{1,7}$/)
  .transform(Number)
  .refine((value) => value <= 1000000);
export async function MoneyScreen({ query }: { query: MoneyQuery }) {
  const { supabase, user, profile, onboarding } = await requireMoneyAccount();
  const month = monthSchema.safeParse(
    query.month ?? monthInZone(new Date(), profile.time_zone),
  );
  const incomePage = pageSchema.safeParse(query.income_page ?? "0");
  const expensePage = pageSchema.safeParse(query.expense_page ?? "0");
  if (!month.success || !incomePage.success || !expensePage.success)
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <PageHeader eyebrow="Money · EUR" title="Deine Monatsübersicht" />
        <FormAlert message="Der angeforderte Monat oder die Seite ist ungültig." />
        <TextLink href="/account/money">Aktuellen Monat öffnen</TextLink>
      </div>
    );
  const data = await loadMoneyMonth(
    supabase,
    month.data,
    incomePage.data,
    expensePage.data,
  );
  const value = availableMinor(data.totals);
  const completeBasis = data.totals.income_count > 0 && data.fixed_known;
  // "Ich habe keine Fixkosten" holds from the start month of the setup.
  let note = noFixedCostsNote(
    data,
    Boolean(onboarding.no_fixed_costs_at),
    month.data >= onboarding.month.slice(0, 7),
  );
  // An entry that reaches the start month leaves the statement no month to
  // count in, and "Fixkosten verwalten" no longer shows it: say nothing then.
  if (note === "later") {
    const covering = await supabase
      .from("expenses")
      .select("id")
      .eq("user_id", user.id)
      .eq("recurrence", "monthly")
      .lte("start_month", onboarding.month)
      .limit(1)
      .maybeSingle();
    if (covering.error) throw new Error("Fixed costs unavailable.");
    if (covering.data) note = null;
  }
  const entries = [
    {
      kind: "income" as const,
      title: "Einnahmen",
      rows: data.incomes,
      count: data.totals.income_count,
      page: incomePage.data,
      otherPage: expensePage.data,
    },
    {
      kind: "expense" as const,
      title: "Variable Ausgaben",
      rows: data.expenses,
      count: data.totals.expense_count,
      page: expensePage.data,
      otherPage: incomePage.data,
    },
  ];
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow={`Money · ${profile.display_name}`}
        title="Dein Geld im Überblick."
        description="Deine erfassten Einnahmen, Ausgaben und monatlichen Pläne."
      />
      <form action="/account/money" className="flex flex-wrap items-end gap-3">
        <Field
          id="selected-month"
          label="Monat auswählen"
          className="w-full min-w-0 sm:w-auto sm:flex-1"
        >
          {(control) => (
            <Input
              {...control}
              type="month"
              name="month"
              defaultValue={month.data}
              min="2000-01"
              max="2100-12"
              required
            />
          )}
        </Field>
        <Button variant="secondary" size="lg" className="w-full sm:w-auto">
          Monat anzeigen
        </Button>
      </form>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionHeading title={`${monthLabel(month.data)} · EUR`} />
          <dl className="space-y-4 text-sm">
            {[
              [
                "Erfasste Einnahmen",
                data.totals.income_count
                  ? formatEuro(data.totals.income)
                  : "Keine erfasst",
              ],
              [
                "Monatliche Fixkosten",
                data.fixed_known
                  ? formatEuro(data.totals.fixed)
                  : "Nicht angegeben",
              ],
              [
                "Erfasste variable Ausgaben",
                data.totals.expense_count
                  ? formatEuro(data.totals.variable)
                  : "Keine erfasst",
              ],
              [
                "Geplante Sparrate",
                data.goal_count
                  ? formatEuro(data.totals.savings)
                  : "Kein Sparziel angegeben",
              ],
            ].map(([label, amount]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="ml-auto text-right font-medium tabular-nums">
                  {amount}
                </dd>
              </div>
            ))}
          </dl>
          <div className="border-t pt-5">
            <Stat
              label="Verbleibend nach erfassten Angaben"
              value={completeBasis ? formatEuro(value) : "Noch unvollständig"}
              testId="month-available"
            />
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Einnahmen − Fixkosten − variable Ausgaben − geplante Sparrate. Nur
              gespeicherte Angaben fließen ein; fehlende Einträge können den
              Planwert verändern. Kein Kontostand.{" "}
              {completeBasis
                ? ""
                : `Für einen vollständigen Planwert fehlen ${missingBasis(data)}.`}
              {note === "later" &&
                ` Deine Angabe „keine Fixkosten“ gilt erst ab ${monthLabel(onboarding.month)}.`}
            </p>
            {/* Where the gap is reported. Not named "Fixkosten verwalten": that link is below. */}
            {note === "offer" && (
              <TextLink href={`/account/money/fixed?month=${month.data}`}>
                Du hast keine Fixkosten? Dann gib das an.
              </TextLink>
            )}
          </div>
        </Card>
        <BudgetCard data={data} month={month.data} />
      </div>
      {entries.map((section) => (
        <section
          key={section.kind}
          id={`${section.kind}-entries`}
          className="space-y-4"
        >
          <SectionHeading
            title={section.title}
            action={
              <ButtonLink
                href={`/account/money/${section.kind}/new?month=${month.data}`}
              >
                {section.kind === "income"
                  ? "Einnahme hinzufügen"
                  : "Ausgabe hinzufügen"}
              </ButtonLink>
            }
          />
          {section.rows.length === 0 ? (
            <Card>
              <p className="text-sm text-muted-foreground">
                {section.count
                  ? "Auf dieser Seite gibt es keine Einträge."
                  : section.kind === "income"
                    ? "Für diesen Monat sind noch keine Einnahmen erfasst."
                    : "Für diesen Monat sind noch keine variablen Ausgaben erfasst."}
              </p>
            </Card>
          ) : (
            <ul className="space-y-3">
              {section.rows.map((row) => (
                <li key={row.id} className="rounded-lg border bg-card p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="min-w-0 break-words font-medium">
                      {row.name}
                    </h3>
                    <p className="font-semibold tabular-nums">
                      {formatEuro(row.amount_minor)}
                    </p>
                  </div>
                  {"spent_on" in row && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {new Intl.DateTimeFormat("de-DE", {
                        timeZone: "UTC",
                      }).format(new Date(`${row.spent_on}T12:00:00Z`))}{" "}
                      · {categories[row.category]}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <TextLink
                      href={`/account/money/${section.kind}/${row.id}?month=${month.data}`}
                      aria-label={`${row.name} bearbeiten`}
                    >
                      Bearbeiten
                    </TextLink>
                    <TextLink
                      href={`/account/money/${section.kind}/${row.id}?month=${month.data}&delete=1`}
                      aria-label={`${row.name} löschen`}
                      tone="destructive"
                    >
                      Löschen
                    </TextLink>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            label={
              section.kind === "income" ? "Einnahmen Seiten" : "Ausgaben Seiten"
            }
            page={section.page}
            count={section.count}
            unit="Einträge insgesamt"
            href={(next) =>
              `/account/money?month=${month.data}&${section.kind}_page=${next}&${section.kind === "income" ? "expense" : "income"}_page=${section.otherPage}#${section.kind}-entries`
            }
          />
        </section>
      ))}
      <Card>
        <SectionHeading
          title="Eingeplante Fixkosten"
          action={
            <TextLink href={`/account/money/fixed?month=${month.data}`}>
              Fixkosten verwalten
            </TextLink>
          }
        />
        {data.fixed.length ? (
          <ul className="space-y-3 text-sm">
            {data.fixed.map((item) => (
              <li key={item.id} className="space-y-1 border-t pt-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="min-w-0 break-words font-medium">
                    {item.name}
                  </span>
                  <span className="tabular-nums">
                    {formatEuro(item.amount_minor)}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  Ab {monthLabel(item.start_month)}
                  {item.end_month
                    ? ` bis einschließlich ${monthLabel(item.end_month)}`
                    : " · ohne Endmonat"}
                </p>
                <TextLink
                  href={`/account/money/fixed/${item.id}?month=${month.data}`}
                  aria-label={`${item.name} ${item.superseded_by ? "Verlauf öffnen" : "ändern"}`}
                >
                  {item.superseded_by ? "Verlauf öffnen" : "Ändern"}
                </TextLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Für diesen Monat sind keine Fixkostenpositionen hinterlegt.
            {note === "stated" &&
              " Hier gilt deine Angabe „keine Fixkosten“; deshalb rechnet dein Planwert mit 0 €."}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          In jedem gültigen Monat einmal berücksichtigt, einschließlich des
          letzten Monats. Frühere Beträge bleiben bei einer Änderung erhalten.
        </p>
      </Card>
      <Card>
        <SectionHeading title="Deine Sparziele" />
        {data.savings_plans.length ? (
          <ul className="space-y-1 text-sm">
            {data.savings_plans.map((goal) => (
              <li
                key={goal.id}
                className="flex flex-wrap justify-between gap-x-4"
              >
                <TextLink
                  href={`/account/goals/${goal.id}`}
                  className="min-w-0 wrap-anywhere"
                >
                  {goal.name}
                </TextLink>
                <span className="py-3 tabular-nums">
                  {formatEuro(goal.amount_minor)} geplant
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {data.goal_count
              ? "Für diesen Monat ist noch keine Sparrate geplant."
              : "Du hast noch kein Sparziel angegeben."}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Die im gewählten Monat gültigen Sparraten zählen einmal zum
          Monatsplan. Den tatsächlichen Sparstand und Einzahlungen findest du
          beim jeweiligen Ziel.
        </p>
        <div>
          <TextLink href="/account/goals">Sparziele verwalten</TextLink>
        </div>
      </Card>
      <div className="flex flex-wrap items-start gap-x-5 gap-y-1 text-sm">
        <TextLink href="/account">Profil bearbeiten</TextLink>
        <SignOutButton />
        <TextLink href="/account/plan">Zu deinen Aufgaben</TextLink>
      </div>
    </div>
  );
}
