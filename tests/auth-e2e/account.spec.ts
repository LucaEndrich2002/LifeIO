import { expect, test } from "@playwright/test";
import { documentPolicy, observePolicyViolations } from "../csp";
import { tabTo } from "../keyboard";
import {
  createFixture,
  fixtureCredentials,
  mailCode,
  ownedRows,
  removeFixture,
  removeFixtureByEmail,
} from "../supabase/fixtures";
import { createPlanFixture } from "../supabase/plan-fixtures";

// Session cookies are HttpOnly, SameSite=Lax and live at most 30 days from
// their last write (src/server/session-cookies.ts), not the library's 400.
function expectHardenedSessionCookies(
  cookies: {
    name: string;
    httpOnly: boolean;
    sameSite: string;
    expires: number;
  }[],
) {
  expect(cookies.length).toBeGreaterThan(0);
  const now = Date.now() / 1000;
  for (const cookie of cookies) {
    expect(cookie.httpOnly, cookie.name).toBe(true);
    expect(cookie.sameSite, cookie.name).toBe("Lax");
    expect(cookie.expires, cookie.name).toBeGreaterThan(
      now + 29 * 24 * 60 * 60,
    );
    expect(cookie.expires, cookie.name).toBeLessThanOrEqual(
      now + 30 * 24 * 60 * 60 + 60,
    );
  }
}

test("a stale session is refreshed without losing the signed-in account", async ({
  page,
  context,
}) => {
  const fixture = await createFixture();
  const violations = await observePolicyViolations(page);
  try {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Passwort", { exact: true }).fill(fixture.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page).toHaveURL("/account");
    const chunks = (await context.cookies())
      .filter((cookie) => /^sb-.+-auth-token(?:\.\d+)?$/.test(cookie.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    // Written by the sign-in Server Action.
    expectHardenedSessionCookies(chunks);
    const first = chunks[0];
    if (!first) throw new Error("Expected session cookies after sign-in.");
    const name = first.name.replace(/\.\d+$/, "");
    const session = JSON.parse(
      Buffer.from(
        chunks
          .map((cookie) => cookie.value)
          .join("")
          .slice(7),
        "base64url",
      ).toString("utf8"),
    ) as { expires_at: number };
    session.expires_at = 1;
    const stale =
      "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
    await context.clearCookies({ name: /^sb-.+-auth-token(?:\.\d+)?$/ });
    const pieces = stale.match(/.{1,3000}/g) ?? [];
    await context.addCookies(
      pieces.map((value, index) => ({
        ...first,
        name: pieces.length === 1 ? name : `${name}.${index}`,
        value,
      })),
    );
    const response = await page.goto("/account");
    documentPolicy(response);
    await expect(page).toHaveURL("/account");
    await expect(page.getByLabel("Anzeigename")).toBeVisible();
    expect(response?.headers()["cache-control"]).toContain("no-store");
    const refreshed = (await context.cookies())
      .filter((cookie) => /^sb-.+-auth-token(?:\.\d+)?$/.test(cookie.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    const refreshedSession = JSON.parse(
      Buffer.from(
        refreshed
          .map((cookie) => cookie.value)
          .join("")
          .slice(7),
        "base64url",
      ).toString("utf8"),
    ) as { expires_at: number };
    expect(refreshedSession.expires_at).toBeGreaterThan(
      Math.floor(Date.now() / 1000),
    );
    // Rewritten by the proxy refresh.
    expectHardenedSessionCookies(refreshed);
    await page.reload();
    await expect(page).toHaveURL("/account");
    expect(violations).toEqual([]);
  } finally {
    await removeFixture(fixture.id);
  }
});

test("registration, email confirmation, profile persistence and logout", async ({
  page,
}, testInfo) => {
  const credentials = fixtureCredentials();
  try {
    await page.goto("/auth/signup");
    await page.getByLabel("E-Mail-Adresse").fill(credentials.email);
    const password = page.getByLabel("Passwort", { exact: true });
    const create = page.getByRole("button", {
      name: "Konto erstellen",
      exact: true,
    });
    await password.fill("elfZeichen1");
    await create.click();
    await expect(password).toHaveAccessibleDescription(
      /Fehler: Verwende mindestens 12 Zeichen\./,
    );
    await expect(page).toHaveURL("/auth/signup");
    await password.fill(credentials.password);
    await create.click();
    await expect(page).toHaveURL("/auth/confirm");
    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");
    await page.goto("/auth/confirm");
    await page.getByLabel("E-Mail-Adresse").fill(credentials.email);
    await page
      .getByLabel("Passwort", { exact: true })
      .fill(credentials.password);
    await page
      .getByLabel("Bestätigungscode")
      .fill(await mailCode(credentials.email, "Bestätige dein LifeOS-Konto"));
    await page
      .getByRole("button", { name: "E-Mail bestätigen", exact: true })
      .click();
    await expect(page).toHaveURL("/account");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Richte dein Profil ein.",
    );
    await page.getByLabel("Anzeigename").fill("Alex Beispiel");
    await page.getByLabel("Zeitzone").selectOption("America/New_York");
    await page.getByRole("button", { name: "Profil speichern" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Dein Profil wurde gespeichert.",
    );
    // Saving again without a reload must not store another time zone: React
    // resets the form after each action, and this page came without a reload.
    await expect(page.getByLabel("Zeitzone")).toHaveValue("America/New_York");
    const again = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    const save = page.getByRole("button", { name: "Profil speichern" });
    await save.click();
    await again;
    // Named so again only after the answer. Waiting for the end of the response
    // can hang: Next.js sometimes cancels the rest of the stream.
    await expect(save).toBeEnabled();
    await page.reload();
    await expect(page.getByLabel("Anzeigename")).toHaveValue("Alex Beispiel");
    await expect(page.getByLabel("Zeitzone")).toHaveValue("America/New_York");
    await page.getByRole("button", { name: "Profil speichern" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Dein Profil wurde gespeichert.",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath("profile.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");
    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(credentials.email);
    await page
      .getByLabel("Passwort", { exact: true })
      .fill(credentials.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    // A saved profile without a finished setup continues with its next step.
    await expect(page).toHaveURL("/account/onboarding/income");
    await page
      .getByRole("link", { name: "Zum Profil · später weitermachen" })
      .click();
    await expect(page).toHaveURL("/account");
    await expect(page.getByLabel("Anzeigename")).toHaveValue("Alex Beispiel");
  } finally {
    await removeFixtureByEmail(credentials.email);
  }
});

test("password recovery requires a valid one-time code", async ({ page }) => {
  const fixture = await createFixture();
  try {
    await page.goto("/account/password");
    await expect(page).toHaveURL("/auth/login");
    await page.getByRole("link", { name: "Passwort vergessen?" }).click();
    await expect(page).toHaveURL("/auth/recover");
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByRole("button", { name: "Code anfordern" }).click();
    await expect(page).toHaveURL("/auth/recovery");
    const code = await mailCode(
      fixture.email,
      "Dein Code für ein neues LifeOS-Passwort",
    );
    const newPassword = `${fixture.password}-new`;
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Neues Passwort").fill(newPassword);
    await page
      .getByLabel("Bestätigungscode")
      .fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Passwort speichern" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "ungültig oder abgelaufen",
    );
    await expect(page.getByLabel("E-Mail-Adresse")).toHaveValue(fixture.email);
    await expect(page.getByLabel("Neues Passwort")).toHaveValue(newPassword);
    await page.getByLabel("Bestätigungscode").fill(code);
    await page.getByRole("button", { name: "Passwort speichern" }).click();
    // Code and new password in one step; no separate password page.
    await expect(page).toHaveURL("/account?notice=password-updated");
    await expect(page.getByRole("status")).toHaveText(
      "Dein Passwort wurde geändert.",
    );
    // Saving the profile replaces the notice: one status line per page.
    await page.getByLabel("Anzeigename").fill("Pat Beispiel");
    await page.getByRole("button", { name: "Profil speichern" }).click();
    await expect(page).toHaveURL("/account");
    await expect(page.getByRole("status")).toHaveText(
      "Dein Profil wurde gespeichert.",
    );
    // Within 15 minutes of the code, the password page needs no current
    // password (amr "otp" from real Supabase Auth).
    await page.goto("/account/password");
    await expect(page.getByLabel("Neues Passwort")).toBeVisible();
    await expect(page.getByLabel("Aktuelles Passwort")).toHaveCount(0);
    await page.goto("/account");
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Passwort", { exact: true }).fill(fixture.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Anmeldung fehlgeschlagen",
    );
    await page.getByLabel("Passwort", { exact: true }).fill(newPassword);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page).toHaveURL("/account/onboarding/income");
  } finally {
    await removeFixture(fixture.id);
  }
});

test("changing the password of a signed-in session requires the current password", async ({
  page,
}) => {
  const fixture = await createPlanFixture({ complete: false });
  const newPassword = `${fixture.password}-new`;
  const signIn = async (password: string) => {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Passwort", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  };
  try {
    await signIn(fixture.password);
    await expect(page).toHaveURL("/account/onboarding/income");
    await page.goto("/account");
    await page.getByRole("link", { name: "Passwort ändern" }).click();
    await expect(page).toHaveURL("/account/password");
    const current = page.getByLabel("Aktuelles Passwort");
    await expect(current).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Passwort vergessen?" }),
    ).toHaveAttribute("href", "/auth/recover");
    await current.fill(`${fixture.password}-x`);
    await page.getByLabel("Neues Passwort").fill(newPassword);
    await page.getByRole("button", { name: "Passwort speichern" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "stimmt nicht",
    );
    await expect(page).toHaveURL("/account/password");
    await current.fill(fixture.password);
    await page.getByRole("button", { name: "Passwort speichern" }).click();
    await expect(page).toHaveURL("/account?notice=password-updated");
    await expect(page.getByRole("status")).toHaveText(
      "Dein Passwort wurde geändert.",
    );
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");
    await signIn(fixture.password);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Anmeldung fehlgeschlagen",
    );
    await signIn(newPassword);
    await expect(page).toHaveURL("/account/onboarding/income");
  } finally {
    await removeFixture(fixture.id);
  }
});

test.describe("before hydration", () => {
  test.use({ javaScriptEnabled: false });

  test("an early submit shows its error and keeps the address", async ({
    page,
  }) => {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill("person@example.test");
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Bitte prüfe deine Eingaben.",
    );
    await expect(page.getByLabel("E-Mail-Adresse")).toHaveValue(
      "person@example.test",
    );
  });
});

test("anonymous and forged-session requests cannot read private data", async ({
  page,
  context,
  browserName,
}, testInfo) => {
  await context.addCookies([
    {
      name: "sb-127-auth-token",
      value:
        "base64-" +
        Buffer.from(
          JSON.stringify({
            access_token: [
              Buffer.from(
                JSON.stringify({ alg: "HS256", typ: "JWT" }),
              ).toString("base64url"),
              Buffer.from(
                JSON.stringify({
                  sub: "00000000-0000-0000-0000-000000000001",
                  exp: Math.floor(Date.now() / 1000) + 3600,
                }),
              ).toString("base64url"),
              "invalid-test-signature",
            ].join("."),
            refresh_token: "invalid-test-refresh",
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: { id: "00000000-0000-0000-0000-000000000001" },
          }),
        ).toString("base64url"),
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
  const response = await page.goto("/account");
  await expect(page).toHaveURL("/auth/login");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByLabel("Anzeigename")).toHaveCount(0);
  await tabTo(
    page.getByRole("link", { name: "Zum Inhalt springen" }),
    browserName,
  );
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.screenshot({
    path: testInfo.outputPath("login-light.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Farbschema wechseln" }).click();
  await page.screenshot({
    path: testInfo.outputPath("login-dark.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("users delete their account and all data after confirming their password", async ({
  page,
}) => {
  const fixture = await createPlanFixture();
  try {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Passwort", { exact: true }).fill(fixture.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page).toHaveURL("/account/home");
    await page.goto("/account");

    const consent = page.getByRole("checkbox", { name: /endgültig gelöscht/ });
    const remove = page.getByRole("button", {
      name: "Konto endgültig löschen",
    });
    const deletionForm = page.locator("form").filter({ has: remove });
    const before = await ownedRows(fixture.id);
    await page.getByLabel("Aktuelles Passwort").fill(fixture.password);
    // Exercise server validation even when native browser validation is bypassed.
    await deletionForm.evaluate((form) => form.setAttribute("novalidate", ""));
    await remove.click();
    await expect(consent).toHaveAccessibleDescription(
      "Fehler: Bitte bestätige, dass du dein Konto löschen willst.",
    );
    await expect(
      deletionForm.getByText(
        "Bitte bestätige, dass du dein Konto löschen willst.",
      ),
    ).toBeVisible();
    await expect(consent).toHaveAttribute("aria-invalid", "true");
    expect(await ownedRows(fixture.id)).toEqual(before);
    await deletionForm.evaluate((form) => form.removeAttribute("novalidate"));

    await page.getByLabel("Aktuelles Passwort").fill(`${fixture.password}-x`);
    await consent.check();
    await remove.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Dein Konto wurde nicht gelöscht.",
    );
    await expect(consent).not.toHaveAttribute("aria-invalid");
    await expect(consent).not.toHaveAttribute("aria-describedby");
    expect((await ownedRows(fixture.id)).authUser).toBe(true);

    await page.getByLabel("Aktuelles Passwort").fill(fixture.password);
    await consent.check();
    await remove.click();
    await expect(page).toHaveURL("/auth/login?notice=account-deleted");
    await expect(page.getByRole("status")).toHaveText(
      "Dein Konto und alle deine Daten wurden gelöscht.",
    );
    const left = await ownedRows(fixture.id);
    expect(left.authUser).toBe(false);
    for (const [table, count] of Object.entries(left.counts))
      expect(count, table).toBe(0);

    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(fixture.email);
    await page.getByLabel("Passwort", { exact: true }).fill(fixture.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Anmeldung fehlgeschlagen",
    );
  } finally {
    if ((await ownedRows(fixture.id)).authUser) await removeFixture(fixture.id);
  }
});

test("a pre-registration of someone else's address does not keep access", async ({
  page,
}) => {
  const victim = fixtureCredentials();
  const attackerPassword = `${victim.password}-attacker`;
  const signUp = async (password: string) => {
    await page.goto("/auth/signup");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Passwort", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Konto erstellen", exact: true })
      .click();
    await expect(page).toHaveURL("/auth/confirm");
  };
  const signIn = async (password: string) => {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Passwort", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  };
  try {
    await signUp(attackerPassword);
    // Auth sends at most one confirmation mail per second (max_frequency).
    await page.waitForTimeout(1100);
    await signUp(victim.password);
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Passwort", { exact: true }).fill(victim.password);
    await page
      .getByLabel("Bestätigungscode")
      // The second sign-up's mail; its code replaced the first one.
      .fill(await mailCode(victim.email, "Bestätige dein LifeOS-Konto", 2));
    await page
      .getByRole("button", { name: "E-Mail bestätigen", exact: true })
      .click();
    await expect(page).toHaveURL("/account");
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");

    await signIn(attackerPassword);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Anmeldung fehlgeschlagen",
    );
    await signIn(victim.password);
    await expect(page).toHaveURL("/account");
  } finally {
    await removeFixtureByEmail(victim.email);
  }
});

test("a recovery code does not keep a pre-registered password", async ({
  page,
}) => {
  const victim = fixtureCredentials();
  const attackerPassword = `${victim.password}-attacker`;
  const signIn = async (password: string) => {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Passwort", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  };
  try {
    await page.goto("/auth/signup");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Passwort", { exact: true }).fill(attackerPassword);
    await page
      .getByRole("button", { name: "Konto erstellen", exact: true })
      .click();
    await expect(page).toHaveURL("/auth/confirm");

    // The owner takes "Passwort vergessen?" instead of confirming the sign-up.
    // Auth confirms the account with the recovery code.
    await page.goto("/auth/recover");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByRole("button", { name: "Code anfordern" }).click();
    await expect(page).toHaveURL("/auth/recovery");
    await page.getByLabel("E-Mail-Adresse").fill(victim.email);
    await page.getByLabel("Neues Passwort").fill(victim.password);
    await page
      .getByLabel("Bestätigungscode")
      .fill(
        await mailCode(victim.email, "Dein Code für ein neues LifeOS-Passwort"),
      );
    await page.getByRole("button", { name: "Passwort speichern" }).click();
    await expect(page).toHaveURL("/account?notice=password-updated");
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");

    await signIn(attackerPassword);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Anmeldung fehlgeschlagen",
    );
    await signIn(victim.password);
    await expect(page).toHaveURL("/account");
  } finally {
    await removeFixtureByEmail(victim.email);
  }
});
