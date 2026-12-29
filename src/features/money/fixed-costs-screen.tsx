import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { TextLink } from "@/components/ui/text-link";
import {
  formatEuro,
  monthInZone,
  monthLabel,
  monthSchema,
} from "@/domain/money";
import { requireMoneyAccount } from "@/server/money";

export async function FixedCostsScreen({
  query,
}: {
  query: { month?: string; page?: string };
}) {
  const { supabase, user, profile } = await requireMoneyAccount();
  const current = monthInZone(new Date(), profile.time_zone);
  const month = monthSchema.safeParse(query.month ?? current);
  if (
    !month.success ||
    !/^\d{1,7}$/.test(query.page ?? "0") ||
    Number(query.page ?? 0) > 1000000
  )
    notFound();
  const page = Number(query.page ?? 0);
  const { data, count, error } = await supabase
    .from("expenses")
    .select("id,name,amount_minor,start_month,end_month", { count: "exact" })
    .eq("user_id", user.id)
    .eq("recurrence", "monthly")
    .is("superseded_by", null)
    .order("start_month", { ascending: false })
    .order("id")
    .range(page * 25, page * 25 + 24);
  if (error) throw new Error("Fixed costs unavailable.");
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Money · Fixkosten"
        title="Fixkosten verwalten"
        description="Die jeweils letzte Fassung deiner Fixkosten, einschließlich künftig geplanter und beendeter Einträge. Frühere Beträge findest du im jeweiligen Monat der Finanzübersicht. Ein irrtümlicher Eintrag lässt sich entfernen, bis sein erster Monat vorbei ist."
        actions={
          <ButtonLink href={`/account/money/fixed/new?month=${month.data}`}>
            Fixkosten hinzufügen
          </ButtonLink>
        }
      />
      {!data?.length ? (
        <Card>
          <p className="text-sm">
            {count
              ? "Auf dieser Seite gibt es keine Einträge."
              : "Du hast noch keine Fixkosten erfasst."}
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.map((row) => (
            <li
              key={row.id}
              className="space-y-1 rounded-lg border bg-card p-4"
            >
              <h2 className="break-words font-medium">{row.name}</h2>
              <p className="tabular-nums">
                {formatEuro(row.amount_minor)} monatlich
              </p>
              <p className="text-sm text-muted-foreground">
                Ab {monthLabel(row.start_month!)}
                {row.end_month
                  ? ` bis einschließlich ${monthLabel(row.end_month)}`
                  : " · ohne Endmonat"}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <TextLink
                  href={`/account/money/fixed/${row.id}?month=${month.data}`}
                  aria-label={`${row.name} ändern`}
                >
                  Ändern
                </TextLink>
                <TextLink
                  href={`/account/money/fixed/${row.id}?month=${month.data}&delete=1`}
                  aria-label={`${row.name} Endmonat festlegen`}
                >
                  Endmonat festlegen
                </TextLink>
                {row.start_month!.slice(0, 7) >= current && (
                  <TextLink
                    href={`/account/money/fixed/${row.id}?month=${month.data}&remove=1`}
                    aria-label={`${row.name} entfernen`}
                    tone="destructive"
                  >
                    Entfernen
                  </TextLink>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        label="Fixkosten Seiten"
        page={page}
        count={count ?? 0}
        unit="Einträge"
        href={(value) =>
          `/account/money/fixed?month=${month.data}&page=${value}`
        }
      />
      <TextLink href={`/account/money?month=${month.data}`}>
        Zur Monatsübersicht
      </TextLink>
    </div>
  );
}
