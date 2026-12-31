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

  // After a removal that did arrive, the entry page would be the 404 page.
  it("sends a failed removal back to the month", async () => {
    save.mockResolvedValue({ status: "error", message: "Fehler." });
    render(
      <TransactionForm
        kind="expense"
        initial={{
          id: "00000000-0000-4000-8000-000000000001",
          revision: 0,
          operation: "delete",
          name: "Wocheneinkauf",
          amount: 4250,
          date: "2026-12-27",
          category: "Lebensmittel",
          returnMonth: "2026-12",
        }}
      />,
    );
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Jetzt löschen" })),
    );
    expect(
      screen.getByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toHaveAttribute("href", "/account/money?month=2026-12");
  });

  // The mounted form keeps its id, so the second save repeats the first one.
  it("keeps the entry in the form when the save gets no answer", async () => {
    save.mockRejectedValueOnce(new TypeError("Load failed"));
    render(
      <TransactionForm
        kind="expense"
        initial={{
          id: "00000000-0000-4000-8000-000000000001",
          revision: 0,
          operation: "create",
          name: "",
          amount: null,
          date: "2026-12-27",
          category: "groceries",
          returnMonth: "2026-12",
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText("Bezeichnung"), {
      target: { value: "Bäcker" },
    });
    const button = () =>
      screen.getByRole("button", { name: "Eintrag speichern" });
    await act(async () => fireEvent.click(button()));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Das Speichern wurde nicht bestätigt",
    );
    expect(screen.getByLabelText("Bezeichnung")).toHaveValue("Bäcker");
    expect(button()).toBeEnabled();
    save.mockResolvedValueOnce({ status: "success" });
    await act(async () => fireEvent.click(button()));
    expect(
      save.mock.calls.map(([, , form]) => [form.get("id"), form.get("name")]),
    ).toEqual(
      Array(2).fill(["00000000-0000-4000-8000-000000000001", "Bäcker"]),
    );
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
