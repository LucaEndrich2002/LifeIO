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

  it.each([
    ["expense", "2026-12-24", "24.12.2026"],
    ["income", "2026-12", "Dezember 2026"],
  ] as const)(
    "writes the date of a deleted %s in German",
    (kind, date, text) => {
      render(
        <TransactionForm
          kind={kind}
          initial={{
            id: "00000000-0000-4000-8000-000000000001",
            revision: 0,
            operation: "delete",
            name: "Eintrag",
            amount: 8745,
            date,
            category: "groceries",
            returnMonth: "2026-12",
          }}
        />,
      );
      expect(screen.getByText(/87,45/)).toHaveTextContent(`87,45 € · ${text}`);
    },
  );
});
