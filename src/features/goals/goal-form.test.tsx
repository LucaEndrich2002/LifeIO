import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/goal-actions", () => ({ saveGoal: vi.fn() }));
import { GoalForm, type GoalInitial } from "./goal-form";

const initial: GoalInitial = {
  id: "00000000-0000-4000-8000-000000000001",
  entry_id: "00000000-0000-4000-8000-000000000002",
  revision: 0,
  operation: "contribute",
  name: "Notgroschen",
  target: "10000,00",
  opening: "3500,00",
  monthly: "500,00",
  month: "2026-12",
  deadline: "",
  amount: "",
  date: "2026-12-26",
  note: "",
};

describe("GoalForm", () => {
  it("explains only the fields it shows", () => {
    const { unmount } = render(<GoalForm initial={initial} />);
    expect(screen.queryByText(/Sparrate dürfen 0 sein/)).toBeNull();
    unmount();
    render(<GoalForm initial={{ ...initial, operation: "update" }} />);
    expect(screen.getByText(/Sparrate dürfen 0 sein/)).toBeVisible();
  });

  it("writes the date of a cancelled deposit in German", () => {
    render(
      <GoalForm
        initial={{ ...initial, operation: "cancel", cancelledAmount: 12500 }}
      />,
    );
    expect(screen.getByText(/125,00/)).toHaveTextContent(
      "125,00 € · 26.12.2026",
    );
  });
});
