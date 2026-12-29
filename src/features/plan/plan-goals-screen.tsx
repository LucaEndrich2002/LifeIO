import { notFound } from "next/navigation";
import { z } from "zod";
import { linkPageSchema } from "@/domain/goal-budget-links";
import { planTargetHref, type PlanKind } from "@/domain/goal-plan-links";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { TextLink } from "@/components/ui/text-link";
import { requireMoneyAccount } from "@/server/money";
import { loadPlanTarget, loadPlanGoals } from "@/server/goal-plan-links";
import { PlanTargetSummary } from "@/features/plan/plan-target-summary";
export async function PlanGoalsScreen({
  kind,
  id,
  page: pageInput,
}: {
  kind: PlanKind;
  id: string;
  page?: string;
}) {
  const account = await requireMoneyAccount(),
    page = linkPageSchema.safeParse(pageInput ?? "0");
  if (!z.uuid().safeParse(id).success || !page.success) notFound();
  const target = await loadPlanTarget(account, kind, id),
    data = await loadPlanGoals(account, kind, id, page.data);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow={kind === "task" ? "Plan · Aufgabe" : "Plan · Termin"}
        title="Verknüpfte Ziele"
      />
      <Card>
        <PlanTargetSummary target={target} zone={account.profile.time_zone} />
      </Card>
      <section className="space-y-4">
        <p role="status" className="text-sm font-medium">
          {data.count} {data.count === 1 ? "Ziel" : "Ziele"} verknüpft
        </p>
        <p className="text-sm text-muted-foreground">
          Weitere Verknüpfungen legst du beim jeweiligen Ziel an.
        </p>
        {data.items.length ? (
          <ul className="space-y-4">
            {data.items.map(({ id: linkId, goal }) => (
              <li
                key={linkId}
                className="space-y-2 rounded-lg border bg-card p-4"
              >
                <h2 className="break-words font-semibold">{goal.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {goal.kind === "financial" ? "Sparziel" : "Persönliches Ziel"}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <TextLink
                    href={`/account/goals/${goal.id}`}
                    aria-label={`${goal.name} öffnen`}
                  >
                    Öffnen
                  </TextLink>
                  <TextLink
                    href={`/account/goals/${goal.id}/plan/${kind}/${linkId}?from=target&page=${page.data}`}
                    aria-label={`Verknüpfung entfernen: ${goal.name}`}
                    tone="destructive"
                  >
                    Verknüpfung entfernen
                  </TextLink>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <p className="text-sm">
              {data.count
                ? "Auf dieser Seite gibt es keine Verknüpfungen. Gehe zur vorherigen Seite."
                : "Noch keine Ziele verknüpft."}
            </p>
          </Card>
        )}
        <Pagination
          label="Zielseiten"
          page={page.data}
          count={data.count}
          unit="Verknüpfungen"
          reload
          href={(value) => `${planTargetHref(kind, id)}/goals?page=${value}`}
        />
      </section>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <TextLink href={planTargetHref(kind, id)}>Zurück zum Eintrag</TextLink>
        <TextLink href="/account/goals">Ziele öffnen</TextLink>
      </div>
    </div>
  );
}
