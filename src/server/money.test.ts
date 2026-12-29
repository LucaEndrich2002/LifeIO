// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const row = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/server/identity", () => ({
  requireIdentity: async () => ({
    user: { id: "test-user" },
    supabase: {
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: row }) }),
      }),
    },
  }),
}));
import { requireMoneyAccount } from "./money";

const profile = { display_name: "Alex", time_zone: "Europe/Berlin" };
const pending = {
  completed_at: null,
  income_status: "pending",
  expenses_status: "pending",
  goal_status: "pending",
  tasks_status: "pending",
};

// Every sign-in opens Home, so this guard decides where new accounts land.
describe("requireMoneyAccount", () => {
  beforeEach(() => row.mockReset());

  it.each([
    ["an account without a profile", null, "/account"],
    [
      "a profile without a setup",
      { ...profile, onboarding: null },
      "/account/onboarding/income",
    ],
    [
      "a started setup",
      { ...profile, onboarding: { ...pending, income_status: "skipped" } },
      "/account/onboarding/expenses",
    ],
  ])("sends %s to its next step", async (_, data, to) => {
    row.mockResolvedValue({ data, error: null });
    await expect(requireMoneyAccount()).rejects.toThrow(
      new Error(`redirect:${to}`),
    );
  });

  it("lets a finished setup through", async () => {
    const onboarding = { ...pending, completed_at: "2026-09-01T00:00:00Z" };
    row.mockResolvedValue({ data: { ...profile, onboarding }, error: null });
    expect(await requireMoneyAccount()).toMatchObject({ onboarding, profile });
  });

  it("does not mistake a failed query for a new account", async () => {
    row.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    await expect(requireMoneyAccount()).rejects.toThrow("Account unavailable.");
  });
});
