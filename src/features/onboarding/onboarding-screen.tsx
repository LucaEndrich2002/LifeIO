import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { monthInZone } from "@/domain/money";
import {
  nextStep,
  onboardingSteps,
  type OnboardingStep,
} from "@/domain/onboarding";
import { OnboardingForm } from "@/features/onboarding/onboarding-form";
import { FinancialSummary } from "@/features/onboarding/financial-summary";
import { OnboardingTasksSummary } from "@/features/onboarding/onboarding-tasks-summary";
import { cn } from "@/lib/utils";
import { loadOnboarding } from "@/server/onboarding";

const titles = {
  income: "Dein Einkommen.",
  expenses: "Deine Fixkosten.",
  goal: "Dein erstes Sparziel.",
  tasks: "Deine ersten Aufgaben.",
  review: "Dein Start im Überblick.",
};
const descriptions = {
  income:
    "Was kommt in deinem Startmonat netto an? Trage dein gesamtes monatliches Einkommen ein oder lasse die Angabe bewusst aus.",
  expenses:
    "Miete, Verträge oder andere regelmäßige Kosten: Erfasse bis zu 20 monatliche Positionen. Du kannst diesen Schritt auch auslassen.",
  goal: "Wofür möchtest du sparen? Halte ein erstes Ziel und deinen aktuellen Stand fest oder starte ohne Sparziel.",
  tasks:
    "Was möchtest du als Nächstes angehen? Erfasse bis zu drei Aufgaben oder überspringe diesen Schritt. Nach dem Abschluss findest du sie in Plan.",
  review:
    "Prüfe deine gespeicherten Angaben. Über die Schritte oben kannst du sie vor dem Abschluss noch korrigieren.",
};

export async function OnboardingScreen({ step }: { step: OnboardingStep }) {
  const data = await loadOnboarding();
  if (data.state?.completed_at) redirect("/account/overview");
  const available = onboardingSteps.indexOf(nextStep(data.state));
  const index = onboardingSteps.indexOf(step);
  if (index > available)
    redirect(`/account/onboarding/${onboardingSteps[available]}`);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <PageHeader
        eyebrow={`Dein LifeOS · Schritt ${index + 1} von ${onboardingSteps.length}`}
        title={titles[step]}
        description={descriptions[step]}
      />
      <nav aria-label="Einrichtungsschritte">
        <ol className="grid grid-cols-2 gap-2">
          {onboardingSteps.map((item, position) => (
            <li key={item}>
              {position <= available ? (
                <Link
                  href={`/account/onboarding/${item}`}
                  aria-current={item === step ? "step" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-md border px-3 text-xs font-semibold transition-colors duration-150",
                    item === step
                      ? "border-transparent bg-accent text-accent-foreground"
                      : "border-input-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {position + 1}.{" "}
                  {
                    {
                      income: "Einkommen",
                      expenses: "Fixkosten",
                      goal: "Sparziel",
                      tasks: "Aufgaben",
                      review: "Übersicht",
                    }[item]
                  }
                </Link>
              ) : (
                <span className="flex min-h-11 items-center px-3 text-xs text-muted-foreground">
                  {position + 1}.{" "}
                  {
                    {
                      income: "Einkommen",
                      expenses: "Fixkosten",
                      goal: "Sparziel",
                      tasks: "Aufgaben",
                      review: "Übersicht",
                    }[item]
                  }
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {step === "review" && <FinancialSummary data={data} />}
      {step === "review" && <OnboardingTasksSummary tasks={data.tasks} />}
      <OnboardingForm
        key={step}
        step={step}
        initial={{
          revision: data.state?.revision ?? 0,
          month:
            data.state?.month.slice(0, 7) ??
            monthInZone(new Date(), data.profile.time_zone),
          decision:
            step === "income"
              ? (data.state?.income_status ?? "pending")
              : step === "expenses"
                ? (data.state?.expenses_status ?? "pending")
                : step === "tasks"
                  ? (data.state?.tasks_status ?? "pending")
                  : (data.state?.goal_status ?? "pending"),
          name: (step === "income" ? data.income?.name : data.goal?.name) ?? "",
          amount: data.income?.amount_minor ?? null,
          expenses: data.expenses,
          tasks: data.tasks.map((task) => ({
            title: task.title,
            priority: task.priority,
            due_on: task.due_on ?? "",
          })),
          target: data.goal?.target_minor ?? null,
          current: data.goal?.current_minor ?? null,
          monthly: data.goal?.monthly_minor ?? null,
        }}
      />
      <TextLink href="/account" tone="muted">
        Zum Profil · später weitermachen
      </TextLink>
    </div>
  );
}
