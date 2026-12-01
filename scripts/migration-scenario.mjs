import { check, read, same } from "./isolated-database.mjs";

export async function rehearseExistingData({
  sql,
  source,
  migrations,
  apply,
  setPhase,
}) {
  const boundary = migrations.indexOf("20260926160000_savings_goals.sql");
  check(
    boundary === 4,
    "Review the legacy migration boundary before changing this rehearsal",
  );
  apply(migrations.slice(0, boundary));
  setPhase("legacy fictional data setup");
  check(
    sql(source, "select to_regclass('public.goal_rates') is null;") === "t",
    "Fixtures must precede savings rates",
  );
  sql(source, read("tests/migrations/legacy-fixtures.sql"));

  // Capture the old columns before upgrading, so new columns cannot mask changes
  // to IDs, owners, dates, balances, statuses or any other existing field.
  const tables = [
    "profiles",
    "onboarding",
    "incomes",
    "expenses",
    "budgets",
    "goals",
  ];
  const queries = tables.map((table) => {
    const columns = JSON.parse(
      sql(
        source,
        `select jsonb_agg(attname order by attnum) from pg_attribute where attrelid='public.${table}'::regclass and attnum>0 and not attisdropped;`,
      ),
    );
    check(
      columns.every((column) => /^[a-z_][a-z0-9_]*$/.test(column)),
      "Unexpected legacy column",
    );
    return `select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from (select ${columns.join(",")} from public.${table}) t;`;
  });
  const snapshot = () => queries.map((query) => JSON.parse(sql(source, query)));
  const before = snapshot();
  same(
    before.map((rows) => rows.length),
    [3, 3, 3, 3, 0, 2],
    "Legacy fixtures incomplete",
  );

  // Alias time zones only exist through direct API calls before the shared list,
  // so they are inserted right before that migration and checked right after it.
  const timeZones = migrations.indexOf(
    "20261201120000_time_zone_allowlist.sql",
  );
  check(
    timeZones > boundary + 1,
    "Review the time-zone migration boundary before changing this rehearsal",
  );
  for (const batch of [
    migrations.slice(boundary, boundary + 1),
    migrations.slice(boundary + 1, timeZones),
    migrations.slice(timeZones),
  ]) {
    const zoneCleanup = batch[0] === migrations[timeZones];
    if (zoneCleanup) {
      setPhase("time-zone fictional data setup");
      sql(source, read("tests/migrations/time-zone-fixtures.sql"));
    }
    apply(batch);
    if (zoneCleanup) {
      setPhase("time-zone cleanup verification");
      sql(source, read("tests/migrations/verify-time-zones.sql"));
    }
    const filename = batch.at(-1);
    // Verify both the original backfill/trigger and their final V1 replacements.
    if (filename === migrations[boundary] || filename === migrations.at(-1)) {
      setPhase("legacy data preservation");
      same(
        snapshot(),
        before,
        "Existing data changed during upgrade (contents omitted)",
      );
      setPhase("savings backfill, resumed setup and owner isolation");
      sql(source, read("tests/migrations/verify-savings.sql"));
      same(snapshot(), before, "Access and write probes must roll back");
    }
  }
  setPhase("migration history verification");
  same(
    JSON.parse(
      sql(
        source,
        "select jsonb_agg(version order by version) from supabase_migrations.schema_migrations;",
      ),
    ),
    migrations.map((filename) => filename.slice(0, 14)),
    "Migration history incomplete",
  );
  return { snapshot, before };
}
