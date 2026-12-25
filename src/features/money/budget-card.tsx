import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextLink } from "@/components/ui/text-link";
import { formatEuro } from "@/domain/money";
import { budgetStatus } from "@/domain/plans";
import type { MoneySnapshot } from "@/domain/transactions";

export function BudgetCard({
  data,
  month,
}: {
  data: MoneySnapshot;
  month: string;
}) {
  const budget = data.budget;
  const status = budget
    ? budgetStatus(budget.amount_minor, data.totals.variable)
    : null;
  return (
    <Card id="budget">
      <SectionHeading title="Dein Monatsbudget" />
      {budget && status ? (
        <div className="space-y-4">
          <p className="break-words font-medium">{budget.name}</p>
          <p className="text-sm">
            {formatEuro(data.totals.variable)} von{" "}
            {formatEuro(budget.amount_minor)} ausgegeben
          </p>
          <Progress label="Monatsbudget ausgeschöpft" value={status.progress} />
          <p
            className="text-sm text-muted-foreground"
            data-testid="budget-usage"
          >
            {BigInt(status.percent).toLocaleString("de-DE")} % genutzt
          </p>
          <p className="text-stat break-words" data-testid="budget-remaining">
            {formatEuro(status.remaining)} verbleibend
          </p>
          {status.remaining < 0 && (
            <Badge tone="destructive">Budget überschritten</Badge>
          )}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <TextLink href={`/account/money/budget/${budget.id}/goals`}>
              Verknüpfte Ziele ansehen
            </TextLink>
            <TextLink
              href={`/account/money/budget/${budget.id}?month=${month}`}
            >
              Budget bearbeiten
            </TextLink>
            <TextLink
              href={`/account/money/budget/${budget.id}?month=${month}&delete=1`}
              tone="destructive"
            >
              Budget entfernen
            </TextLink>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Für diesen Monat ist noch kein Budget festgelegt.
          </p>
          <ButtonLink href={`/account/money/budget/new?month=${month}`}>
            Monatsbudget anlegen
          </ButtonLink>
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Alle erfassten variablen Ausgaben dieses Monats zählen dazu, unabhängig
        von der Kategorie. Fixkosten und Sparraten zählen separat. Das
        Budgetlimit ist kein zusätzlicher Abzug. Fehlende Ausgaben können den
        Restbetrag verändern; Prozentwerte sind gerundet.
      </p>
    </Card>
  );
}
