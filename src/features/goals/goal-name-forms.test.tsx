import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/personal-goal-actions", () => ({ savePersonalGoal: save }));
vi.mock("@/server/milestone-actions", () => ({ saveMilestone: save }));
vi.mock("@/server/goal-actions", () => ({ saveGoal: save }));
import { GoalForm, type GoalInitial } from "./goal-form";
import { MilestoneForm } from "./milestone-form";
import { PersonalGoalForm } from "./personal-goal-form";

const id = "00000000-0000-4000-8000-000000000001";
const created = { id, revision: 0, operation: "create" } as const;

const savings: GoalInitial = {
  ...created,
  entry_id: id,
  name: "",
  target: "",
  opening: "",
  monthly: "200,00",
  month: "2027-02",
  startedMonth: "2026-09-01",
  deadline: "",
  amount: "",
  date: "",
  note: "",
};
const submit = () =>
  act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /speichern$/ })),
  );

// Nothing is saved yet, and leaving the form would drop the input.
describe("a new entry that could not be saved", () => {
  it.each([
    [
      "personal goal",
      <PersonalGoalForm
        key="goal"
        initial={{ ...created, name: "", deadline: "" }}
      />,
    ],
    [
      "milestone",
      <MilestoneForm
        key="milestone"
        initial={{ ...created, goal_id: id, return_page: 0, title: "" }}
      />,
    ],
    ["savings goal", <GoalForm key="savings" initial={savings} />],
  ])("offers no saved state (%s)", async (_name, form) => {
    save.mockResolvedValue({ status: "error", message: "Nicht möglich." });
    render(form);
    await submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Nicht möglich.");
    expect(
      screen.queryByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toBeNull();
  });
});

describe("the hint on a savings rate", () => {
  it("explains a move only while a rate is planned", () => {
    const move = /verschiebt den Beginn der geplanten Rate/;
    const { unmount } = render(
      <GoalForm initial={{ ...savings, operation: "update" }} />,
    );
    expect(screen.getByText(move)).toBeVisible();
    unmount();
    render(
      <GoalForm
        initial={{ ...savings, operation: "update", month: "2026-09" }}
      />,
    );
    expect(screen.queryByText(move)).toBeNull();
  });
});

describe("goal forms with an empty name", () => {
  it.each([
    [
      "Name des Ziels",
      "name",
      <PersonalGoalForm
        key="goal"
        initial={{ ...created, name: "", deadline: "" }}
      />,
    ],
    [
      "Name des Meilensteins",
      "title",
      <MilestoneForm
        key="milestone"
        initial={{ ...created, goal_id: id, return_page: 0, title: "" }}
      />,
    ],
  ])("put the cursor into „%s“", async (label, field, form) => {
    save.mockResolvedValue({
      status: "error",
      message: "Bitte prüfe den Namen.",
      errors: { [field]: "Bitte gib einen Namen ein." },
    });
    render(form);
    await submit();
    expect(screen.getByLabelText(label)).toHaveFocus();
  });
});
