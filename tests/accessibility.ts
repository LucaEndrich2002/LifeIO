import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** WCAG 2.1 A/AA in both color schemes. Names rule and element, never page text. */
export async function expectAccessible(page: Page, path: string) {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto(path);
    // A redirect would silently scan another page.
    await expect(page).toHaveURL(path);
    await expect(page.locator("html")).toHaveClass(new RegExp(scheme));
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1 }),
    ).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    // Soft, so one run reports every page.
    expect
      .soft(
        violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target.join(" ")),
        })),
        `${path} (${scheme})`,
      )
      .toEqual([]);
  }
}
