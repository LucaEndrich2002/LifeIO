import { expect, test, type Page } from "@playwright/test";
import { removeFixture } from "../supabase/fixtures";
import { createPlanFixture } from "../supabase/plan-fixtures";

type Account = Awaited<ReturnType<typeof createPlanFixture>>;

async function login(page: Page, user: Account) {
  await page.goto("/auth/login");
  await page.getByLabel("E-Mail-Adresse").fill(user.email);
  await page.getByLabel("Passwort", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  await expect(page).toHaveURL("/account/home");
}

const privatePages = [
  "/account",
  "/account/home",
  "/account/money",
  "/account/goals",
  "/account/plan",
  "/account/ai",
  "/account/review",
  "/account/notifications",
];

test("private pages fit tablet, sidebar and wide desktop widths", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-auth",
    "widths are set explicitly",
  );
  const user = await createPlanFixture();
  try {
    await login(page, user);
    const titles = new Set<string>();
    for (const width of [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of privatePages) {
        await page.goto(path);
        await expect(
          page.getByRole("main").getByRole("heading", { level: 1 }),
        ).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          `${path} at ${width}px`,
        ).toBe(true);
        titles.add(await page.title());
      }
    }
    // Next.js reads a page change out only if the title changes.
    expect(titles.size).toBe(privatePages.length);
  } finally {
    await removeFixture(user.id);
  }
});
