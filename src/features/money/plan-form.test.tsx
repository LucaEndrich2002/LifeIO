import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/plan-actions", () => ({ savePlan: save }));
import { PlanForm, type PlanInitial } from "./plan-form";

const initial: PlanInitial = {
  id: "11111111-1111-4111-8111-111111111111",
  new_id: "22222222-2222-4222-8222-222222222222",
  revision: 0,
  operation: "remove",
  name: "Internet",
  amount: 500000,
  month: "2026-12",
  start_month: "2026-12",
  end_month: "",
  return_month: "2026-12",
};

describe("PlanForm beim Entfernen", () => {
  it("verlangt nur eine Bestätigung und fragt keine Werte ab", () => {
    render(<PlanForm kind="fixed" initial={initial} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByLabelText(/Monat/)).toBeNull();
    expect(
      screen.getByRole("checkbox", {
        name: "Diesen Eintrag endgültig entfernen",
      }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("button", { name: "Fixkosten entfernen" }),
    ).toBeEnabled();
    expect(screen.getByText(/zählt dann in keinem Monat mehr/)).toBeVisible();
    expect(screen.queryByText(/vorherige Fassung/)).toBeNull();
  });

  it("nennt die Fassung, die nach dem Entfernen einer Änderung wieder gilt", () => {
    const { rerender } = render(
      <PlanForm
        kind="fixed"
        initial={{ ...initial, previous_amount: 90000 }}
      />,
    );
    expect(
      screen.getByText(/vorherige Fassung mit 900,00 € gilt dann wieder/),
    ).toHaveTextContent("ohne Endmonat");
    rerender(
      <PlanForm
        kind="fixed"
        initial={{ ...initial, previous_amount: 90000, end_month: "2027-03" }}
      />,
    );
    expect(screen.getByText(/vorherige Fassung/)).toHaveTextContent(
      "bis einschließlich März 2027",
    );
  });
});

describe("PlanForm beim Ändern", () => {
  it("sagt, wie sich ein falscher erster Monat berichtigen lässt, solange das geht", () => {
    const change = { ...initial, operation: "change" as const };
    const { rerender } = render(<PlanForm kind="fixed" initial={change} />);
    expect(screen.queryByText(/lege ihn neu an/)).toBeNull();
    rerender(
      <PlanForm kind="fixed" initial={{ ...change, removable: true }} />,
    );
    expect(screen.getByText(/lege ihn neu an/)).toBeVisible();
  });

  // Removing a later version brings the previous one back; a new entry beside
  // it would count the cost twice.
  it("lässt bei einer späteren Fassung die vorherige neu ändern", () => {
    const change = {
      ...initial,
      operation: "change" as const,
      removable: true,
      previous_amount: 90000,
      previous_start: "2026-09",
    };
    const { rerender } = render(<PlanForm kind="fixed" initial={change} />);
    expect(screen.queryByText(/lege ihn neu an/)).toBeNull();
    expect(screen.getByText(/entferne diese Fassung/)).toHaveTextContent(
      /Dann gilt wieder die vorherige mit 900,00 €\. Sie lässt sich ab Oktober 2026 ändern\.$/,
    );
    // It takes over the last month, too.
    rerender(
      <PlanForm kind="fixed" initial={{ ...change, end_month: "2027-02" }} />,
    );
    expect(screen.getByText(/entferne diese Fassung/)).toHaveTextContent(
      /Sie lässt sich ab Oktober 2026 bis Februar 2027 ändern\. Für später lege bei ihr zuerst einen späteren Endmonat fest\.$/,
    );
  });
});

describe("PlanForm nach einem Konflikt", () => {
  it("führt zum Monat, der schon ein Budget hat", async () => {
    save.mockResolvedValue({ status: "error", message: "Bereits angelegt." });
    render(
      <PlanForm
        kind="budget"
        initial={{ ...initial, operation: "create", name: "Alltag" }}
      />,
    );
    fireEvent.change(screen.getByLabelText("Budgetmonat"), {
      target: { value: "2027-01" },
    });
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Budget speichern" })),
    );
    expect(
      screen.getByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toHaveAttribute("href", "/account/money?month=2027-01#budget");
  });

  it("bietet für neue Fixkosten keinen gespeicherten Stand an", async () => {
    save.mockResolvedValue({ status: "error", message: "Nicht möglich." });
    render(
      <PlanForm kind="fixed" initial={{ ...initial, operation: "create" }} />,
    );
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Fixkosten speichern" }),
      ),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Nicht möglich.");
    expect(
      screen.queryByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toBeNull();
  });
});
