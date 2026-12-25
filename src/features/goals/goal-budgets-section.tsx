import { Card, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { TextLink } from "@/components/ui/text-link";
import { formatEuro, monthLabel } from "@/domain/money";
import { loadGoalBudgetLinks } from "@/server/goal-budget-links";
import type { requireMoneyAccount } from "@/server/money";
export async function GoalBudgetsSection({
  account,
  goalId,
  page,
}: {
  account: Awaited<ReturnType<typeof requireMoneyAccount>>;
  goalId: string;
  page: number;
}) {
  const data = await loadGoalBudgetLinks(account, goalId, page);
  const base = `/account/goals/${goalId}`;
  return (
    <section id="budgets" aria-labelledby="goal-budgets-heading">
      <Card className="gap-4">
        <CardTitle id="goal-budgets-heading">
          Verknüpfte Monatsbudgets
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Diese Zuordnung dient deiner Planung. Das Monatsbudget umfasst
          weiterhin alle variablen Ausgaben; es reserviert kein Geld für dieses
          Ziel.
        </p>
        <div>
          <TextLink href={`${base}/budgets/new`}>
            Monatsbudget verknüpfen
          </TextLink>
        </div>
        {data.items.length ? (
          <ul className="space-y-4">
            {data.items.map(({ id, budget }) => (
              <li key={id} className="space-y-2 rounded-lg border bg-card p-4">
                <h3 className="break-words font-semibold">{budget.name}</h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {monthLabel(budget.month)} · Monatslimit{" "}
                  {formatEuro(budget.amount_minor)}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <TextLink
                    href={`/account/money?month=${budget.month.slice(0, 7)}#budget`}
                    aria-label={`${budget.name} für ${monthLabel(budget.month)} öffnen`}
                    reload
                  >
                    Monatsbudget öffnen
                  </TextLink>
                  <TextLink
                    href={`${base}/budgets/${id}?page=${page}`}
                    aria-label={`Verknüpfung mit ${budget.name} für ${monthLabel(budget.month)} entfernen`}
                    tone="destructive"
                  >
                    Verknüpfung entfernen
                  </TextLink>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">
            {data.count
              ? "Auf dieser Seite gibt es keine Verknüpfungen."
              : "Du hast noch kein Monatsbudget mit diesem Ziel verknüpft."}
          </p>
        )}
        <Pagination
          label="Verknüpfte Budgets Seiten"
          page={page}
          count={data.count}
          unit="Verknüpfungen"
          href={(value) => `${base}?budget_page=${value}#budgets`}
          reload
        />
      </Card>
    </section>
  );
}
