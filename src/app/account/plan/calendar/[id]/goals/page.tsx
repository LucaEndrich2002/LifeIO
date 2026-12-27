import { PlanGoalsScreen } from "@/features/plan/plan-goals-screen";
export const metadata = { title: "Ziele zu diesem Termin" };
export default async function EventGoalsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params,
    query = await searchParams;
  return <PlanGoalsScreen kind="event" id={id} page={query.page} />;
}
