import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { goalsFacts } from "../../../tests/ai-goals-fixture";

const config = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/server/money", () => ({
  requireMoneyAccount: async () => ({ supabase: {} }),
}));
vi.mock("@/server/ai-actions", () => ({ askAiGoals: vi.fn() }));
vi.mock("@/server/ai/provider", () => ({ aiConfig: config }));
vi.mock("@/server/ai/goals-data", () => ({
  loadAiGoals: async () => ({
    facts: { ...goalsFacts, total: 0, goals: [] },
    names: [],
    fingerprint: "c".repeat(64),
  }),
}));
import { AiGoalsScreen } from "./goals-screen";

beforeEach(() => config.mockReset());

it("promises no explanation to a person without goals while there is none", async () => {
  config.mockReturnValue(null);
  render(await AiGoalsScreen({}));
  const page = document.body;
  expect(
    screen.getByRole("heading", { name: "Noch keine Ziele erfasst" }),
  ).toBeVisible();
  expect(page).toHaveTextContent("Erklärungen von Life AI gibt es noch nicht.");
  expect(page).not.toHaveTextContent(/einordnen|Einordnung/);
});

it("offers the explanation once it exists", async () => {
  config.mockReturnValue({});
  render(await AiGoalsScreen({}));
  expect(document.body).toHaveTextContent("hier einordnen lassen");
  expect(document.body).not.toHaveTextContent("gibt es noch nicht");
});
