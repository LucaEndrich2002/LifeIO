import { describe, expect, it, vi } from "vitest";
import { onboardingSteps } from "@/domain/onboarding";

vi.mock("@/features/auth/auth-screen", () => ({ AuthScreen: vi.fn() }));
vi.mock("@/features/onboarding/onboarding-screen", () => ({
  OnboardingScreen: vi.fn(),
}));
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
