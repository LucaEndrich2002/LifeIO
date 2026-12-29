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
  removing,
}: {
  kind: "fixed" | "budget";
  id: string;
  month?: string;
  ending: boolean;
  removing: boolean;
}) {
  const { supabase, user, profile } = await requireMoneyAccount();
  const current = monthInZone(new Date(), profile.time_zone);
  const selected = monthSchema.safeParse(month ?? current);
  if (
    !selected.success ||
    (id !== "new" && !z.uuid().safeParse(id).success) ||
    (id === "new" && (ending || removing))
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
              eyebrow="Money · Fixkosten"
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
      if (removing && start < current)
        return (
          <div className="mx-auto w-full max-w-2xl space-y-8">
            <PageHeader
              eyebrow="Money · Fixkosten"
              title="Entfernen nicht mehr möglich"
              description="Der erste Monat dieses Eintrags ist vorbei. Vergangene Monate bleiben erhalten. Du kannst stattdessen einen Endmonat festlegen."
            />
            <TextLink
              href={`/account/money/fixed/${data.id}?month=${selected.data}&delete=1`}
            >
              Endmonat festlegen
            </TextLink>
          </div>
        );
      const firstChange = nextMonth(start);
      if (
        !ending &&
        !removing &&
        (!firstChange || data.end_month?.slice(0, 7) === start)
      )
        return (
          <div className="mx-auto w-full max-w-2xl space-y-8">
            <PageHeader
              eyebrow="Money · Fixkosten"
              title="Keine spätere Änderung möglich"
              description="Diese Fassung gilt nur für ihren Startmonat oder endet am letzten unterstützten Monat. Ihre Werte bleiben erhalten."
            />
            <TextLink href={`/account/money?month=${selected.data}`}>
              Zur Monatsübersicht
            </TextLink>
          </div>
        );
      const removable = start >= current;
      const previous = removable
        ? await supabase
            .from("expenses")
            .select("amount_minor,start_month")
            .eq("user_id", user.id)
            .eq("superseded_by", data.id)
            .maybeSingle()
        : undefined;
      if (previous?.error) throw new Error("Fixed cost unavailable.");
      const min = ending || removing ? start : firstChange!;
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
        operation: removing ? "remove" : ending ? "end" : "change",
        previous_amount: previous?.data?.amount_minor,
        previous_start: previous?.data?.start_month?.slice(0, 7),
        removable,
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
              : initial.operation === "remove"
                ? "entfernen"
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
