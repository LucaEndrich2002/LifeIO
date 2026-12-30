import {
  aiMonthRows,
  aiMonthSources,
  type AiMonthFacts,
} from "@/domain/ai-month";
import { countLabel } from "@/domain/count-label";
import { monthLabel } from "@/domain/money";
import { Badge } from "@/components/ui/badge";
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
          {facts.time_zone} · EUR ·{" "}
          {countLabel(
            facts.income_count,
            "erfasste Einnahme",
            "erfasste Einnahmen",
          )}{" "}
          und{" "}
          {countLabel(
            facts.expense_count,
            "variable Ausgabe",
            "variable Ausgaben",
          )}
        </p>
        <dl className="space-y-2">
          {aiMonthRows(facts).map(([label, value]) => (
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
          <p>
            {facts.budget.attention === "over" ? (
              <Badge tone="destructive">Monatsbudget überschritten</Badge>
            ) : (
              <Badge tone="warning">
                Mindestens 90 % des Monatsbudgets verbraucht
              </Badge>
            )}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Der verbleibende Betrag ist ein Planwert aus deinen erfassten Angaben,
          kein Kontostand. Die geplante Sparrate ist keine Einzahlung. Fehlende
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
