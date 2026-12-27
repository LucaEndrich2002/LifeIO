import { GoalsScreen } from "@/features/goals/goals-screen";
export const metadata = { title: "Goals" };
export default async function GoalsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; kind?: string }>;
}) {
  return <GoalsScreen query={await searchParams} />;
}
