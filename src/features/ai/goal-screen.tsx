import { notFound } from "next/navigation";
import { z } from "zod";
import { requireMoneyAccount } from "@/server/money";
import { loadAiGoal } from "@/server/ai/goal-data";
import { aiConfig } from "@/server/ai/provider";
import { GoalExplanationForm } from "@/features/ai/goal-form";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export async function AiGoalScreen({ id }: { id: string }) {
  const { supabase } = await requireMoneyAccount();
  if (!z.uuid().safeParse(id).success) notFound();
  // RLS makes foreign and missing goal IDs indistinguishable. No raw error escapes.
  const snapshot = await loadAiGoal(supabase, id).catch(() => null);
  if (!snapshot)
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <PageHeader
          eyebrow="Life AI · Sparziel"
          title="Sparprognose nicht verfügbar"
          description="Dieses Sparziel kann gerade nicht geladen werden. Öffne deine Ziele und wähle ein verfügbares Sparziel aus."
          actions={
            <>
              <TextLink href="/account/goals">Zu deinen Zielen</TextLink>
              <TextLink href={`/account/ai/goals/${id}`} reload>
                Erneut laden
              </TextLink>
            </>
          }
        />
      </div>
    );
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Life AI · Sparziel"
        title="Dein Sparziel mit Life AI"
        description={
          <>
            <span className="block text-lg break-words text-foreground">
              {snapshot.name}
            </span>
            Wann erreichst du dein Sparziel? Prüfe zuerst die berechnete
            Prognose und entscheide dann über eine Erklärung.
          </>
        }
        actions={<TextLink href="/account/ai">Zur Monatserklärung</TextLink>}
      />
      <GoalExplanationForm
        key={snapshot.fingerprint}
        id={id}
        facts={snapshot.facts}
        fingerprint={snapshot.fingerprint}
        configured={!!aiConfig()}
      />
    </div>
  );
}
