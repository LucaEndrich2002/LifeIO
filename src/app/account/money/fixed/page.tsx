import { FixedCostsScreen } from "@/features/money/fixed-costs-screen";
export const metadata = { title: "Fixkosten" };
export default async function FixedCostsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; page?: string }>;
}) {
  return <FixedCostsScreen query={await searchParams} />;
}
