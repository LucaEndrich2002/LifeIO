import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import type { z } from "zod";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import {
  personalGoalSchema,
  personalDeadlineLabel,
} from "@/domain/personal-goals";
import { PersonalGoalForm } from "@/features/goals/personal-goal-form";
import { MilestonesSection } from "@/features/goals/milestones-section";
import { loadMilestones } from "@/server/milestones";
import type { requireMoneyAccount } from "@/server/money";
import { GoalBudgetsSection } from "@/features/goals/goal-budgets-section";
import { GoalPlanEntry } from "@/features/goals/goal-plan-entry";

export async function PersonalGoalScreen({
  account,
  id,
  editing,
  page,
  budgetPage,
}: {
  account: Awaited<ReturnType<typeof requireMoneyAccount>>;
  id: string;
  editing: boolean;
  page: number;
  budgetPage: number;
}) {
  let goal: z.output<typeof personalGoalSchema> | null = null;
  if (id !== "new") {
    const { data, error } = await account.supabase
      .from("goals")
      .select("id,kind,name,deadline,revision")
      .eq("user_id", account.user.id)
      .eq("id", id)
      .eq("kind", "personal")
      .maybeSingle();
    if (error) throw new Error("Personal goal unavailable.");
    if (!data) notFound();
    goal = personalGoalSchema.parse(data);
  }
  if (!goal || editing)
    return (
      <div className="mx-auto w-full max-w-2xl space-y-8">
        <PageHeader
          title={
            goal ? "Persönliches Ziel bearbeiten" : "Persönliches Ziel anlegen"
          }
        />
        <PersonalGoalForm
          initial={{
            id: goal?.id ?? randomUUID(),
            operation: goal ? "update" : "create",
            revision: goal?.revision ?? 0,
            name: goal?.name ?? "",
            deadline: goal?.deadline ?? "",
          }}
        />
      </div>
    );
  const milestones = await loadMilestones(account.supabase, id, page);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Persönliches Ziel"
        title={goal.name}
        description={personalDeadlineLabel(goal.deadline)}
        actions={
          <TextLink href={`/account/goals/${id}?edit=1`}>
            Persönliches Ziel bearbeiten
          </TextLink>
        }
      />
      <MilestonesSection
        goalId={id}
        data={milestones}
        page={page}
        kind="personal"
      />
      <GoalBudgetsSection account={account} goalId={id} page={budgetPage} />
      <GoalPlanEntry goalId={id} />
      <TextLink href="/account/goals?kind=personal">
        Alle persönlichen Ziele
      </TextLink>
    </div>
  );
}
