"use client";
import { saveWeeklyReview } from "@/server/weekly-review-actions";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { useFirstError } from "@/components/ui/use-first-error";
import { useSaveAction } from "@/components/ui/use-save-action";

export function ReviewForm({
  week,
  revision,
}: {
  week: string;
  revision: number;
}) {
  const [state, action, pending] = useSaveAction(saveWeeklyReview);
  const formRef = useFirstError(state);
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="week" value={week} />
      <input type="hidden" name="revision" value={revision} />
      <Button size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending
          ? "Rückblick wird gespeichert …"
          : revision < 0
            ? "Wochenrückblick erstellen"
            : "Rückblick aktualisieren"}
      </Button>
      <FormAlert
        message={state.message}
        role="alert"
        tone="destructive"
        recoveryHref={`/account/review?week=${week}`}
        recoveryLabel="Aktuellen Stand neu laden"
      />
    </form>
  );
}
