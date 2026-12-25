import {
  aiMonthRows,
  aiMonthSources,
  type AiMonthFacts,
} from "@/domain/ai-month";
import { monthLabel } from "@/domain/money";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";

export function MonthFacts({ facts }: { facts: AiMonthFacts }) {
  const sources = aiMonthSources(facts.month);
  return (
    <section aria-label="Verwendete Monatsdaten">
      <Card>
        <h2 className="text-lg font-semibold">
          Deine Daten für {monthLabel(facts.month)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {facts.time_zone} · EUR · {facts.income_count} erfasste Einnahmen und{" "}
          {facts.expense_count} variable Ausgaben
        </p>
        <dl className="space-y-2">
          {aiMonthRows(facts).map(([label, value]) => (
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
        {facts.missing.length > 0 && (
          <Callout tone="warning">
            Für einen verlässlichen Planwert fehlen{" "}
            {facts.missing
              .map((item) =>
                item === "income"
                  ? "Einnahmen für diesen Monat"
                  : "Angaben zu Fixkosten",
              )
              .join(" und ")}
            .
          </Callout>
        )}
        {facts.budget.status === "set" && facts.budget.attention && (
          <p className="text-sm font-medium">
            {facts.budget.attention === "over"
              ? "Monatsbudget überschritten."
              : "Mindestens 90 % des Monatsbudgets sind verbraucht."}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Der verfügbare Betrag ist ein Planwert aus deinen erfassten Angaben,
          kein Kontostand. Geplantes Sparen ist keine Einzahlung. Fehlende
          Buchungen können die Aussage verändern.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {Object.values(sources).map((source) => (
            <TextLink key={source.href} href={source.href}>
              {source.label} prüfen
            </TextLink>
          ))}
        </div>
      </Card>
    </section>
  );
}
