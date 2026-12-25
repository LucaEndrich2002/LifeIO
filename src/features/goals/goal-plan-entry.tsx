import { Card, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { goalPlanHref } from "@/domain/goal-plan-links";
export function GoalPlanEntry({ goalId }: { goalId: string }) {
  return (
    <section aria-label="Aufgaben und Termine zum Ziel">
      <Card className="gap-3">
        <CardTitle>Aufgaben und Termine</CardTitle>
        <p className="text-sm text-muted-foreground">
          Verbinde dieses Ziel mit deinen nächsten Schritten und passenden
          Terminen. Der Ziel-Fortschritt wird weiterhin über Meilensteine
          beziehungsweise Einzahlungen erfasst.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <TextLink href={goalPlanHref(goalId, "task")}>
            Verknüpfte Aufgaben
          </TextLink>
          <TextLink href={goalPlanHref(goalId, "event")}>
            Verknüpfte Termine
          </TextLink>
        </div>
      </Card>
    </section>
  );
}
