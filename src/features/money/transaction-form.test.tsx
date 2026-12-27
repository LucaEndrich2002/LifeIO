import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/money-actions", () => ({ saveTransaction: save }));
import { TransactionForm } from "./transaction-form";

describe("TransactionForm", () => {
  it.each([
    ["not for a wrong field", { amount: "Bitte gib einen Betrag ein." }, 0],
    ["after a conflict", undefined, 1],
  ])("offers the saved state %s", async (_case, errors, links) => {
    save.mockResolvedValue({ status: "error", message: "Fehler.", errors });
    render(
      <TransactionForm
        kind="expense"
        initial={{
          id: "00000000-0000-4000-8000-000000000001",
          revision: 0,
          operation: "update",
          name: "Wocheneinkauf",
          amount: 4250,
          date: "2026-12-27",
          category: "Lebensmittel",
          returnMonth: "2026-12",
        }}
      />,
    );
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Eintrag speichern" }),
      ),
    );
    expect(screen.getByRole("alert")).toBeVisible();
    expect(
      screen.queryAllByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toHaveLength(links);
  });
});
