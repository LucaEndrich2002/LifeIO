import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { monthInZone, monthSchema } from "@/domain/money";
import { nextMonth } from "@/domain/plans";
import { PlanForm, type PlanInitial } from "@/features/money/plan-form";
import { requireMoneyAccount } from "@/server/money";

export async function PlanScreen({
  kind,
  id,
  month,
  ending,
}: {
  kind: "fixed" | "budget";
  id: string;
  month?: string;
  ending: boolean;
}) {
  const { supabase, user, profile } = await requireMoneyAccount();
  const selected = monthSchema.safeParse(
    month ?? monthInZone(new Date(), profile.time_zone),
  );
  if (
    !selected.success ||
    (id !== "new" && !z.uuid().safeParse(id).success) ||
    (id === "new" && ending)
  )
    notFound();
  let initial: PlanInitial = {
    id: randomUUID(),
    new_id: randomUUID(),
    revision: 0,
    operation: "create",
    name: "",
    amount: null,
    month: selected.data,
    start_month: selected.data,
    end_month: "",
    return_month: selected.data,
  };
  if (id !== "new") {
    if (kind === "fixed") {
      const { data, error } = await supabase
        .from("expenses")
        .select(
          "id,name,amount_minor,revision,start_month,end_month,superseded_by",
        )
        .eq("user_id", user.id)
        .eq("id", id)
        .eq("recurrence", "monthly")
        .maybeSingle();
      if (error) throw new Error("Fixed cost unavailable.");
      if (!data) notFound();
      if (data.superseded_by)
        return (
          <div className="mx-auto w-full max-w-2xl space-y-8">
            <PageHeader
              title="Früherer Fixkostenstand"
              description="Diese Angaben bleiben für frühere Monate erhalten. Eine spätere Fassung ist bereits gespeichert."
            />
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <TextLink
                href={`/account/money/fixed/${data.superseded_by}?month=${selected.data}`}
              >
                Spätere Fassung öffnen
              </TextLink>
              <TextLink href={`/account/money?month=${selected.data}`}>
                Zur Monatsübersicht
              </TextLink>
            </div>
          </div>
        );
      const start = data.start_month!.slice(0, 7);
      const firstChange = nextMonth(start);
      if (!ending && (!firstChange || data.end_month?.slice(0, 7) === start))
        return (
          <div className="mx-auto w-full max-w-2xl space-y-8">
            <PageHeader
              title="Keine spätere Änderung möglich"
              description="Diese Fassung gilt nur für ihren Startmonat oder endet am letzten unterstützten Monat. Ihre Werte bleiben erhalten."
            />
            <TextLink href={`/account/money?month=${selected.data}`}>
              Zur Monatsübersicht
            </TextLink>
          </div>
        );
      const min = ending ? start : firstChange!;
      const end = data.end_month?.slice(0, 7) ?? "";
      const candidate = selected.data < min ? min : selected.data;
      initial = {
        ...initial,
        id: data.id,
        name: data.name,
        amount: data.amount_minor,
        revision: data.revision,
        start_month: start,
        end_month: end,
        month: ending
          ? end || candidate
          : end && candidate > end
            ? end
            : candidate,
        operation: ending ? "end" : "change",
      };
    } else {
      const { data, error } = await supabase
        .from("budgets")
        .select("id,name,amount_minor,revision,month")
        .eq("user_id", user.id)
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("Budget unavailable.");
      if (!data) notFound();
      initial = {
        ...initial,
        id: data.id,
        name: data.name,
        amount: data.amount_minor,
        revision: data.revision,
        month: data.month.slice(0, 7),
        operation: ending ? "delete" : "update",
      };
    }
  }
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Money · EUR"
        title={`${kind === "fixed" ? "Fixkosten" : "Monatsbudget"} ${
          initial.operation === "create"
            ? "anlegen"
            : initial.operation === "end"
              ? "beenden"
              : initial.operation === "delete"
                ? "löschen"
                : "ändern"
        }`}
      />
      <PlanForm
        key={`${kind}-${id}-${initial.operation}`}
        kind={kind}
        initial={initial}
      />
    </div>
  );
}
