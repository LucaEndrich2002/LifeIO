import { notFound } from "next/navigation";
import { dateSchema } from "@/domain/transactions";
import {
  firstReviewWeek,
  latestReviewWeek,
  reviewDays,
  reviewWeek,
  reviewWeekSchema,
} from "@/domain/weekly-review";
import { taskDateLabel } from "@/domain/tasks";
import { calendarDayInZone, calendarStamp } from "@/domain/calendar-time";
import { requireMoneyAccount } from "@/server/money";
import { loadWeeklyReview } from "@/server/weekly-review";
import { ReviewForm } from "@/features/review/review-form";
import { ReviewDetails } from "@/features/review/review-details";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export async function ReviewScreen({ week }: { week?: string }) {
  const account = await requireMoneyAccount();
  const latest = latestReviewWeek(new Date(), account.profile.time_zone);
  const day = dateSchema.safeParse(week ?? latest);
  if (!day.success) notFound();
  const parsed = reviewWeekSchema.safeParse(reviewWeek(day.data));
  if (!parsed.success) notFound();
  const selected = parsed.data,
    days = reviewDays(selected);
  const { review, history } = await loadWeeklyReview(account, selected);
  const future = selected > latest && !review;
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Wochenrückblick"
        title="Dein Wochenrückblick"
        description={
          <>
            <span className="mb-1 block font-medium text-foreground">
              Montag, {taskDateLabel(days.start)} bis Sonntag,{" "}
              {taskDateLabel(days.end)}
            </span>
            Ein gespeicherter Blick auf Geld, Ziele und nächste Schritte. Du
            bestimmst, wann du ihn erstellst oder aktualisierst.
          </>
        }
        actions={<TextLink href="/account/home">Zurück zu Home</TextLink>}
      />
      <form action="/account/review" className="flex flex-wrap items-end gap-3">
        <Field
          id="review-week"
          label="Tag in der gewünschten Woche"
          className="w-full min-w-0 sm:w-auto"
        >
          {(control) => (
            <Input
              {...control}
              name="week"
              type="date"
              min={firstReviewWeek}
              max={reviewDays(latest).end}
              defaultValue={selected}
              required
            />
          )}
        </Field>
        <Button variant="secondary" size="lg">
          Woche anzeigen
        </Button>
      </form>
      {history.length > 0 && (
        <details className="rounded-lg border bg-card p-4">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
            Zuletzt gespeicherte Wochen
          </summary>
          <nav
            aria-label="Gespeicherte Rückblicke"
            className="mt-3 flex flex-wrap gap-x-5 gap-y-1"
          >
            {history.map((item) => (
              <TextLink key={item} href={`/account/review?week=${item}`}>
                Woche ab {taskDateLabel(item)}
              </TextLink>
            ))}
          </nav>
          <p className="mt-2 text-xs text-muted-foreground">
            Die zwölf neuesten gespeicherten Wochen. Ältere Wochen kannst du
            über das Datum öffnen.
          </p>
        </details>
      )}
      {/* Always mounted, so that a screen reader reads a saved review out. */}
      <p role="status" className="sr-only">
        {review && `Fassung ${review.revision + 1} ist gespeichert.`}
      </p>
      {review ? (
        <>
          <section aria-label="Datenstand">
            <Card className="gap-3">
              <p className="text-sm font-medium">
                Gespeicherte Fassung {review.revision + 1} · Datenstand{" "}
                {calendarStamp(review.updated_at, review.time_zone)}
              </p>
              <p className="text-xs text-muted-foreground">
                Erstellt am {calendarStamp(review.created_at, review.time_zone)}{" "}
                · Wochenzeitzone {review.time_zone} · Berechnungsversion{" "}
                {review.rule_version}
              </p>
              <p className="text-sm text-muted-foreground">
                Beim Öffnen bleibt dieser Stand erhalten. Aktualisieren ersetzt
                ihn durch deine derzeit gespeicherten Angaben. Links führen zu
                den aktuellen Originaleinträgen.
              </p>
              {review.time_zone !== account.profile.time_zone && (
                <p className="text-sm">
                  Dieser Rückblick behält seine ursprüngliche Wochenzeitzone{" "}
                  {review.time_zone}, auch wenn dein Profil inzwischen eine
                  andere Zeitzone verwendet.
                </p>
              )}
              <ReviewForm
                key={`${selected}-${review.revision}`}
                week={selected}
                revision={review.revision}
              />
            </Card>
          </section>
          <ReviewDetails
            data={review.snapshot}
            today={calendarDayInZone(review.updated_at, review.time_zone)}
          />
        </>
      ) : (
        <Card>
          <h2 className="text-xl font-semibold">
            {future
              ? "Diese Woche ist noch nicht abgeschlossen"
              : `Noch kein Rückblick für die Woche vom ${taskDateLabel(days.start)} bis ${taskDateLabel(days.end)}`}
          </h2>
          <p className="text-sm text-muted-foreground">
            {future
              ? "Wähle eine vergangene Woche. Ein Rückblick kann ab dem folgenden Montag erstellt werden."
              : `Erstelle einen Rückblick aus deinen eigenen Angaben. Wochenzeitzone: ${account.profile.time_zone}. Es werden keine Beispieldaten oder KI-Antworten ergänzt.`}
          </p>
          {!future && (
            <ReviewForm key={selected} week={selected} revision={-1} />
          )}
        </Card>
      )}
    </div>
  );
}
