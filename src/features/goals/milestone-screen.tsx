import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/ui/page-header";
import { milestonePageSchema } from "@/domain/milestones";
import {
  MilestoneForm,
  type MilestoneInitial,
} from "@/features/goals/milestone-form";
import { requireMoneyAccount } from "@/server/money";

export async function MilestoneScreen({
  goalId,
  id,
  action,
  page,
}: {
  goalId: string;
  id: string;
  action?: string;
  page?: string;
}) {
  const { supabase, user } = await requireMoneyAccount();
  const selected = milestonePageSchema.safeParse(page ?? "0");
  if (
    !z.uuid().safeParse(goalId).success ||
    (id !== "new" && !z.uuid().safeParse(id).success) ||
    !selected.success ||
    (action !== undefined && action !== "remove") ||
    (id === "new" && action)
  )
    notFound();
  const { data: goal, error } = await supabase
    .from("goals")
    .select("id,name,kind")
    .eq("user_id", user.id)
    .eq("id", goalId)
    .maybeSingle();
  if (error) throw new Error("Goal unavailable.");
  if (!goal) notFound();
  let initial: MilestoneInitial = {
    goal_id: goalId,
    id: randomUUID(),
    revision: 0,
    operation: "create",
    title: "",
    return_page: selected.data,
  };
  if (id !== "new") {
    const { data: entry, error } = await supabase
      .from("goal_milestones")
      .select("id,title,revision")
      .eq("user_id", user.id)
      .eq("goal_id", goalId)
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error("Milestone unavailable.");
    if (!entry) notFound();
    initial = {
      ...initial,
      ...entry,
      operation: action === "remove" ? "remove" : "rename",
    };
  }
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Goals · Meilensteine"
        title={
          id === "new"
            ? "Meilenstein anlegen"
            : action === "remove"
              ? "Meilenstein entfernen"
              : "Meilenstein bearbeiten"
        }
        description={
          <span className="break-words">
            {goal.kind === "personal" ? "Persönliches Ziel" : "Sparziel"}:{" "}
            {goal.name}
          </span>
        }
      />
      <MilestoneForm initial={initial} />
    </div>
  );
}
