import { describe, expect, it, vi } from "vitest";
import { onboardingSteps } from "@/domain/onboarding";

vi.mock("@/features/auth/auth-screen", () => ({ AuthScreen: vi.fn() }));
vi.mock("@/features/onboarding/onboarding-screen", () => ({
  OnboardingScreen: vi.fn(),
}));
vi.mock("@/features/goals/goal-screen", () => ({ GoalScreen: vi.fn() }));
import * as goal from "./account/goals/[id]/page";
import * as onboarding from "./account/onboarding/[step]/page";
import * as auth from "./auth/[mode]/page";

// Next.js reads a page change out only if the title changes.
describe("page titles", () => {
  it("differ for every sign-in page and setup step", async () => {
    const titles = await Promise.all([
      ...["login", "signup", "confirm", "recover", "recovery", "resend"].map(
        (mode) => auth.generateMetadata({ params: Promise.resolve({ mode }) }),
      ),
      ...onboardingSteps.map((step) =>
        onboarding.generateMetadata({ params: Promise.resolve({ step }) }),
      ),
    ]);
    expect(titles.every(({ title }) => title)).toBe(true);
    expect(new Set(titles.map(({ title }) => title)).size).toBe(titles.length);
  });

  // Saving a deposit leads from the form back to the goal, on the same path.
  it("differ between a goal and its forms", async () => {
    const title = async (id: string, query: object) =>
      (
        await goal.generateMetadata({
          params: Promise.resolve({ id }),
          searchParams: Promise.resolve(query),
        })
      ).title;
    const titles = await Promise.all([
      title("1", {}),
      title("new", {}),
      title("1", { edit: "1" }),
      title("1", { deposit: "1" }),
      title("1", { cancel: "2" }),
    ]);
    expect(titles[0]).toBe("Ziel");
    expect(new Set(titles).size).toBe(titles.length);
    expect(await title("1", { page: "1", edit: ["1", "1"] })).toBe("Ziel");
  });

  it.each(["xyz", "constructor"])(
    "keep the general title for the unknown address %s",
    async (name) => {
      // Even an undefined title would leave the browser tab without a name.
      expect(
        await auth.generateMetadata({
          params: Promise.resolve({ mode: name }),
        }),
      ).toStrictEqual({});
      expect(
        await onboarding.generateMetadata({
          params: Promise.resolve({ step: name }),
        }),
      ).toStrictEqual({});
    },
  );
});
