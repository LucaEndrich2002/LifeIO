import { check, read } from "./isolated-database.mjs";

export function recoverySnapshot(sql) {
  function catalog(database) {
    return JSON.parse(
      sql(database, read("tests/supabase/security-catalog.sql")),
    );
  }
  function rows(database) {
    const tables = JSON.parse(
      sql(
        database,
        `
select jsonb_agg(n.nspname || '.' || c.relname order by n.nspname,c.relname)
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','auth','supabase_migrations') and c.relkind='r';
  `,
      ),
    );
    return Object.fromEntries(
      tables.map((table) => {
        check(
          /^(public|auth|supabase_migrations)\.[a-z_][a-z0-9_]*$/.test(table),
          "Unexpected table",
        );
        const value = JSON.parse(
          sql(
            database,
            `select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from ${table} t;`,
          ),
        );
        return [table, value];
      }),
    );
  }
  function schema(database) {
    return JSON.parse(sql(database, read("tests/recovery/schema.sql")));
  }

  return (database) => ({
    catalog: catalog(database),
    rows: rows(database),
    schema: schema(database),
    owners: JSON.parse(sql(database, read("tests/recovery/object-owners.sql"))),
  });
}

// Deliberate changes to the disposable restored target only. Each must show up
// in the named snapshot parts, compared with the state right before it, so a
// query that returns the same value on both sides cannot pass silently.
const comparisonProbes = [
  [
    "update public.incomes set amount_minor=amount_minor+1 where user_id='11111111-1111-4111-8111-111111111111';",
    ["rows"],
  ],
  ["grant select on public.tasks to anon;", ["catalog", "owners"]],
  [
    "alter table public.budgets drop constraint budgets_month_check, add constraint budgets_month_check check (month between date '2000-01-01' and date '2100-11-01' and extract(day from month) = 1);",
    ["schema"],
  ],
];

export function verifyComparisonSensitivity(
  { sql, snapshot },
  database,
  before,
) {
  let previous = before;
  for (const [change, parts] of comparisonProbes) {
    sql(database, change);
    const changed = snapshot(database);
    for (const part of parts)
      check(
        JSON.stringify(changed[part]) !== JSON.stringify(previous[part]),
        `Snapshot ${part} missed a deliberate change`,
      );
    previous = changed;
  }
}
