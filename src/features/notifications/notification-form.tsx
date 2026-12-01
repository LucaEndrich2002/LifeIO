"use client";
import { useActionState } from "react";
import {
  checkNotifications,
  changeNotificationRead,
} from "@/server/notification-actions";
import {
  notificationHref,
  type NotificationQuery,
} from "@/domain/notifications";
import type { FormState } from "@/features/auth/form-state";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";

export function NotificationForm({
  query,
  item,
}: {
  query: NotificationQuery;
  item?: { id: string; revision: number; read: boolean };
}) {
  const [state, action, pending] = useActionState(
    item ? changeNotificationRead : checkNotifications,
    { status: "idle" } as FormState,
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="filter" value={query.filter} />
      <input type="hidden" name="page" value={query.page} />
      {item && (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="revision" value={item.revision} />
          <input type="hidden" name="read" value={item.read ? "no" : "yes"} />
        </>
      )}
      <Button variant={item ? "secondary" : "primary"} disabled={pending}>
        {pending
          ? "Wird gespeichert …"
          : item
            ? item.read
              ? "Als ungelesen markieren"
              : "Als gelesen markieren"
            : "Hinweise prüfen"}
      </Button>
      {state.status === "error" ? (
        <FormAlert
          message={state.message}
          role="alert"
          tone="destructive"
          recoveryHref={notificationHref(query)}
          recoveryLabel="Aktuellen Stand neu laden"
        />
      ) : (
        <FormAlert message={state.message} role="status" tone="success" />
      )}
    </form>
  );
}
