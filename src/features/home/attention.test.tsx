import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { HomeGoal } from "@/domain/home";
import type { loadHome } from "@/server/home";
import { HomeAttention } from "./attention";
import { HomeGoals } from "./personal-goals";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const goal = (n: number, name: string, deadline: string | null): HomeGoal => ({
  id: id(n),
  kind: "personal",
  name,
  deadline,
  reached: false,
  milestone_total: 0,
  milestone_completed: 0,
  target_minor: null,
  balance: null,
  rates: [],
});
const home = (items: HomeGoal[], total: number, overdue: number) =>
  ({
    month: "2026-12",
    day: "2026-12-30",
    money: { budget: null, totals: {} },
    overdue: { items: [], total: 0 },
    goals: { items, total, overdue },
  }) as unknown as Awaited<ReturnType<typeof loadHome>>;

describe("Home hints about goals", () => {
  it("names the goal that is late", () => {
    render(
      <HomeAttention
        data={home(
          [
            goal(1, "Italienisch lernen", "2026-12-28"),
            goal(2, "Halbmarathon laufen", "2026-12-30"),
          ],
          2,
          1,
        )}
      />,
    );
    const hint = screen
      .getByText("1 offenes Ziel hat sein Zieldatum überschritten")
      .closest("li")!;
    expect(within(hint).getAllByRole("link")).toHaveLength(1);
    expect(
      within(hint).getByRole("link", {
        name: "Italienisch lernen · Zieldatum 28.12.2026",
      }),
    ).toHaveAttribute("href", `/account/goals/${id(1)}`);
  });

  it("leads to the first page of goals when not every late goal is shown", () => {
    render(<HomeAttention data={home([goal(2, "Später", null)], 7, 1)} />);
    expect(
      screen.getByRole("link", { name: "Alle Ziele ansehen" }),
    ).toHaveAttribute("href", "/account/home?month=2026-12#home-goals");
  });
});

describe("Home goals", () => {
  it("does not count milestones that do not exist", () => {
    render(
      <HomeGoals data={home([goal(1, "Sprache", null)], 1, 0)} page={0} />,
    );
    expect(screen.getByText(/Noch keine Meilensteine/)).toBeVisible();
    expect(screen.queryByText(/0 von 0/)).toBeNull();
  });

  it("counts one milestone in the singular", () => {
    const one = render(
      <HomeGoals
        data={home([{ ...goal(1, "Sprache", null), milestone_total: 1 }], 1, 0)}
        page={0}
      />,
    );
    expect(screen.getByText("0 von 1 Meilenstein erledigt")).toBeVisible();
    one.unmount();
    render(
      <HomeGoals
        data={home(
          [
            {
              ...goal(1, "Sprache", null),
              milestone_total: 2,
              milestone_completed: 1,
            },
          ],
          1,
          0,
        )}
        page={0}
      />,
    );
    expect(screen.getByText("1 von 2 Meilensteinen erledigt")).toBeVisible();
  });
});

it("does not promise a hint when there is none", () => {
  render(<HomeAttention data={home([], 0, 0)} />);
  expect(screen.getByRole("region")).toHaveAccessibleName(
    "Gerade keine Hinweise",
  );
});
