import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const check = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/server/money", () => ({
  requireMoneyAccount: async () => ({
    profile: { time_zone: "Europe/Berlin" },
  }),
}));
vi.mock("@/server/notifications", () => ({
  loadNotifications: async () => ({ items: [], total: 0, unread: 0 }),
}));
vi.mock("@/server/notification-actions", () => ({
  checkNotifications: check,
  changeNotificationRead: vi.fn(),
}));
import { NotificationsScreen } from "./notifications-screen";
describe("NotificationsScreen", () => {
  it("meldet eine abgeschlossene Prüfung in genau einer Statuszeile", async () => {
    check.mockResolvedValue({
      status: "success",
      message:
        "Prüfung abgeschlossen. 4 neue Hinweise gespeichert. Bereits gelesene Hinweise bleiben gelesen.",
    });
    render(await NotificationsScreen({ search: {} }));
    expect(screen.getByText("0 ungelesen · 0 insgesamt")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hinweise prüfen" }));
    await screen.findByText(/4 neue Hinweise gespeichert/);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "4 neue Hinweise gespeichert",
    );
  });
});
