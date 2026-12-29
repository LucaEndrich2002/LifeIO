import { requireMoneyAccount } from "@/server/money";
import { loadAiPlan } from "@/server/ai/plan-data";
import { aiConfig } from "@/server/ai/provider";
import { PlanExplanationForm } from "@/features/ai/plan-form";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export async function AiPlanScreen() {
  const { supabase } = await requireMoneyAccount();
  const snapshot = await loadAiPlan(supabase).catch(() => null);
  if (!snapshot)
    return (
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <PageHeader
          eyebrow="Life AI · Woche"
          title="Wochenübersicht nicht verfügbar"
          description="Deine Aufgaben und Termine konnten gerade nicht vollständig geladen werden."
          actions={
            <>
              <TextLink href="/account/ai/plan" reload>
                Erneut laden
              </TextLink>
              <TextLink href="/account/plan">Zu deinen Aufgaben</TextLink>
            </>
          }
        />
      </div>
    );
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Life AI · Woche"
        title="Deine Woche mit Life AI"
        description="Was sollte ich diese Woche erledigen? Prüfe deine Aufgaben und anstehenden Termine und entscheide dann über eine Einordnung."
        actions={<TextLink href="/account/ai">Zur Monatserklärung</TextLink>}
      />
      <PlanExplanationForm
        key={snapshot.fingerprint}
        facts={snapshot.facts}
        fingerprint={snapshot.fingerprint}
        configured={!!aiConfig()}
      />
    </div>
  );
}
