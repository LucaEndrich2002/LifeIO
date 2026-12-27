import { expect, test } from "@playwright/test";
import { tabTo } from "../keyboard";

test("all five areas are reachable and distinguish the preview from real data", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Dein Tag, mit Überblick.",
  );
  await expect(page.getByRole("contentinfo")).toContainText(
    "speichert keine persönlichen Daten",
  );
  await expect(page).toHaveTitle("Vorschau · LifeOS");

  for (const [label, path, title] of [
    ["Money", "/money", "Dein Geld, gut sortiert."],
    ["Plan", "/plan", "Platz für das Wesentliche."],
    ["Goals", "/goals", "Aus Wünschen werden Ziele."],
    ["AI", "/ai", "Dein Alltag im Zusammenhang."],
  ] as const) {
    await page
      .getByRole("navigation", { name: "Hauptnavigation" })
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page).toHaveTitle(`${label} · Vorschau · LifeOS`);
    if (label === "Money") {
      await expect(
        page.getByRole("link", { name: "Private Finanzübersicht öffnen" }),
      ).toHaveAttribute("href", "/account/money");
    } else if (label === "Goals") {
      await expect(
        page.getByRole("link", { name: "Private Ziele öffnen" }),
      ).toHaveAttribute("href", "/account/goals");
    } else if (label === "Plan") {
      await expect(
        page.getByRole("link", { name: "Privaten Kalender öffnen" }),
      ).toHaveAttribute("href", "/account/plan/calendar");
      await expect(
        page.getByRole("link", { name: "Private Aufgaben öffnen" }),
      ).toHaveAttribute("href", "/account/plan");
    } else {
      await expect(
        page.getByRole("link", { name: "Privaten KI-Monatsüberblick öffnen" }),
      ).toHaveAttribute("href", "/account/ai");
    }
    await expect(page.locator('nav a[aria-current="page"]')).toHaveText(label);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }

  await page.getByRole("link", { name: "Zum Überblick" }).click();
  await expect(page.locator('nav a[aria-current="page"]')).toHaveText("Home");
  expect(errors).toEqual([]);
});

test("theme can be switched and survives a reload without horizontal overflow", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.screenshot({
    path: testInfo.outputPath("home-light.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Farbschema wechseln" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("home-dark.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Farbschema wechseln" }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
});

test("keyboard users can skip the navigation", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  const main = page.getByRole("main");
  const before = await main.boundingBox();
  const skip = page.getByRole("link", { name: "Zum Inhalt springen" });
  await tabTo(skip, browserName);
  await expect(skip).toBeInViewport({ ratio: 1 });
  // The one global focus ring (globals.css) applies to every control.
  await expect(skip).toHaveCSS("outline-style", "solid");
  await expect(skip).toHaveCSS("outline-width", "2px");
  // The link floats above the page instead of pushing the content down.
  expect(await main.boundingBox()).toEqual(before);
  await page.keyboard.press("Enter");
  await expect(main).toBeFocused();
});

test("unknown routes return an actual 404 with a working way home", async ({
  page,
}) => {
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Diese Seite gibt es nicht.",
  );
  await page.getByRole("link", { name: "Zur Startseite", exact: true }).click();
  await expect(page).toHaveURL("/");
});

test("the unused image optimizer endpoint is switched off", async ({
  request,
}) => {
  // next/image is not used; without `images.unoptimized` this answers 400.
  const response = await request.get("/_next/image");
  expect(response.status()).toBe(404);
  // Like every other 404, it goes through the proxy and gets the CSP.
  expect(response.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
});

test("public pages fit tablet, sidebar and wide desktop widths", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-chromium",
    "widths are set explicitly",
  );
  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/money", "/plan", "/goals", "/ai"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        `${path} at ${width}px`,
      ).toBe(true);
    }
  }
});
