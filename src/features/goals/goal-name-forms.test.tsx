import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/personal-goal-actions", () => ({ savePersonalGoal: save }));
vi.mock("@/server/milestone-actions", () => ({ saveMilestone: save }));
import { MilestoneForm } from "./milestone-form";
import { PersonalGoalForm } from "./personal-goal-form";

const id = "00000000-0000-4000-8000-000000000001";
const created = { id, revision: 0, operation: "create" } as const;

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
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: /speichern$/ })),
    );
    expect(screen.getByLabelText(label)).toHaveFocus();
  });
});
