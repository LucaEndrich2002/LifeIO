"use client";
import {
  createContext,
  useActionState,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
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

type Latest = (FormState & { count: number }) | undefined;
const LatestResult = createContext<[Latest, Dispatch<SetStateAction<Latest>>]>([
  undefined,
  () => {},
]);

// Holds the newest result of all forms for the one status line of the page.
export function NotificationResults({ children }: { children: ReactNode }) {
  const latest = useState<Latest>();
  return <LatestResult value={latest}>{children}</LatestResult>;
}

export function NotificationForm({
  query,
  item,
}: {
  query: NotificationQuery;
  item?: { id: string; revision: number; read: boolean };
}) {
  const [latest, setLatest] = useContext(LatestResult);
  const button = useRef<HTMLButtonElement>(null);
  const submit: (
    previous: FormState,
    form: FormData,
  ) => Promise<FormState & { revision?: number }> = item
    ? changeNotificationRead
    : checkNotifications;
  const [state, action, pending] = useActionState(
    // The server renders the plain action, so the form also submits before
    // hydration. The browser reports the result from here because a toggled
    // item can leave the view before its own state arrives.
    typeof window === "undefined"
      ? submit
      : async (previous: FormState, form: FormData) => {
          const result = await submit(previous, form);
          setLatest((last) => ({ ...result, count: (last?.count ?? 0) + 1 }));
          return { ...result, revision: item?.revision };
        },
    { status: "idle" },
  );
  useLayoutEffect(() => {
    const node = button.current;
    // Runs while the removed button is still in the document and focused. The
    // neighbor takes its place, so the page must not scroll.
    return () => {
      if (document.activeElement !== node) return;
      const entry = node?.closest("li");
      const target =
        (
          entry?.nextElementSibling ?? entry?.previousElementSibling
        )?.querySelector("button") ??
        document.getElementById("notification-counter");
      target?.focus({ preventScroll: true });
      // The neighbor may leave in the same update, with the whole list.
      queueMicrotask(() => {
        if (!target?.isConnected)
          document
            .getElementById("notification-counter")
            ?.focus({ preventScroll: true });
      });
    };
  }, []);
  // A refreshed revision settles an earlier error of this item.
  // Hidden while pending, so a repeated error is announced again.
  const failed =
    !pending &&
    state.status === "error" &&
    (state.revision ?? item?.revision) === item?.revision;
  // Only a form submitted before hydration has a state without `latest`.
  const shown = latest ?? state;
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}
      className="space-y-3"
    >
      <input type="hidden" name="filter" value={query.filter} />
      <input type="hidden" name="page" value={query.page} />
      {item && (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="revision" value={item.revision} />
          <input type="hidden" name="read" value={item.read ? "no" : "yes"} />
        </>
      )}
      {/* `disabled` would drop the focus; Safari does not focus on click. */}
      <Button
        ref={button}
        variant={item ? "secondary" : "primary"}
        aria-disabled={pending}
        onClick={(event) => event.currentTarget.focus()}
        className="aria-disabled:opacity-60"
      >
        {pending
          ? "Wird gespeichert …"
          : item
            ? item.read
              ? "Als ungelesen markieren"
              : "Als gelesen markieren"
            : "Hinweise prüfen"}
      </Button>
      {failed && (
        <FormAlert
          message={state.message}
          role="alert"
          tone="destructive"
          recoveryHref={notificationHref(query)}
          recoveryLabel="Aktuellen Stand neu laden"
        />
      )}
      {!item && (
        // Always mounted: screen readers announce changes inside an existing
        // region. The key makes a repeated text a change, too.
        <div aria-live="polite">
          {shown.status === "success" && (
            <FormAlert
              key={latest?.count}
              message={shown.message}
              role="status"
              tone="success"
            />
          )}
        </div>
      )}
    </form>
  );
}
