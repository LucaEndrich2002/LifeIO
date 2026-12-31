import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { weeklySnapshotSchema } from "@/domain/weekly-review";
import { ReviewDetails } from "./review-details";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const snapshot = (variable: string, count = 1) =>
  weeklySnapshotSchema.parse({
    version: 1,
    currency: "EUR",
    week_start: "2026-12-21",
    week_end: "2026-12-27",
    time_zone: "Europe/Berlin",
    range_start: "2026-12-20T23:00:00Z",
    range_end: "2026-12-27T23:00:00Z",
    expenses: {
      current_minor: "8745",
      current_count: count,
      previous_minor: "47690",
      previous_count: 2,
    },
    months: [
      {
        month: "2026-12",
        fixed_known: true,
        budget: {
          id: id(1),
          name: "Alltagsbudget",
          month: "2026-12-01",
          revision: 0,
          amount_minor: 50000,
        },
        totals: {
          income: "280050",
          variable,
          fixed: "98999",
          savings: "50000",
          income_count: 1,
          expense_count: 3,
        },
      },
    ],
    goals: {
      total: count,
      items: [
        {
          id: id(2),
          kind: "personal",
          name: "Italienisch lernen",
          balance: null,
          reached: false,
          deadline: "2026-12-28",
          target_minor: null,
          milestone_total: 2,
          milestone_completed: 1,
        },
      ],
      contributions_minor: "12500",
      contribution_count: count,
      milestones_completed: count,
      next_count: count,
      next_items: [
        { id: id(2), name: "Italienisch lernen", deadline: "2026-12-28" },
      ],
    },
    tasks: {
      open: count,
      undated: 0,
      due_by_end: count,
      next_due: count,
      completed: count,
      items: [
        {
          id: id(3),
          title: "Reise planen",
          due_on: "2026-12-27",
          priority: "high",
        },
      ],
    },
    events: { next_count: 0, items: [] },
  });

describe("ReviewDetails", () => {
  it("marks an exceeded budget, not one that is used up exactly", () => {
    const { unmount } = render(
      <ReviewDetails data={snapshot("56435")} today="2026-12-28" />,
    );
    expect(screen.getByText("Budget überschritten")).toBeVisible();
    unmount();
    render(<ReviewDetails data={snapshot("50000")} today="2026-12-28" />);
    expect(screen.queryByText("Budget überschritten")).toBeNull();
  });

  it("marks what was overdue on the day of the data, not what is due that day", () => {
    const data = snapshot("8745");
    const marks = (today: string, value = data) => {
      const { unmount } = render(<ReviewDetails data={value} today={today} />);
      const found = ["Überfällig", "Zieldatum überschritten"].filter((text) =>
        screen.queryByText(text),
      );
      unmount();
      return found;
    };
    // The task is due on 27.12., the goal on 28.12.
    expect(marks("2026-12-27")).toEqual([]);
    expect(marks("2026-12-28")).toEqual(["Überfällig"]);
    expect(marks("2026-12-29")).toEqual([
      "Überfällig",
      "Zieldatum überschritten",
    ]);
    const reached = structuredClone(data);
    reached.goals.items[0]!.reached = true;
    expect(marks("2026-12-29", reached)).toEqual(["Überfällig"]);
  });

  it("uses the singular for one", () => {
    const { container } = render(
      <ReviewDetails data={snapshot("8745")} today="2026-12-28" />,
    );
    const text = container.textContent;
    for (const part of [
      "Variable Ausgaben · 1 Eintrag",
      "1 zum Datenstand offene Aufgabe war bis zum Ende dieser Woche fällig.",
      "aus 1 nicht stornierten Einzahlung mit",
      "1 offene Aufgabe wird fällig",
      "1 offenes Ziel hat sein Zieldatum",
      "0 Termine",
      "1 Ziel ·",
    ])
      expect(text).toContain(part);
    expect(text).not.toMatch(
      /(^|\D)1 (Einträge|Ziele|offene Aufgaben|offene Ziele|Termine|erledigte Aufgaben|erledigte Meilensteine)/,
    );
  });

  it("counts milestones in the singular when there is one", () => {
    const data = snapshot("8745");
    const one = render(<ReviewDetails data={data} today="2026-12-28" />);
    expect(one.container.textContent).toContain(
      "1 von 2 Meilensteinen erledigt",
    );
    one.unmount();
    data.goals.items[0]!.milestone_total = 1;
    const { container } = render(
      <ReviewDetails data={data} today="2026-12-28" />,
    );
    expect(container.textContent).toContain("1 von 1 Meilenstein erledigt");
  });

  it("keeps the plural for several", () => {
    const { container } = render(
      <ReviewDetails data={snapshot("8745", 2)} today="2026-12-28" />,
    );
    for (const part of [
      "Variable Ausgaben · 2 Einträge",
      "2 zum Datenstand offene Aufgaben waren bis",
      "2 offene Aufgaben werden fällig",
      "2 offene Ziele haben ihr Zieldatum",
    ])
      expect(container.textContent).toContain(part);
  });
});
