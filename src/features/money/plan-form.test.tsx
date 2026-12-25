import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/plan-actions", () => ({ savePlan: vi.fn() }));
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
