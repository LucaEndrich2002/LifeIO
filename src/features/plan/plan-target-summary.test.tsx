import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlanTargetSummary } from "./plan-target-summary";

const show = (due_on: string | null, completed_at: string | null = null) =>
  render(
    <PlanTargetSummary
      zone="Europe/Berlin"
      target={{
        kind: "task",
        item: {
          id: "00000000-0000-4000-8000-000000000001",
          title: "Reise planen",
          priority: "high",
          due_on,
          completed_at,
          revision: 0,
        },
      }}
    />,
  );

describe("PlanTargetSummary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Already 30 December in Berlin.
    vi.setSystemTime("2026-12-29T23:30:00Z");
  });
  afterEach(() => vi.useRealTimers());

  it("marks an open task from yesterday as overdue", () => {
    show("2026-12-29");
    expect(screen.getByText("Überfällig")).toBeVisible();
  });

  it.each([
    ["due today", "2026-12-30", null],
    ["completed", "2026-12-29", "2026-12-29T10:00:00Z"],
    ["without a date", null, null],
  ])("does not mark a task %s", (_case, due, completed) => {
    show(due, completed);
    expect(screen.queryByText("Überfällig")).toBeNull();
  });
});
