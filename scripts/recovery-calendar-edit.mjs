import { expect as baseExpect } from "@playwright/test";
import { check, same } from "./isolated-database.mjs";
import { applicationRows } from "./recovery-plan-links.mjs";

const expect = baseExpect.configure({ timeout: 15000 });
const week = "/account/plan/calendar?view=week&day=2026-10-12&page=0";

export async function verifyCalendarEdit({
  page,
  view,
  index,
  account,
  accounts,
  source,
  target,
  database,
  fixtures,
}) {
  const own = fixtures.get(account.id);
  const foreign = fixtures.get(accounts[1 - index].id);
  const event = own.plan.find((entry) => entry.kind === "event");
  const before = applicationRows(target, database);
  const sourceBefore = applicationRows(source, source.source);
  const original = before.calendar_events.find((row) => row.id === event.id);
  check(
    original?.user_id === account.id && original.removed_at === null,
    "Expected an own active restored event",
  );
  const editPath = `/account/plan/calendar/${event.id}?view=week&day=2026-10-12&page=0`;
  const main = page.getByRole("main");
  const changedTitle = `Verschobener Termin Konto ${index + 1}`;
  const variants = [
    {
      title: changedTitle,
      zone: "UTC",
      start: "2026-10-16T21:30",
      end: "2026-10-16T22:00",
      startsAt: "2026-10-16T21:30:00.000Z",
      endsAt: "2026-10-16T22:00:00.000Z",
      days: [16],
      startLabel: "16.10.2026, 23:30 (UTC+02:00)",
      endLabel: "17.10.2026, 00:00 (UTC+02:00)",
    },
    {
      title: event.title,
      zone: "Europe/Berlin",
      start: "2026-10-14T23:30",
      end: "2026-10-15T02:00",
      startsAt: "2026-10-14T21:30:00.000Z",
      endsAt: "2026-10-15T00:00:00.000Z",
      days: [14, 15],
      startLabel: "14.10.2026, 23:30 (UTC+02:00)",
      endLabel: "15.10.2026, 02:00 (UTC+02:00)",
    },
  ];
  async function privatePage() {
    for (const title of [
      ...foreign.goalNames,
      ...foreign.plan.map((entry) => entry.title),
      ...Object.values(foreign.unlinkedPlan).map((entry) => entry.title),
      `Verschobener Termin Konto ${2 - index}`,
    ])
      await expect(page.getByText(title, { exact: false })).toHaveCount(0);
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Restored calendar edit has horizontal overflow",
    );
  }
  function preserved(variant, revision) {
    const state = applicationRows(target, database);
    const row = state.calendar_events.find((entry) => entry.id === event.id);
    check(!!row, "Edited restored event disappeared");
    same(
      {
        ...row,
        starts_at: new Date(row.starts_at).toISOString(),
        ends_at: new Date(row.ends_at).toISOString(),
      },
      {
        ...original,
        title: variant.title,
        time_zone: variant.zone,
        starts_at: variant.startsAt,
        ends_at: variant.endsAt,
        revision: original.revision + revision,
      },
      "Calendar edit changed unexpected fields or stored incorrect times",
    );
    same(
      { ...state, calendar_events: before.calendar_events },
      before,
      "Calendar edit changed links, goals or other application tables",
    );
    same(
      state.calendar_events.filter((row) => row.id !== event.id),
      before.calendar_events.filter((row) => row.id !== event.id),
      "Calendar edit changed another event or account",
    );
    same(
      applicationRows(source, source.source),
      sourceBefore,
      "Calendar edit changed backup source data",
    );
  }
  for (const [step, variant] of variants.entries()) {
    const phase = `${view} restored account ${index + 1} calendar edit ${step + 1}`;
    target.setPhase(`${phase} form`);
    await page.goto(editPath);
    await expect(page.getByLabel("Titel des Termins")).toHaveValue(
      step ? changedTitle : event.title,
    );
    await page.getByLabel("Titel des Termins").fill(variant.title);
    await page
      .getByLabel("Zeitzone des Termins", { exact: true })
      .selectOption(variant.zone);
    await page.getByLabel("Beginn", { exact: true }).fill(variant.start);
    if (step === 0) {
      target.setPhase(`${phase} invalid interval`);
      await page.getByLabel("Ende", { exact: true }).fill(variant.start);
      await main
        .getByRole("button", { name: "Termin speichern", exact: true })
        .click();
      await expect(page.getByLabel("Ende", { exact: true })).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      same(
        applicationRows(target, database),
        before,
        "Invalid calendar edit changed restored data",
      );
      same(
        applicationRows(source, source.source),
        sourceBefore,
        "Invalid calendar edit changed source data",
      );
    }
    await page.getByLabel("Ende", { exact: true }).fill(variant.end);
    await privatePage();
    target.setPhase(`${phase} save`);
    await main
      .getByRole("button", { name: "Termin speichern", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(week);
    await page.reload();
    target.setPhase(`${phase} calendar placement`);
    await expect(
      main.getByRole("heading", {
        name: step ? changedTitle : event.title,
        exact: true,
      }),
    ).toHaveCount(0);
    for (let day = 12; day <= 18; day++) {
      const region = main.getByRole("region", {
        name: `Termine am ${day}.10.2026`,
        exact: true,
      });
      await expect(
        region.getByRole("heading", { name: variant.title, exact: true }),
      ).toHaveCount(variant.days.includes(day) ? 1 : 0);
    }
    const firstDay = main.getByRole("region", {
      name: `Termine am ${variant.days[0]}.10.2026`,
      exact: true,
    });
    await expect(
      firstDay.getByText(`Beginn: ${variant.startLabel}`, { exact: true }),
    ).toBeVisible();
    await expect(
      firstDay.getByText(`Ende: ${variant.endLabel}`, { exact: true }),
    ).toBeVisible();
    await privatePage();
    preserved(variant, step + 1);
    target.setPhase(`${phase} reopened form`);
    await page.goto(editPath);
    await page.reload();
    await expect(page.getByLabel("Titel des Termins")).toHaveValue(
      variant.title,
    );
    await expect(
      page.getByLabel("Zeitzone des Termins", { exact: true }),
    ).toHaveValue(variant.zone);
    await expect(page.getByLabel("Beginn", { exact: true })).toHaveValue(
      variant.start,
    );
    await expect(page.getByLabel("Ende", { exact: true })).toHaveValue(
      variant.end,
    );
    await privatePage();
    for (const goal of own.goalIds) {
      target.setPhase(`${phase} linked goal`);
      await page.goto(
        `/account/goals/${goal}/plan?kind=event&mode=linked&page=0`,
      );
      await expect(main.getByRole("status")).toHaveText("1 Termin verknüpft");
      await expect(
        main.getByRole("heading", { name: variant.title, exact: true }),
      ).toBeVisible();
      await expect(
        main.getByText(`Beginn: ${variant.startLabel}`, { exact: true }),
      ).toBeVisible();
      await expect(
        main.getByText(`Ende: ${variant.endLabel}`, { exact: true }),
      ).toBeVisible();
      await expect(
        main.getByText(
          `Anzeige: Europe/Berlin · Terminzeitzone: ${variant.zone}`,
          { exact: true },
        ),
      ).toBeVisible();
      await privatePage();
    }
    preserved(variant, step + 1);
  }
  console.log(
    `Restored ${view} account ${index + 1} calendar edit passed: rejected invalid interval, keyboard edits, persisted zones and instants, exclusive midnight placement, preserved goal links and source/target isolation.`,
  );
}
