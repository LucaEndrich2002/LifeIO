import type { Metadata } from "next";
import { GoalScreen, type GoalQuery } from "@/features/goals/goal-screen";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<GoalQuery>;
};
/** The forms share the path of the goal: only a new title is read out. */
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { edit, deposit, cancel } = await searchParams;
  if ((await params).id === "new") return { title: "Ziel anlegen" };
  if (edit === "1") return { title: "Ziel bearbeiten" };
  if (deposit === "1") return { title: "Einzahlung erfassen" };
  if (cancel) return { title: "Einzahlung stornieren" };
  return { title: "Ziel" };
}
export default async function GoalPage({ params, searchParams }: Props) {
  return <GoalScreen id={(await params).id} query={await searchParams} />;
}
