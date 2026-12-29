import { expect, test } from "@playwright/test";
import { expectAccessible } from "../accessibility";
import { createEvent } from "../supabase/calendar-fixtures";
import { removeFixture } from "../supabase/fixtures";
import {
  createLinkBudget,
  createLinkGoal,
  financialLinkGoal,
} from "../supabase/link-fixtures";
import { createPlanFixture } from "../supabase/plan-fixtures";
import { createTask } from "../supabase/task-fixtures";
import { onboardingSteps } from "../../src/domain/onboarding";
import { dateInZone } from "../../src/domain/transactions";

type Account = Awaited<ReturnType<typeof createPlanFixture>>;

test("sign-in, registration and code pages have no detectable WCAG A/AA violations", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const mode of [
    "login",
    "signup",
    "confirm",
    "recover",
    "recovery",
    "resend",
  ])
    await expectAccessible(page, `/auth/${mode}`);
});

const areas: [string, (user: Account) => Promise<string[]>][] = [
  [
    "home and account",
    async (user) => {
      await createTask(user, "Überfällige Aufgabe", "2026-01-01");
      return [
        "/account",
        "/account/password",
        "/account/home",
        "/account/review",
        "/account/notifications",
      ];
    },
  ],
  [
    "money and goals",
    async (user) => {
      const budget = await createLinkBudget(user);
      const personal = await createLinkGoal(user);
      return [
        "/account/money?month=2026-09",
        "/account/money/fixed?month=2026-09",
        `/account/money/budget/${budget}/goals`,
        "/account/goals",
        `/account/goals/${await financialLinkGoal(user)}`,
        `/account/goals/${personal}`,
        `/account/goals/${personal}/plan`,
      ];
    },
  ],
  [
    "plan and AI",
    async (user) => {
      const task = await createTask(user, "Reise planen", "2026-09-28", "high");
      const event = await createEvent(user, "Beratung");
      // The AI view always shows the current week.
      await createTask(
        user,
        "Heute fällig",
        dateInZone(new Date(), "Europe/Berlin"),
      );
      return [
        "/account/plan?view=day&status=open&day=2026-09-28",
        `/account/plan/${task}`,
        "/account/plan/calendar?view=day&day=2026-09-28",
        `/account/plan/calendar/${event}`,
        "/account/ai",
        "/account/ai/plan",
        "/account/ai/goals",
      ];
    },
  ],
  [
    "onboarding",
    async (user) => {
      // Every step stays reachable until the review is confirmed.
      for (const [revision, step] of (
        ["income", "expenses", "goal", "tasks"] as const
      ).entries()) {
        const { error } = await user.client.rpc("save_onboarding_step", {
          p_step: step,
          p_payload: {
            decision: "skipped",
            ...(step === "income" && { month: "2026-09" }),
          },
          p_revision: revision,
        });
        if (error) throw new Error(`Could not skip ${step}.`);
      }
      return onboardingSteps.map((step) => `/account/onboarding/${step}`);
    },
  ],
];

for (const [area, prepare] of areas) {
  test(`private pages have no detectable WCAG A/AA violations: ${area}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const user = await createPlanFixture({ complete: area !== "onboarding" });
    try {
      const paths = await prepare(user);
      await page.goto("/auth/login");
      await page.getByLabel("E-Mail-Adresse").fill(user.email);
      await page.getByLabel("Passwort", { exact: true }).fill(user.password);
      await page.getByRole("button", { name: "Anmelden", exact: true }).click();
      await expect(page).toHaveURL(
        area === "onboarding" ? "/account/onboarding/review" : "/account/home",
      );
      for (const path of paths) await expectAccessible(page, path);
    } finally {
      await removeFixture(user.id);
    }
  });
}
