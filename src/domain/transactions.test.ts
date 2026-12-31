import { describe, expect, it } from "vitest";
import {
  availableMinor,
  dateInZone,
  dateSchema,
  expenseInputSchema,
  moneySnapshotSchema,
  noFixedCostsNote,
} from "./transactions";

describe("transaction dates and exact month totals", () => {
  it.each(["2024-02-29", "2000-02-29", "2026-12-31", "2100-12-31"])(
    "accepts real calendar day %s",
    (value) => expect(dateSchema.safeParse(value).success).toBe(true),
  );
  it.each([
    "2026-02-29",
    "2100-02-29",
    "2026-04-31",
    "2026-01-00",
    "2026-13-01",
    "2026-9-01",
    "2026-09-01T00:00:00Z",
  ])("rejects invalid day %s", (value) =>
    expect(dateSchema.safeParse(value).success).toBe(false),
  );
  it("chooses the day in the profile zone across DST and year boundaries", () => {
    expect(dateInZone(new Date("2026-12-31T23:30:00Z"), "Europe/Berlin")).toBe(
      "2027-01-01",
    );
    expect(
      dateInZone(new Date("2026-12-31T23:30:00Z"), "America/New_York"),
    ).toBe("2026-12-31");
    expect(dateInZone(new Date("2026-03-29T22:30:00Z"), "Europe/Berlin")).toBe(
      "2026-03-30",
    );
  });
  it("validates categories and positive decimal amounts", () => {
    const input = {
      name: "Groceries",
      amount: "10,99",
      spent_on: "2026-09-01",
      category: "groceries",
    };
    expect(expenseInputSchema.parse(input).amount).toBe(1099);
    expect(
      expenseInputSchema.safeParse({ ...input, category: "arbitrary" }).success,
    ).toBe(false);
    expect(
      expenseInputSchema.safeParse({ ...input, amount: "0" }).success,
    ).toBe(false);
  });
  it("subtracts fixed, variable and planned savings exactly once, keeping negative results", () => {
    const totals = {
      income: 300000,
      variable: 1099,
      fixed: 90000,
      savings: 50000,
      income_count: 2,
      expense_count: 1,
    };
    expect(availableMinor(totals)).toBe(158901);
    expect(availableMinor({ ...totals, income: 10000 })).toBe(-131099);
    expect(() =>
      availableMinor({ ...totals, income: Number.MAX_SAFE_INTEGER + 1 }),
    ).toThrow();
  });
  it("matches the PRD example with 1,050 EUR available", () => {
    expect(
      availableMinor({
        income: 300000,
        variable: 45000,
        fixed: 120000,
        savings: 30000,
        income_count: 1,
        expense_count: 1,
      }),
    ).toBe(105000);
  });
});

describe("what Money says about 'Ich habe keine Fixkosten'", () => {
  const month = (fixed_known: boolean, fixed_stated?: boolean) => ({
    fixed_known,
    fixed_stated,
  });
  it("explains a zero that counts only through the statement", () =>
    expect(noFixedCostsNote(month(true, true), true, true)).toBe("stated"));
  it("says nothing when an entry makes the month known", () => {
    expect(noFixedCostsNote(month(true, false), true, true)).toBeNull();
    expect(noFixedCostsNote(month(true), false, true)).toBeNull();
  });
  it("offers the statement only from the start month and only without one", () => {
    expect(noFixedCostsNote(month(false), false, true)).toBe("offer");
    expect(noFixedCostsNote(month(false), false, false)).toBeNull();
  });
  it("says why a statement does not reach a month before the start month", () =>
    expect(noFixedCostsNote(month(false), true, false)).toBe("later"));
  it("reads an answer from a database function older than the app", () => {
    const snapshot = {
      incomes: [],
      expenses: [],
      fixed: [],
      budget: null,
      fixed_known: false,
      goal_count: 0,
      savings_plans: [],
      totals: {
        income: "0",
        variable: "0",
        fixed: "0",
        savings: "0",
        income_count: 0,
        expense_count: 0,
      },
    };
    expect(moneySnapshotSchema.parse(snapshot).fixed_stated).toBeUndefined();
    expect(
      moneySnapshotSchema.parse({ ...snapshot, fixed_stated: true })
        .fixed_stated,
    ).toBe(true);
  });
});
