import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createPlanFixture } from "../supabase/plan-fixtures";
import { removeFixture } from "../supabase/fixtures";
import { monthInZone } from "../../src/domain/money";

async function login(
  page: Page,
  user: Awaited<ReturnType<typeof createPlanFixture>>,
) {
  await page.goto("/auth/login");
  await page.getByLabel("E-Mail-Adresse").fill(user.email);
  await page.getByLabel("Passwort", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  await expect(page).toHaveURL("/account/home");
  await page.goto("/account/money?month=2026-09");
}
async function save(page: Page, label: string, month: string) {
  await page.getByRole("button", { name: label, exact: true }).click();
  await expect(page).toHaveURL(`/account/money?month=${month}`);
}

test("fixed costs preserve earlier amounts and include a confirmed final month", async ({
  page,
}) => {
  const user = await createPlanFixture();
  try {
    await login(page, user);
    await page.getByRole("link", { name: "Fixkosten verwalten" }).click();
    await page.getByRole("link", { name: "Fixkosten hinzufügen" }).click();
    await page.getByLabel("Bezeichnung", { exact: true }).fill("Internet");
    await page.getByLabel("Monatlicher Betrag (€)").fill("50");
    await page.getByLabel("Letzter gültiger Monat (optional)").fill("2026-08");
    await page.getByRole("button", { name: "Fixkosten speichern" }).click();
    await expect(
      page.getByLabel("Letzter gültiger Monat (optional)"),
    ).toHaveAttribute("aria-invalid", "true");
    await page.getByLabel("Letzter gültiger Monat (optional)").fill("2026-11");
    await save(page, "Fixkosten speichern", "2026-09");
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("1.350,00 €");
    await page.getByRole("link", { name: "Miete ändern", exact: true }).click();
    await page.getByLabel("Monatlicher Betrag (€)").fill("950");
    await page.getByLabel("Änderung gültig ab").fill("2026-09");
    await page.getByRole("button", { name: "Fixkosten speichern" }).click();
    await expect(page.getByLabel("Änderung gültig ab")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.getByLabel("Änderung gültig ab").fill("2026-10");
    await save(page, "Fixkosten speichern", "2026-10");
    await page.goto("/account/money?month=2026-09");
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("1.350,00 €");
    await page.getByRole("link", { name: "Miete Verlauf öffnen" }).click();
    await expect(
      page.getByRole("heading", { name: "Früherer Fixkostenstand" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Spätere Fassung öffnen" }).click();
    await expect(page.getByLabel("Monatlicher Betrag (€)")).toHaveValue(
      "950,00",
    );
    await page.goto("/account/money/fixed?month=2026-09");
    await page
      .getByRole("link", { name: "Internet Endmonat festlegen" })
      .click();
    await page
      .getByLabel("Letzter gültiger Monat", { exact: true })
      .fill("2026-09");
    await page
      .getByRole("button", { name: "Fixkosten beenden", exact: true })
      .click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Bitte bestätige",
    );
    await page.getByLabel("Fixkosten nach dem gewählten Monat beenden").check();
    await save(page, "Fixkosten beenden", "2026-09");
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("1.350,00 €");
    await page.goto("/account/money?month=2026-10");
    await expect(
      page.getByRole("link", { name: "Internet ändern", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Fixkosten verwalten" }).click();
    await expect(
      page.getByRole("link", { name: "Internet Endmonat festlegen" }),
    ).toBeVisible();
    await expect(
      page.getByText("Ab September 2026 bis einschließlich September 2026"),
    ).toBeVisible();
  } finally {
    await removeFixture(user.id);
  }
});

test("a mistaken fixed cost can be removed while its first month lasts", async ({
  page,
}) => {
  const user = await createPlanFixture();
  const current = monthInZone(new Date(), "Europe/Berlin");
  try {
    await login(page, user);
    await page.goto(`/account/money/fixed/new?month=${current}`);
    await page.getByLabel("Bezeichnung", { exact: true }).fill("Internet");
    await page.getByLabel("Monatlicher Betrag (€)").fill("5000");
    await save(page, "Fixkosten speichern", current);
    await page.getByRole("link", { name: "Fixkosten verwalten" }).click();
    // The rent started in an earlier month and can only be ended.
    await expect(
      page.getByRole("link", { name: "Miete Endmonat festlegen" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Miete entfernen" }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Internet entfernen" }).click();
    await expect(
      page.getByRole("heading", { name: "Fixkosten entfernen" }),
    ).toBeVisible();
    const remove = page.getByRole("button", {
      name: "Fixkosten entfernen",
      exact: true,
    });
    await remove.click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Bitte bestätige",
    );
    await page.getByLabel("Diesen Eintrag endgültig entfernen").check();
    await save(page, "Fixkosten entfernen", current);
    await page.getByRole("link", { name: "Fixkosten verwalten" }).click();
    await expect(
      page.getByRole("heading", { name: "Miete", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("Internet");
    // A bookmarked removal of an older entry explains itself.
    const rent = await page
      .getByRole("link", { name: "Miete Endmonat festlegen" })
      .getAttribute("href");
    await page.goto(rent!.replace("delete=1", "remove=1"));
    await expect(
      page.getByRole("heading", { name: "Entfernen nicht mehr möglich" }),
    ).toBeVisible();
  } finally {
    await removeFixture(user.id);
  }
});

test("a monthly budget tracks 90 percent, overspending and confirmed removal without deleting expenses", async ({
  page,
}, testInfo) => {
  const user = await createPlanFixture();
  try {
    expect(
      (
        await user.client.rpc("mutate_money", {
          p_kind: "expense",
          p_operation: "create",
          p_id: randomUUID(),
          p_revision: 0,
          p_payload: {
            name: "Alltag",
            amount: 45000,
            spent_on: "2026-09-15",
            category: "groceries",
          },
        })
      ).error,
    ).toBeNull();
    await login(page, user);
    await page.getByRole("link", { name: "Monatsbudget anlegen" }).click();
    await page.getByLabel("Bezeichnung", { exact: true }).fill("Mein Alltag");
    await page.getByLabel("Monatslimit (€)").fill("0");
    await page.getByRole("button", { name: "Budget speichern" }).click();
    await expect(page.getByLabel("Monatslimit (€)")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.getByLabel("Monatslimit (€)").fill("500");
    await save(page, "Budget speichern", "2026-09");
    await expect(page.getByRole("main").getByTestId("budget-usage")).toHaveText(
      "90 % genutzt",
    );
    await expect(
      page.getByRole("main").getByTestId("budget-remaining"),
    ).toHaveText("50,00 € verbleibend");
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("950,00 €");
    await page.screenshot({
      path: testInfo.outputPath("budget-light.png"),
      fullPage: true,
    });
    await page.getByRole("link", { name: "Budget bearbeiten" }).click();
    await expect(page.getByLabel("Budgetmonat")).toHaveAttribute(
      "readonly",
      "",
    );
    await page.getByLabel("Monatslimit (€)").fill("400");
    await save(page, "Budget speichern", "2026-09");
    await expect(
      page.getByRole("main").getByTestId("budget-remaining"),
    ).toHaveText("−50,00 € verbleibend");
    await expect(
      page.getByText("Budget überschritten", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("950,00 €");
    await page.getByRole("button", { name: "Farbschema wechseln" }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath("budget-dark.png"),
      fullPage: true,
    });
    await page.goto("/account/money?month=2026-10");
    await expect(page.getByTestId("budget-remaining")).toHaveCount(0);
    await page.goto("/account/money?month=2026-09");
    await page.getByRole("link", { name: "Budget entfernen" }).click();
    await page
      .getByRole("button", { name: "Budget löschen", exact: true })
      .click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Bitte bestätige",
    );
    await page.getByRole("link", { name: "Abbrechen und zurück" }).click();
    await expect(
      page.getByRole("main").getByTestId("budget-remaining"),
    ).toHaveText("−50,00 € verbleibend");
    await page.getByRole("link", { name: "Budget entfernen" }).click();
    await page
      .getByLabel(
        "Dieses Monatsbudget endgültig löschen. Meine Ausgaben bleiben erhalten.",
      )
      .check();
    await save(page, "Budget löschen", "2026-09");
    await expect(
      page.getByRole("link", { name: "Monatsbudget anlegen" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Alltag bearbeiten", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByTestId("month-available"),
    ).toHaveText("950,00 €");
  } finally {
    await removeFixture(user.id);
  }
});

test("conflicting fixed-cost forms retain input and foreign plans remain private", async ({
  page,
  context,
}) => {
  const user = await createPlanFixture();
  const foreign = await createPlanFixture();
  try {
    await login(page, user);
    await page.getByRole("link", { name: "Miete ändern", exact: true }).click();
    await expect(page).toHaveURL(
      /\/account\/money\/fixed\/[0-9a-f-]+\?month=2026-09$/,
    );
    const url = page.url();
    const other = await context.newPage();
    await other.goto(url);
    await other.getByLabel("Monatlicher Betrag (€)").fill("1000");
    await other.getByLabel("Änderung gültig ab").fill("2026-10");
    await save(other, "Fixkosten speichern", "2026-10");
    await other.close();
    await page.getByLabel("Monatlicher Betrag (€)").fill("1100");
    await page.getByLabel("Änderung gültig ab").fill("2026-11");
    await page.getByRole("button", { name: "Fixkosten speichern" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "inzwischen geändert",
    );
    await expect(page.getByLabel("Monatlicher Betrag (€)")).toHaveValue("1100");
    await page.getByRole("link", { name: "Aktuellen Stand öffnen" }).click();
    await expect(
      page.getByText("1.000,00 € monatlich", { exact: true }),
    ).toBeVisible();
    const foreignId = (
      await foreign.client.from("expenses").select("id").single()
    ).data!.id;
    const budgetId = randomUUID();
    expect(
      (
        await foreign.client.rpc("mutate_budget", {
          p_operation: "create",
          p_id: budgetId,
          p_revision: 0,
          p_payload: { name: "Privat", amount: 50000, month: "2026-09" },
        })
      ).error,
    ).toBeNull();
    for (const path of [`fixed/${foreignId}`, `budget/${budgetId}`]) {
      await page.goto(`/account/money/${path}?month=2026-09`);
      await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveCount(
        0,
      );
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Seite",
      );
    }
    await context.clearCookies();
    await page.goto(url);
    await expect(page).toHaveURL("/auth/login");
  } finally {
    await removeFixture(user.id);
    await removeFixture(foreign.id);
  }
});

test("'I have no fixed costs' completes the plan value and can be taken back", async ({
  page,
}) => {
  const user = await createPlanFixture({ skipFixed: true });
  try {
    await login(page, user);
    const main = page.getByRole("main");
    const available = main.getByTestId("month-available");
    const offer = page.getByRole("link", {
      name: "Du hast keine Fixkosten? Dann gib das an.",
    });
    await expect(available).toHaveText("Noch unvollständig");
    // The way out stands where the gap is reported and leads to the offer.
    await offer.click();
    await expect(page).toHaveURL("/account/money/fixed?month=2026-09");
    await expect(main).toContainText("Du hast noch keine Fixkosten erfasst.");
    await page
      .getByRole("button", { name: "Ich habe keine Fixkosten" })
      .click();
    await expect(main.getByRole("status")).toHaveText(
      "Deine Angabe ist gespeichert.",
    );
    await expect(main).toContainText(
      "Du hast angegeben, dass du ab September 2026 keine Fixkosten hast.",
    );
    const back = page.getByRole("button", { name: "Angabe zurücknehmen" });
    await expect(back).toBeFocused();
    await page.getByRole("link", { name: "Zur Monatsübersicht" }).click();
    // 2.800 € income, no fixed costs, 500 € planned savings.
    await expect(available).toHaveText("2.300,00 €");
    await expect(main).toContainText(
      "Hier gilt deine Angabe „keine Fixkosten“; deshalb rechnet dein Planwert mit 0 €.",
    );
    await expect(offer).toHaveCount(0);
    // The setup started in September: the month before stays open, with the reason.
    await page.goto("/account/money?month=2026-08");
    await expect(available).toHaveText("Noch unvollständig");
    await expect(main).toContainText(
      "Deine Angabe „keine Fixkosten“ gilt erst ab September 2026.",
    );
    await expect(offer).toHaveCount(0);
    await page.goto("/account/home?month=2026-09");
    await expect(main.getByTestId("home-available")).toHaveText("2.300,00 €");
    expect((await user.client.from("expenses").select("*")).data).toEqual([]);
    // Survives a reload, and taking it back leaves the offer in place.
    await page.goto("/account/money/fixed?month=2026-09");
    await back.click();
    await expect(main.getByRole("status")).toHaveText(
      "Deine Angabe ist zurückgenommen.",
    );
    await expect(
      page.getByRole("button", { name: "Ich habe keine Fixkosten" }),
    ).toBeFocused();
    await page.goto("/account/money?month=2026-09");
    await expect(available).toHaveText("Noch unvollständig");
    // A first entry that starts later leaves September and October open. The
    // page then offers exactly those months instead of hiding the choice.
    expect(
      (
        await user.client.rpc("mutate_fixed_cost", {
          p_operation: "create",
          p_id: randomUUID(),
          p_new_id: randomUUID(),
          p_revision: 0,
          p_payload: {
            name: "Miete",
            amount: 90000,
            month: "2026-11",
            end_month: "",
          },
        })
      ).error,
    ).toBeNull();
    await page.reload();
    await expect(available).toHaveText("Noch unvollständig");
    await offer.click();
    await expect(main).toContainText(
      "Dein erster Eintrag beginnt im November 2026. Für die Monate davor ab September 2026 fehlen Angaben zu Fixkosten.",
    );
    await page.getByRole("button", { name: "Davor keine Fixkosten" }).click();
    await expect(main.getByRole("status")).toHaveText(
      "Deine Angabe ist gespeichert.",
    );
    await expect(main).toContainText(
      "Für die Monate ab September 2026 bis zu deinem ersten Eintrag im November 2026 gilt deine Angabe „keine Fixkosten“.",
    );
    await expect(back).toBeFocused();
    await page.goto("/account/money?month=2026-09");
    await expect(available).toHaveText("2.300,00 €");
    await expect(main).toContainText(
      "Hier gilt deine Angabe „keine Fixkosten“",
    );
    // From November the entry counts; the statement is not the reason there.
    await page.goto("/account/money?month=2026-11");
    await expect(main).toContainText("Miete");
    await expect(main).not.toContainText("gilt deine Angabe");
    // An entry that reaches the start month leaves the statement no month to
    // count in: Money stops mentioning it and the page offers nothing to take back.
    expect(
      (
        await user.client.rpc("mutate_fixed_cost", {
          p_operation: "create",
          p_id: randomUUID(),
          p_new_id: randomUUID(),
          p_revision: 0,
          p_payload: {
            name: "Strom",
            amount: 4000,
            month: "2026-09",
            end_month: "",
          },
        })
      ).error,
    ).toBeNull();
    await page.goto("/account/money?month=2026-08");
    await expect(available).toHaveText("Noch unvollständig");
    await expect(main).toContainText("Für einen vollständigen Planwert fehlen");
    await expect(main).not.toContainText("gilt erst ab");
    await page.goto("/account/money/fixed?month=2026-09");
    await expect(main).toContainText("Strom");
    await expect(back).toHaveCount(0);
  } finally {
    await removeFixture(user.id);
  }
});
