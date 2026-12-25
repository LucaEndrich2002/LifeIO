import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const check = vi.hoisted(() => vi.fn());
const change = vi.hoisted(() => vi.fn());
const load = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/server/money", () => ({
  requireMoneyAccount: async () => ({
    profile: { time_zone: "Europe/Berlin" },
  }),
}));
vi.mock("@/server/notifications", () => ({ loadNotifications: load }));
vi.mock("@/server/notification-actions", () => ({
  checkNotifications: check,
  changeNotificationRead: change,
}));
import { NotificationsScreen } from "./notifications-screen";

const read = {
  status: "success",
  message: "Hinweis als gelesen markiert.",
};
const unread = {
  status: "success",
  message: "Hinweis als ungelesen markiert.",
};
const conflict = {
  status: "error",
  message:
    "Der Lesestatus wurde inzwischen geändert. Bitte lade den aktuellen Stand neu.",
};
function notice(name: string, revision = 0) {
  return {
    id: `id-${name}`,
    kind: "task",
    task_id: `task-${name}`,
    context: { name, due_on: "2026-01-01" },
    created_at: "2026-01-02T08:00:00+00:00",
    time_zone: "Europe/Berlin",
    // Every accepted change raises the revision, starting unread at 0.
    read_at: revision % 2 ? "2026-01-02T09:00:00+00:00" : null,
    revision,
  };
}
async function view(
  items: ReturnType<typeof notice>[],
  search: { filter?: string } = {},
) {
  load.mockResolvedValue({
    items,
    total: items.length,
    unread: items.filter((item) => !item.read_at).length,
  });
  return NotificationsScreen({ search });
}
function card(name: string) {
  return within(screen.getByText(new RegExp(name)).closest("article")!);
}
function values(name: string) {
  const form = card(name).getByRole("button").closest("form")!;
  return Object.fromEntries(new FormData(form));
}
function deferred() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise((done) => (resolve = done));
  return { promise, resolve };
}

describe("NotificationsScreen", () => {
  beforeEach(() => {
    check.mockReset();
    change.mockReset();
  });
  it("meldet eine abgeschlossene Prüfung in genau einer Statuszeile", async () => {
    check.mockResolvedValue({
      status: "success",
      message:
        "Prüfung abgeschlossen. 4 neue Hinweise gespeichert. Bereits gelesene Hinweise bleiben gelesen.",
    });
    render(await view([]));
    expect(screen.getByText("0 ungelesen · 0 insgesamt")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hinweise prüfen" }));
    await screen.findByText(/4 neue Hinweise gespeichert/);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "4 neue Hinweise gespeichert",
    );
  });

  it("hält den Fokus beim Umschalten und sendet währenddessen keine zweite Anfrage", async () => {
    const request = deferred();
    change.mockReturnValue(request.promise);
    const { rerender } = render(await view([notice("Alpha"), notice("Beta")]));
    const toggle = card("Alpha").getByRole("button");
    expect(values("Alpha")).toMatchObject({ revision: "0", read: "yes" });

    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent("Wird gespeichert …");
    // jsdom keeps the focus on disabled buttons, browsers do not.
    expect(toggle).toBeEnabled();
    expect(toggle).toHaveAttribute("aria-disabled", "true");
    expect(toggle).toHaveFocus();
    fireEvent.click(toggle);

    const next = await view([notice("Alpha", 1), notice("Beta")]);
    await act(async () => {
      request.resolve(read);
      rerender(next);
    });
    expect(change).toHaveBeenCalledTimes(1);
    expect(
      card("Alpha").getByRole("button", { name: "Als ungelesen markieren" }),
    ).toBe(toggle);
    expect(toggle).toHaveFocus();
    expect(values("Alpha")).toMatchObject({ revision: "1", read: "no" });
    expect(screen.getByRole("status")).toHaveTextContent(read.message);
  });

  it("zeigt immer nur die letzte Meldung von Prüfung und Umschalten", async () => {
    check.mockResolvedValue({
      status: "success",
      message: "Prüfung abgeschlossen.",
    });
    change
      .mockResolvedValueOnce(read)
      .mockResolvedValueOnce(read)
      .mockResolvedValueOnce(unread);
    const { rerender } = render(await view([notice("Alpha"), notice("Beta")]));
    const press = async (button: HTMLElement) => {
      await act(async () => {
        fireEvent.click(button);
      });
    };
    const checkButton = screen.getByRole("button", { name: "Hinweise prüfen" });
    // Screen readers announce changes inside a region that already exists.
    const region = checkButton.closest("form")!.querySelector("[aria-live]")!;
    expect(region).toBeEmptyDOMElement();

    await press(checkButton);
    expect(region).toContainElement(screen.getByRole("status"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Prüfung abgeschlossen.",
    );
    await press(card("Alpha").getByRole("button"));
    const first = screen.getByRole("status");
    expect(first).toHaveTextContent(read.message);
    await press(card("Beta").getByRole("button"));
    // The same text arrives as a new element, a change inside the region.
    expect(screen.getByRole("status")).toHaveTextContent(read.message);
    expect(screen.getByRole("status")).not.toBe(first);
    expect(region).toContainElement(screen.getByRole("status"));
    rerender(await view([notice("Alpha", 1), notice("Beta", 1)]));
    await press(card("Alpha").getByRole("button"));
    expect(screen.getByRole("status")).toHaveTextContent(unread.message);
    await press(checkButton);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Prüfung abgeschlossen.",
    );
  });

  it("setzt den Fokus auf die Zählerzeile, wenn der Hinweis die Ansicht verlässt", async () => {
    const request = deferred();
    change.mockReturnValue(request.promise);
    const search = { filter: "unread" };
    const { rerender } = render(await view([notice("Alpha")], search));
    const counter = screen.getByText("1 ungelesen · 1 in dieser Ansicht");
    expect(counter).toHaveAttribute("tabindex", "-1");
    expect(counter).not.toHaveAttribute("role");

    fireEvent.click(card("Alpha").getByRole("button"));
    const next = await view([], search);
    await act(async () => {
      rerender(next);
      request.resolve(read);
    });
    expect(screen.queryByRole("article")).toBeNull();
    expect(counter).toHaveTextContent("0 ungelesen · 0 in dieser Ansicht");
    expect(counter).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(read.message);
  });

  it.each([
    ["Alpha", ["Beta", "Gamma"], "Beta"],
    ["Beta", ["Alpha", "Gamma"], "Gamma"],
    ["Gamma", ["Alpha", "Beta"], "Beta"],
  ])(
    "setzt den Fokus nach %s ohne Scrollen auf den benachbarten Hinweis",
    async (removed, rest, expected) => {
      const request = deferred();
      change.mockReturnValue(request.promise);
      const search = { filter: "unread" };
      const all = ["Alpha", "Beta", "Gamma"].map((name) => notice(name));
      const { rerender } = render(await view(all, search));
      fireEvent.click(card(removed).getByRole("button"));
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      const next = await view(
        rest.map((name) => notice(name)),
        search,
      );
      await act(async () => {
        rerender(next);
        request.resolve(read);
      });
      expect(card(expected).getByRole("button")).toHaveFocus();
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      focus.mockRestore();
    },
  );

  it("setzt den Fokus auf die Zählerzeile, wenn alle Hinweise zugleich verschwinden", async () => {
    const request = deferred();
    change.mockReturnValue(request.promise);
    const search = { filter: "unread" };
    const { rerender } = render(
      await view([notice("Alpha"), notice("Beta")], search),
    );
    // The neighbor was read in another tab and leaves in the same update.
    fireEvent.click(card("Beta").getByRole("button"));
    const next = await view([], search);
    await act(async () => {
      rerender(next);
      request.resolve(read);
    });
    expect(screen.getByText("0 ungelesen · 0 in dieser Ansicht")).toHaveFocus();
  });

  it("lässt den Fokus in Ruhe, wenn er beim Verschwinden schon woanders ist", async () => {
    const request = deferred();
    change.mockReturnValue(request.promise);
    const search = { filter: "unread" };
    const { rerender } = render(await view([notice("Alpha")], search));
    fireEvent.click(card("Alpha").getByRole("button"));
    const elsewhere = screen.getByRole("link", { name: "Alle Hinweise" });
    elsewhere.focus();
    const next = await view([], search);
    await act(async () => {
      rerender(next);
      request.resolve(read);
    });
    expect(elsewhere).toHaveFocus();
  });

  it("holt den Fokus nicht zurück, wenn beim Verschwinden nichts fokussiert ist", async () => {
    const request = deferred();
    change.mockReturnValue(request.promise);
    const search = { filter: "unread" };
    const { rerender } = render(await view([notice("Alpha")], search));
    const toggle = card("Alpha").getByRole("button");
    fireEvent.click(toggle);
    toggle.blur();
    const next = await view([], search);
    await act(async () => {
      rerender(next);
      request.resolve(read);
    });
    expect(document.body).toHaveFocus();
  });

  it("zeigt Fehler am betroffenen Hinweis, bis er umgeschaltet oder neu geladen ist", async () => {
    change.mockResolvedValue(conflict);
    const { rerender } = render(await view([notice("Alpha"), notice("Beta")]));
    const fail = async () => {
      await act(async () => {
        fireEvent.click(card("Alpha").getByRole("button"));
      });
      expect(card("Alpha").getByRole("alert")).toHaveTextContent(
        "inzwischen geändert",
      );
    };

    await fail();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.queryByRole("status")).toBeNull();
    expect(card("Alpha").getByRole("button")).toHaveFocus();
    expect(
      card("Alpha").getByRole("link", { name: "Aktuellen Stand neu laden" }),
    ).toHaveAttribute("href", "/account/notifications?filter=all&page=0");

    // Another action refreshed the list, so the conflict is resolved.
    rerender(await view([notice("Alpha", 2), notice("Beta")]));
    expect(screen.queryByRole("alert")).toBeNull();

    await fail();
    // A repeated error is a new element, so it is announced again.
    const first = card("Alpha").getByRole("alert");
    await fail();
    expect(card("Alpha").getByRole("alert")).not.toBe(first);
    change.mockResolvedValue(read);
    await act(async () => {
      fireEvent.click(card("Alpha").getByRole("button"));
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(read.message);
  });
});
