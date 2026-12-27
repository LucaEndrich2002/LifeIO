import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { stepNames, stepSchema } from "@/domain/onboarding";
import { OnboardingScreen } from "@/features/onboarding/onboarding-screen";

type Props = { params: Promise<{ step: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const step = stepSchema.safeParse((await params).step);
  return step.success ? { title: `Einrichtung: ${stepNames[step.data]}` } : {};
}

export default async function OnboardingStepPage({ params }: Props) {
  const step = stepSchema.safeParse((await params).step);
  if (!step.success) notFound();
  return <OnboardingScreen step={step.data} />;
}
