import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  dockerCommand,
  isLocalDockerEndpoint,
  readDockerEndpoint,
} from "../../scripts/local-docker.mjs";
import { createFixture, ownedRows, removeFixture } from "../supabase/fixtures";
import { createPlanFixture } from "../supabase/plan-fixtures";
import { createTask } from "../supabase/task-fixtures";

// The two scripts the operator pastes into the SQL editor of the project.
const file = (name: string, placeholder: string, value: string) => {
  const text = readFileSync(`docs/sql/${name}.sql`, "utf8");
  expect(text.split(placeholder)).toHaveLength(2);
  return text.replace(placeholder, value);
};

function operatorRows(sql: string) {
  if (!isLocalDockerEndpoint(readDockerEndpoint()))
    throw new Error("Refusing operator queries outside local Docker.");
  const result = spawnSync(
    dockerCommand,
    [
      "exec",
      "-i",
      "supabase_db_lifeos",
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "--no-psqlrc",
      "-qAt",
    ],
    { input: sql, encoding: "utf8", windowsHide: true, timeout: 15000 },
  );
  if (result.error || result.status !== 0)
    throw new Error("Operator query failed.");
  return result.stdout.trim();
}

let active: Awaited<ReturnType<typeof createPlanFixture>>;
let partial: Awaited<ReturnType<typeof createPlanFixture>>;
let bare: Awaited<ReturnType<typeof createFixture>>;

beforeAll(async () => {
  active = await createPlanFixture();
  partial = await createPlanFixture({ skipIncome: true });
  bare = await createFixture();
  await createTask(active, "Nur im eigenen Konto", "2026-09-15");
  await createTask(partial, "Fremde Aufgabe", "2026-09-15");
});
afterAll(async () => {
  for (const fixture of [active, partial, bare])
    if (fixture) await removeFixture(fixture.id);
});

describe("datenkopie.sql", () => {
  it("contains every row of the account in every table with an owner, nothing else", async () => {
    const text = operatorRows(
      file("datenkopie", "00000000-0000-0000-0000-000000000000", active.id),
    );
    const copy = JSON.parse(text) as {
      konto: { e_mail: string };
      tabellen: Record<string, { user_id: string }[]>;
    };
    expect(copy.konto.e_mail).toBe(active.email);
    const { counts } = await ownedRows(active.id);
    expect(
      Object.fromEntries(
        Object.entries(copy.tabellen).map(([name, rows]) => [
          name,
          rows.length,
        ]),
      ),
    ).toEqual(counts);
    expect(counts.tasks).toBe(1);
    const owned = operatorRows(
      `select table_name from information_schema.columns
       where table_schema = 'public' and column_name = 'user_id';`,
    );
    expect(Object.keys(copy.tabellen).sort()).toEqual(
      owned.split(/\r?\n/).sort(),
    );
    for (const rows of Object.values(copy.tabellen))
      for (const row of rows) expect(row.user_id).toBe(active.id);
    expect(text).not.toMatch(/password|token|Fremde Aufgabe/i);
  });
});

describe("beta-kennzahlen.sql", () => {
  it("counts people per step inside the time windows", () => {
    // Fixtures move to the year 2100, so other local accounts stay out. The
    // transaction is rolled back.
    const ids = [active, partial, bare].map(({ id }) => `'${id}'`).join(",");
    const query = file(
      "beta-kennzahlen",
      "2000-01-01 00:00 Europe/Berlin",
      "2100-01-01 00:00 Europe/Berlin",
    ).replaceAll("now()", "timestamptz '2100-02-01 12:00Z'");
    const rows = operatorRows(`begin;
      update auth.users set created_at = '2100-01-02 12:00Z' where id in (${ids});
      update public.profiles set created_at = '2100-01-02 12:00Z' where user_id in (${ids});
      update public.onboarding set completed_at = '2100-01-03 12:00Z' where user_id in (${ids});
      update public.tasks set created_at = '2100-01-11 12:00Z' where user_id in (${ids});
      ${query}
      rollback;`);
    expect(
      rows.split(/\r?\n/).map((row) => row.split("|").slice(0, 3)),
    ).toEqual([
      ["Konten ohne Profil", "1", "3"],
      ["Einrichtung abgeschlossen", "2", "2"],
      ["Aktiviert", "1", "2"],
      ["Wieder genutzt (Tag 7 bis 13)", "1", "1"],
      ["Sparziele", "1", "1"],
      ["Persönliche Ziele", "0", "1"],
      ["Mit Wochenrückblick", "0", "1"],
    ]);
  });
});
