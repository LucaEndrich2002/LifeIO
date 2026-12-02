import assert from "node:assert/strict";
import test from "node:test";
import { verifyComparisonSensitivity } from "../../scripts/recovery-snapshot.mjs";

const target = "lifeos_restore_target";
const canary = "fictional-row-content-must-not-escape";

// A fake database: each snapshot part changes only on the statements named.
function fakeDatabase(reacts) {
  const statements = [];
  const sql = (database, statement) => {
    statements.push([database, statement]);
    return "";
  };
  const snapshot = (database) => {
    assert.equal(database, target);
    return Object.fromEntries(
      Object.entries(reacts).map(([part, pattern]) => [
        part,
        {
          canary,
          changes: statements.filter(([, s]) => pattern.test(s)).length,
        },
      ]),
    );
  };
  return { sql, snapshot, statements };
}
const before = (parts) =>
  Object.fromEntries(parts.map((part) => [part, { canary, changes: 0 }]));
const parts = ["catalog", "rows", "schema", "owners"];
const sensitive = {
  catalog: /^grant select on public\.tasks to anon;$/,
  rows: /^update public\.incomes /,
  schema: /budgets_month_check/,
  owners: /^grant select on public\.tasks to anon;$/,
};

test("each deliberate change on the restored target shows up in its snapshot parts", () => {
  const database = fakeDatabase(sensitive);
  verifyComparisonSensitivity(database, target, before(parts));
  assert.deepEqual(
    database.statements.map(([where, statement]) => [
      where,
      statement.split(" ").slice(0, 3).join(" "),
    ]),
    [
      [target, "update public.incomes set"],
      [target, "grant select on"],
      [target, "alter table public.budgets"],
    ],
  );
  // The changed CHECK keeps the existing rows valid (fixture budgets 2026-09).
  assert.match(database.statements[2][1], /date '2100-11-01'/);
});

for (const [label, missed, reacts] of [
  ["rows", "rows", { ...sensitive, rows: /^never$/ }],
  ["catalog", "catalog", { ...sensitive, catalog: /^never$/ }],
  ["owners", "owners", { ...sensitive, owners: /^never$/ }],
  ["schema", "schema", { ...sensitive, schema: /^never$/ }],
  // Compared with the state right before each change, not only the backup:
  // a part that reacted to an earlier change does not count.
  [
    "schema after an earlier change",
    "schema",
    { ...sensitive, schema: /^grant / },
  ],
]) {
  test(`a snapshot that misses its change in ${label} fails with a fixed message`, () => {
    const database = fakeDatabase(reacts);
    assert.throws(
      () => verifyComparisonSensitivity(database, target, before(parts)),
      (error) =>
        error.message === `Snapshot ${missed} missed a deliberate change` &&
        !error.message.includes(canary),
    );
  });
}
