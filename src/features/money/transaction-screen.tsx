import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/ui/page-header";
import { monthInZone, monthSchema } from "@/domain/money";
import { dateInZone, type TransactionKind } from "@/domain/transactions";
import {
  TransactionForm,
  type TransactionInitial,
} from "@/features/money/transaction-form";
import { requireMoneyAccount } from "@/server/money";

export async function TransactionScreen({
  kind,
  id,
  month,
  deleting,
}: {
  kind: TransactionKind;
  id: string;
  month?: string;
  deleting: boolean;
}) {
  const { supabase, user, profile } = await requireMoneyAccount();
  const returnMonth = monthSchema.safeParse(
    month ?? monthInZone(new Date(), profile.time_zone),
  );
  if (!returnMonth.success || (id !== "new" && !z.uuid().safeParse(id).success))
    notFound();
  const today = dateInZone(new Date(), profile.time_zone);
  let initial: TransactionInitial = {
    id: randomUUID(),
    revision: 0,
    name: "",
    amount: null,
    date:
      kind === "income"
        ? returnMonth.data
        : today.startsWith(returnMonth.data)
          ? today
          : `${returnMonth.data}-01`,
    category: "other",
    operation: "create",
    returnMonth: returnMonth.data,
  };
  if (id !== "new") {
    const result =
      kind === "income"
        ? await supabase
            .from("incomes")
            .select("id,name,amount_minor,month,revision")
            .eq("id", id)
            .eq("user_id", user.id)
            .maybeSingle()
        : await supabase
            .from("expenses")
            .select("id,name,amount_minor,spent_on,category,revision")
            .eq("id", id)
            .eq("user_id", user.id)
            .eq("recurrence", "once")
            .maybeSingle();
    if (result.error) throw new Error("Entry unavailable.");
    if (!result.data) notFound();
    const row = result.data;
    initial = {
      ...initial,
      id: row.id,
      name: row.name,
      amount: row.amount_minor,
      revision: row.revision,
      date: "month" in row ? row.month.slice(0, 7) : row.spent_on!,
      category: "category" in row ? row.category! : "other",
      operation: deleting ? "delete" : "update",
    };
  } else if (deleting) notFound();
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Money · EUR"
        title={`${kind === "income" ? "Einnahme" : "Ausgabe"} ${
          initial.operation === "create"
            ? "erfassen"
            : initial.operation === "delete"
              ? "löschen"
              : "bearbeiten"
        }`}
      />
      <TransactionForm
        key={`${kind}-${id}-${initial.operation}`}
        kind={kind}
        initial={initial}
      />
    </div>
  );
}
