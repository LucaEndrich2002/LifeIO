import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { taskQuerySchema } from "@/domain/tasks";
import { dateInZone } from "@/domain/transactions";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { TaskForm, type TaskInitial } from "@/features/plan/task-form";
import type { TaskSearch } from "@/features/plan/tasks-screen";
import { requireMoneyAccount } from "@/server/money";
import { loadTask } from "@/server/tasks";

export async function TaskScreen({
  id,
  query,
  action,
}: {
  id: string;
  query: TaskSearch;
  action?: string;
}) {
  const account = await requireMoneyAccount();
  const parsed = taskQuerySchema.safeParse({
    ...query,
    day: query.day ?? dateInZone(new Date(), account.profile.time_zone),
  });
  if (
    !parsed.success ||
    (id !== "new" && !z.uuid().safeParse(id).success) ||
    (action !== undefined && action !== "remove") ||
    (id === "new" && action)
  )
    notFound();
  let initial: TaskInitial = {
    ...parsed.data,
    id: randomUUID(),
    revision: 0,
    operation: "create",
    title: "",
    priority: "normal",
    due_on: "",
  };
  if (id !== "new") {
    const task = await loadTask(account, id);
    initial = {
      ...initial,
      ...task,
      due_on: task.due_on ?? "",
      operation: action === "remove" ? "remove" : "update",
    };
  }
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Plan · Aufgaben"
        title={
          id === "new"
            ? "Aufgabe anlegen"
            : action === "remove"
              ? "Aufgabe löschen"
              : "Aufgabe bearbeiten"
        }
      />
      <Card>
        <TaskForm initial={initial} />
      </Card>
      {id !== "new" && action !== "remove" && (
        <TextLink href={`/account/plan/${id}/goals`}>Verknüpfte Ziele</TextLink>
      )}
    </div>
  );
}
