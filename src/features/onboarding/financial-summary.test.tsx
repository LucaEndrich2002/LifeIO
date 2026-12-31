import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { OnboardingData } from "@/server/onboarding";
import { FinancialSummary } from "./financial-summary";

const summary = (state: Partial<NonNullable<OnboardingData["state"]>>) =>
  render(
    <FinancialSummary
      data={
        {
          state: {
            month: "2026-09-01",
            income_status: "saved",
            expenses_status: "skipped",
            no_fixed_costs_at: null,
            ...state,
          },
          income: { name: "Gehalt", amount_minor: 280000 },
          expenses: [],
          goal: null,
          tasks: [],
        } as unknown as OnboardingData
      }
    />,
  );
const row = (term: string) =>
  screen.getByText(term, { selector: "dt" }).nextElementSibling;

describe("FinancialSummary without fixed-cost entries", () => {
  it("counts 'I have no fixed costs' as a known zero and says so", () => {
    summary({
      expenses_status: "saved",
      no_fixed_costs_at: "2026-12-31T08:00:00+00:00",
    });
    expect(row("Monatliche Fixkosten")).toHaveTextContent("0,00 €");
    expect(row("Verbleibend vor variablen Ausgaben")).toHaveTextContent(
      "2.800,00 €",
    );
    expect(
      screen.getByText(/Du hast angegeben, dass du keine Fixkosten hast\./),
    ).toHaveTextContent("ab September 2026");
  });

  it("leaves a skipped step unknown", () => {
    summary({});
    expect(row("Monatliche Fixkosten")).toHaveTextContent("Nicht angegeben");
    expect(row("Verbleibend vor variablen Ausgaben")).toHaveTextContent(
      "Noch unvollständig",
    );
    expect(screen.queryByText(/keine Fixkosten hast/)).toBeNull();
  });
});
