import { notFound } from "next/navigation";
import { z } from "zod";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import {
  goalPlanHref,
  planTargetHref,
  planKindLabel,
  planLinksQuerySchema,
  type PlanLinksSearch,
} from "@/domain/goal-plan-links";
import { requireMoneyAccount } from "@/server/money";
import { loadLinkGoal } from "@/server/goal-budget-links";
import {
  loadGoalPlanLinks,
  loadPlanCandidates,
} from "@/server/goal-plan-links";
import { PlanTargetSummary } from "@/features/plan/plan-target-summary";
export async function GoalPlanLinksScreen({
  goalId,
  query,
}: {
  goalId: string;
  query: PlanLinksSearch;
}) {
  const account = await requireMoneyAccount(),
    parsed = planLinksQuerySchema.safeParse(query);
  if (!z.uuid().safeParse(goalId).success || !parsed.success) notFound();
  const goal = await loadLinkGoal(account, goalId),
    { kind, mode, page } = parsed.data;
  const choosing = mode === "choose";
  const data = choosing
    ? await loadPlanCandidates(account, kind, page)
    : await loadGoalPlanLinks(account, goalId, kind, page);
  const plural = kind === "task" ? "Aufgaben" : "Termine";
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Goals · Aufgaben und Termine"
        title={
          choosing ? `${planKindLabel[kind]} auswählen` : `Verknüpfte ${plural}`
        }
        description={<span className="break-words">Ziel: {goal.name}</span>}
      />
      <p className="text-sm text-muted-foreground">
        Die Verknüpfung hilft deiner Planung. Sie verändert weder den
        Ziel-Fortschritt noch Geldbeträge.
      </p>
      <SegmentedNav
        label="Ziel-Plan-Ansicht"
        items={(["task", "event"] as const).map((value) => ({
          href: goalPlanHref(goalId, value, 0, mode),
          label: value === "task" ? "Aufgaben" : "Termine",
          current: kind === value,
        }))}
      />
      {!choosing && (
        <ButtonLink href={goalPlanHref(goalId, kind, 0, "choose")}>
          {planKindLabel[kind]} verknüpfen
        </ButtonLink>
      )}
      <p role="status" className="text-sm">
        {data.count} {data.count === 1 ? planKindLabel[kind] : plural}{" "}
        {choosing ? "zur Auswahl" : "verknüpft"}
      </p>
      {data.items.length ? (
        <ul className="space-y-4">
          {data.items.map(({ link_id, target }) => (
            <li
              key={target.item.id}
              className="space-y-3 rounded-lg border bg-card p-4"
            >
              <PlanTargetSummary
                target={target}
                zone={account.profile.time_zone}
              />
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {choosing ? (
                  <TextLink
                    href={`/account/goals/${goalId}/plan/${kind}/new?target=${target.item.id}&page=${page}`}
                    aria-label={`${target.item.title} auswählen`}
                  >
                    Auswählen
                  </TextLink>
                ) : (
                  <>
                    <TextLink
                      href={planTargetHref(kind, target.item.id)}
                      aria-label={`${target.item.title} öffnen`}
                    >
                      Öffnen
                    </TextLink>
                    <TextLink
                      href={`/account/goals/${goalId}/plan/${kind}/${link_id}?page=${page}`}
                      aria-label={`Verknüpfung entfernen: ${target.item.title}`}
                      tone="destructive"
                    >
                      Verknüpfung entfernen
                    </TextLink>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Card className="gap-3 text-sm">
          <p>
            {data.count
              ? "Auf dieser Seite gibt es keine Einträge. Gehe zur vorherigen Seite."
              : choosing
                ? `Du hast noch keine ${plural}. Lege zuerst einen Eintrag an.`
                : `Mit diesem Ziel sind noch keine ${plural} verknüpft.`}
          </p>
          {choosing && !data.count && (
            <div>
              <TextLink
                href={
                  kind === "task"
                    ? "/account/plan/new"
                    : "/account/plan/calendar/new"
                }
              >
                {planKindLabel[kind]} anlegen
              </TextLink>
            </div>
          )}
        </Card>
      )}
      <Pagination
        label={choosing ? "Auswahlseiten" : "Verknüpfungsseiten"}
        page={page}
        count={data.count}
        unit={choosing ? "Einträge" : "Verknüpfungen"}
        href={(value) => goalPlanHref(goalId, kind, value, mode)}
        reload
      />
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {choosing && (
          <TextLink href={goalPlanHref(goalId, kind)}>
            Zu den Verknüpfungen
          </TextLink>
        )}
        <TextLink href={`/account/goals/${goalId}`}>Zurück zum Ziel</TextLink>
      </div>
    </div>
  );
}
