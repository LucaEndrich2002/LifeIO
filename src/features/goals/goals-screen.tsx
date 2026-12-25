import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";
import { formatEuro } from "@/domain/money";
import { requireMoneyAccount } from "@/server/money";
import { goalKindSchema, personalDeadlineLabel } from "@/domain/personal-goals";

export async function GoalsScreen({
  query,
}: {
  query: { page?: string; kind?: string };
}) {
  const { supabase, user } = await requireMoneyAccount();
  const kind = goalKindSchema.safeParse(query.kind ?? "financial");
  if (!kind.success) notFound();
  const personal = kind.data === "personal";
  const pageUrl = (value: number) =>
    `/account/goals?page=${value}${personal ? "&kind=personal" : ""}`;
  if (!/^\d{1,7}$/.test(query.page ?? "0") || Number(query.page ?? 0) > 1000000)
    notFound();
  const page = Number(query.page ?? 0);
  const { data, error, count } = await supabase
    .from("goals")
    .select("id,name,target_minor,deadline", { count: "exact" })
    .eq("user_id", user.id)
    .eq("kind", kind.data)
    .order("created_at", { ascending: false })
    .order("id")
    .range(page * 25, page * 25 + 24);
  if (error) throw new Error("Goals unavailable.");
  if (!personal && data?.some((goal) => goal.target_minor === null))
    throw new Error("Missing financial goal amount.");
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow={personal ? "Goals · Persönlich" : "Goals · EUR"}
        title={personal ? "Deine persönlichen Ziele" : "Deine Sparziele"}
        description={
          personal
            ? "Plane, was dir wichtig ist, und verfolge deine nächsten Schritte mit Meilensteinen."
            : "Öffne ein Ziel für deinen tatsächlichen Sparstand, Einzahlungen und geplante Sparraten."
        }
        actions={
          <TextLink href="/account/ai/goals">
            Ziele gemeinsam mit Life AI betrachten
          </TextLink>
        }
      />
      <SegmentedNav
        label="Zielarten"
        items={[
          { href: "/account/goals", label: "Sparziele", current: !personal },
          {
            href: "/account/goals?kind=personal",
            label: "Persönliche Ziele",
            current: personal,
          },
        ]}
      />
      <ButtonLink
        href={
          personal ? "/account/goals/new?kind=personal" : "/account/goals/new"
        }
      >
        {personal ? "Persönliches Ziel anlegen" : "Sparziel anlegen"}
      </ButtonLink>
      {!data?.length ? (
        <p className="rounded-lg border bg-card p-5 text-sm">
          {count
            ? "Auf dieser Seite gibt es keine Ziele."
            : personal
              ? "Du hast noch kein persönliches Ziel angelegt."
              : "Du hast noch kein Sparziel angegeben."}
        </p>
      ) : (
        <ul className="space-y-4">
          {data.map((goal) => (
            <li
              key={goal.id}
              className="space-y-2 rounded-lg border bg-card p-4"
            >
              <h2 className="break-words font-semibold">{goal.name}</h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                {personal
                  ? personalDeadlineLabel(goal.deadline)
                  : `Zielbetrag ${formatEuro(goal.target_minor!)}`}
              </p>
              <TextLink
                href={`/account/goals/${goal.id}`}
                aria-label={`${goal.name} öffnen`}
              >
                {personal ? "Persönliches Ziel öffnen" : "Sparziel öffnen"}
              </TextLink>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        label={personal ? "Persönliche Ziele Seiten" : "Sparziele Seiten"}
        page={page}
        count={count ?? 0}
        unit="Ziele"
        href={pageUrl}
      />
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <TextLink href="/account/money">Zur Finanzübersicht</TextLink>
        <TextLink href="/account/plan">Zu deinen Aufgaben</TextLink>
      </div>
    </div>
  );
}
