import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { moneySnapshotSchema } from "@/domain/transactions";
import { BudgetCard } from "./budget-card";

const card = (variable: string) =>
  render(
    <BudgetCard
      month="2026-09"
      data={moneySnapshotSchema.parse({
        incomes: [],
        expenses: [],
        fixed: [],
        budget: {
          id: "00000000-0000-4000-8000-000000000001",
          name: "Monatsbudget",
          amount_minor: 50000,
          revision: 0,
          month: "2026-09",
        },
        fixed_known: false,
        goal_count: 0,
        savings_plans: [],
        totals: {
          income: "0",
          variable,
          fixed: "0",
          savings: "0",
          income_count: 0,
          expense_count: 0,
        },
      })}
    />,
  );
const progress = () =>
  screen.getByRole("progressbar", { name: "Monatsbudget ausgeschöpft" });

it("shows PRD example 3: 550 EUR spent on a 500 EUR budget", () => {
  card("55000");
  expect(screen.getByText("550,00 € von 500,00 € ausgegeben")).toBeVisible();
  expect(screen.getByTestId("budget-usage")).toHaveTextContent(
    /^110 % genutzt$/,
  );
  expect(screen.getByTestId("budget-remaining")).toHaveTextContent(
    /^−50,00 € verbleibend$/,
  );
  expect(screen.getByText("Budget überschritten")).toBeVisible();
  expect(progress()).toHaveAttribute("value", "100");
});

it("shows PRD example 2 without a warning: 450 EUR spent on a 500 EUR budget", () => {
  card("45000");
  expect(screen.getByText("450,00 € von 500,00 € ausgegeben")).toBeVisible();
  expect(screen.getByTestId("budget-usage")).toHaveTextContent(
    /^90 % genutzt$/,
  );
  expect(screen.getByTestId("budget-remaining")).toHaveTextContent(
    /^50,00 € verbleibend$/,
  );
  expect(screen.queryByText("Budget überschritten")).toBeNull();
  expect(progress()).toHaveAttribute("value", "90");
});
