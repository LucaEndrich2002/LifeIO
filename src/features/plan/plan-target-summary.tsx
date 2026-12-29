import { Badge } from "@/components/ui/badge";
import { type PlanTarget } from "@/domain/goal-plan-links";
import { taskDateLabel, taskIsOverdue, taskPriorities } from "@/domain/tasks";
import { dateInZone } from "@/domain/transactions";
import { calendarStamp } from "@/domain/calendar-time";
export function PlanTargetSummary({
  target,
  zone,
}: {
  target: PlanTarget;
  zone: string;
}) {
  return (
    <div className="space-y-2 text-sm">
      <h2 className="break-words font-semibold">{target.item.title}</h2>
      {target.kind === "task" ? (
        <>
          <p>
            {target.item.completed_at ? "Erledigt" : "Offen"} · Priorität:{" "}
            {taskPriorities[target.item.priority]}
          </p>
          <p>
            {target.item.due_on
              ? `Fällig am ${taskDateLabel(target.item.due_on)}`
              : "Ohne Fälligkeitsdatum"}
            {taskIsOverdue(target.item, dateInZone(new Date(), zone)) && (
              <>
                {" "}
                · <Badge tone="destructive">Überfällig</Badge>
              </>
            )}
          </p>
        </>
      ) : (
        <>
          <p>Beginn: {calendarStamp(target.item.starts_at, zone)}</p>
          <p>Ende: {calendarStamp(target.item.ends_at, zone)}</p>
          <p className="text-muted-foreground">
            Anzeige: {zone} · Terminzeitzone: {target.item.time_zone}
          </p>
        </>
      )}
    </div>
  );
}
