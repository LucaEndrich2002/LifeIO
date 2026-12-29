import { notFound } from "next/navigation";
import {
  notificationContent,
  notificationHref,
  notificationQuerySchema,
} from "@/domain/notifications";
import { calendarStamp } from "@/domain/calendar-time";
import { requireMoneyAccount } from "@/server/money";
import { loadNotifications } from "@/server/notifications";
import {
  NotificationForm,
  NotificationResults,
} from "@/features/notifications/notification-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { TextLink } from "@/components/ui/text-link";

export async function NotificationsScreen({
  search,
}: {
  search: { filter?: string; page?: string };
}) {
  const account = await requireMoneyAccount();
  const parsed = notificationQuerySchema.safeParse(search);
  if (!parsed.success) notFound();
  const query = parsed.data,
    data = await loadNotifications(account, query);
  return (
    <NotificationResults>
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <PageHeader
          eyebrow="Dein LifeOS"
          title="Deine Hinweise"
          description="Gespeicherte Hinweise zu deinem Budget, Aufgaben, Zielen und Wochenrückblicken. Du bestimmst, was gelesen ist."
          actions={<TextLink href="/account/home">Zurück zu Home</TextLink>}
        />
        <section aria-label="Neue Hinweise prüfen">
          <Card className="gap-4">
            <p className="text-sm">
              „Hinweise prüfen“ sucht nach mindestens 90 % Nutzung deines
              aktuellen Monatsbudgets, überfälligen offenen Aufgaben und Zielen
              sowie gespeicherten Wochenrückblicken. Maßgeblich ist deine
              Profilzeitzone {account.profile.time_zone}.
            </p>
            <NotificationForm query={query} />
            <p className="text-xs text-muted-foreground">
              LifeOS prüft nur, wenn du auf „Hinweise prüfen“ klickst. Pro
              Aufgabe, Ziel, Monatsbudget oder Rückblick entsteht höchstens ein
              Hinweis. Erneutes Prüfen ändert seinen Lesestatus nicht.
            </p>
          </Card>
        </section>
        <p
          id="notification-counter"
          tabIndex={-1}
          className="text-sm font-medium"
        >
          {data.unread} ungelesen · {data.total}{" "}
          {query.filter === "unread" ? "in dieser Ansicht" : "insgesamt"}
        </p>
        <SegmentedNav
          label="Hinweise filtern"
          items={(["all", "unread"] as const).map((filter) => ({
            href: notificationHref({ filter, page: 0 }),
            label: filter === "all" ? "Alle Hinweise" : "Nur ungelesene",
            current: query.filter === filter,
          }))}
        />
        {!data.items.length ? (
          <Card className="gap-3">
            <h2 className="text-xl font-semibold">
              {query.page
                ? "Keine Hinweise auf dieser Seite"
                : query.filter === "unread"
                  ? "Keine ungelesenen Hinweise"
                  : "Noch keine Hinweise gespeichert"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {query.page
                ? "Gehe zur ersten Seite, um den aktuellen Stand zu sehen."
                : "Mit „Hinweise prüfen“ wertest du deine Angaben aus. Ohne passende Auslöser bleibt diese Liste leer."}
            </p>
            {query.page > 0 && (
              <TextLink
                href={notificationHref({ ...query, page: 0 })}
                className="self-start"
              >
                Zur ersten Seite
              </TextLink>
            )}
          </Card>
        ) : (
          <ul className="space-y-4">
            {data.items.map((item) => {
              const content = notificationContent(item);
              return (
                <li key={item.id}>
                  <article
                    aria-labelledby={`notice-${item.id}`}
                    className="space-y-3 rounded-lg border bg-card p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2
                        id={`notice-${item.id}`}
                        className="min-w-0 text-lg font-semibold break-words"
                      >
                        {content.title}
                      </h2>
                      <Badge tone={item.read_at ? "neutral" : "info"}>
                        {item.read_at ? "Gelesen" : "Ungelesen"}
                      </Badge>
                    </div>
                    <p className="text-sm break-words">{content.detail}</p>
                    <p className="text-xs text-muted-foreground">
                      Erstmals festgestellt:{" "}
                      {calendarStamp(item.created_at, item.time_zone)} ·{" "}
                      {item.time_zone}
                    </p>
                    <TextLink href={content.href}>
                      {item.kind === "review"
                        ? "Wochenrückblick öffnen"
                        : "Originaleintrag öffnen"}
                    </TextLink>
                    <NotificationForm
                      query={query}
                      item={{
                        id: item.id,
                        revision: item.revision,
                        read: item.read_at !== null,
                      }}
                    />
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          label="Hinweisseiten"
          page={query.page}
          count={data.total}
          pageSize={25}
          unit="Hinweise"
          href={(page) => notificationHref({ ...query, page })}
        />
        <p className="text-xs text-muted-foreground">
          Der Anlass bleibt mit seinem ursprünglichen Datenstand gespeichert.
          Originaleinträge können inzwischen geändert oder erledigt sein.
          Entfernst du einen Originaleintrag, verschwindet auch sein Hinweis.
          Das Öffnen eines Links markiert einen Hinweis nicht automatisch als
          gelesen.
        </p>
      </div>
    </NotificationResults>
  );
}
