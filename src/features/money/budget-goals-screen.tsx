import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { TextLink } from "@/components/ui/text-link";
import { z } from "zod";
import { linkPageSchema } from "@/domain/goal-budget-links";
import { formatEuro, monthLabel } from "@/domain/money";
import {
  loadLinkBudget,
  loadBudgetGoalLinks,
} from "@/server/goal-budget-links";
import { requireMoneyAccount } from "@/server/money";
export async function BudgetGoalsScreen({
  id,
  page,
}: {
  id: string;
  page?: string;
}) {
  const account = await requireMoneyAccount();
  const selected = linkPageSchema.safeParse(page ?? "0");
  if (!z.uuid().safeParse(id).success || !selected.success) notFound();
  const budget = await loadLinkBudget(account, id);
  const data = await loadBudgetGoalLinks(account, id, selected.data);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Money · Monatsbudget"
        title="Mit diesem Budget verknüpfte Ziele"
      />
      <div className="space-y-2">
        <p className="break-words font-medium">{budget.name}</p>
        <p className="text-sm">
          {monthLabel(budget.month)} · Monatslimit{" "}
          {formatEuro(budget.amount_minor)}
        </p>
        <p className="text-sm text-muted-foreground">
          Die Zuordnung reserviert kein Geld. Das Monatsbudget umfasst weiterhin
          alle variablen Ausgaben.
        </p>
      </div>
      {data.items.length ? (
        <ul className="space-y-3">
          {data.items.map(({ id: linkId, goal }) => (
            <li
              key={linkId}
              className="space-y-1 rounded-lg border bg-card p-4"
            >
              <h2 className="break-words font-medium">{goal.name}</h2>
              <p className="text-sm text-muted-foreground">
                {goal.kind === "personal" ? "Persönliches Ziel" : "Sparziel"}
              </p>
              <TextLink
                href={`/account/goals/${goal.id}#budgets`}
                aria-label={`${goal.name} öffnen`}
                reload
              >
                Öffnen
              </TextLink>
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <p className="text-sm">
            {data.count
              ? "Auf dieser Seite gibt es keine verknüpften Ziele."
              : "Mit diesem Monatsbudget sind noch keine Ziele verknüpft. Öffne ein Ziel, um ein Budget zuzuordnen."}
          </p>
        </Card>
      )}
      <Pagination
        label="Verknüpfte Ziele Seiten"
        page={selected.data}
        count={data.count}
        unit="Verknüpfungen"
        reload
        href={(value) => `/account/money/budget/${id}/goals?page=${value}`}
      />
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <TextLink
          href={`/account/money?month=${budget.month.slice(0, 7)}#budget`}
          reload
        >
          Zurück zum Monatsbudget
        </TextLink>
        <TextLink href="/account/goals">Ziele verwalten</TextLink>
      </div>
    </div>
  );
}
