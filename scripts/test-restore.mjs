import {
  recoverySnapshot,
  verifyComparisonSensitivity,
} from "./recovery-snapshot.mjs";
import { restoreArchive } from "./restore-archive.mjs";
import {
  check,
  read,
  same,
  withIsolatedDatabase,
} from "./isolated-database.mjs";

await withIsolatedDatabase(
  "restore",
  async ({
    sql,
    docker,
    container,
    source,
    target,
    migrations,
    migrate,
    setPhase,
  }) => {
    const snapshot = recoverySnapshot(sql);
    const repeatDeletions = read("tests/recovery/repeat-account-deletions.sql");
    // Runbook step as postgres, like the Supabase SQL editor; rolled back.
    // Without a saved id it would delete every account, and with a NULL
    // entry none: it must refuse both.
    function repeatAccountDeletions(database) {
      check(
        sql(database, repeatDeletions, "postgres") === "1",
        "Repeated account deletions must leave exactly the saved account",
      );
      const saved = "'22222222-2222-4222-8222-222222222222'";
      for (const list of ["", `${saved},null`]) {
        let refusal = "";
        try {
          sql(database, repeatDeletions.replace(saved, list), "postgres");
        } catch (error) {
          refusal = error.message;
        }
        check(
          refusal.includes("SQLSTATE 22023"),
          "A saved account list that is empty or holds NULL must be refused",
        );
      }
    }
    // GoTrue creates auth.jwt() in production; the bare image lacks it.
    setPhase("GoTrue auth.jwt() stand-in");
    sql(
      source,
      `create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(
          nullif(current_setting('request.jwt.claim', true), ''),
          nullif(current_setting('request.jwt.claims', true), '')
        )::jsonb
      $$;
      alter function auth.jwt() owner to supabase_auth_admin;`,
    );
    for (const filename of migrations) migrate(filename);
    setPhase("fictional data setup");
    sql(source, read("tests/recovery/fixtures.sql"));
    setPhase("source access controls");
    sql(source, read("tests/recovery/verify-access.sql"));
    // Control run: wrong test arguments fail here, before any restore.
    setPhase("source write paths");
    sql(source, read("tests/recovery/verify-writes.sql"));
    setPhase("source repeated account deletions");
    repeatAccountDeletions(source);
    const before = snapshot(source);
    check(
      before.catalog.relations.length === 16 &&
        before.catalog.functions.length === 30,
      "Review the application inventory before extending this rehearsal",
    );
    check(
      before.catalog.roles.every((role) => !role.superuser && !role.bypassRls),
      "API roles must not bypass RLS",
    );
    for (const relation of before.catalog.relations) {
      check(
        relation.rls && before.rows[`public.${relation.name}`]?.length >= 2,
        "Every application table must have RLS and populated two-user fixtures",
      );
    }
    check(
      before.rows["auth.users"]?.length === 2,
      "Expected exactly two fictional account references",
    );
    check(
      before.rows["supabase_migrations.schema_migrations"]?.length ===
        migrations.length,
      "Missing migration history",
    );
    console.log(
      "Isolated source prepared: 16 populated application tables, two fictional users, access controls verified.",
    );

    setPhase("logical backup");
    docker([
      "exec",
      container,
      "pg_dump",
      "-U",
      "supabase_admin",
      "-d",
      source,
      "--format=custom",
      "--schema=public",
      "--schema=auth",
      "--schema=supabase_migrations",
      "--file=/tmp/lifeos-rehearsal.dump",
    ]);
    setPhase("empty restore target");
    sql(source, `create database ${target} template template0 owner postgres;`);
    // Preserve initdb's public-schema ACL baseline for pg_restore.
    check(
      sql(
        target,
        "select count(*) from pg_tables where schemaname in ('public','auth','supabase_migrations');",
      ) === "0",
      "Restore target must be empty",
    );
    setPhase("restore into the empty database");
    const archive = docker(
      ["exec", container, "cat", "/tmp/lifeos-rehearsal.dump"],
      { encoding: "buffer" },
    ).stdout;
    restoreArchive({ sql, docker, container }, target, archive);
    setPhase("restored data, schema and privileges");
    same(
      snapshot(target),
      before,
      "Restored data, schema or privileges differ (contents omitted)",
    );
    setPhase("restored access controls and writable owner flow");
    sql(target, read("tests/recovery/verify-access.sql"));
    setPhase("restored write paths and account deletion");
    sql(target, read("tests/recovery/verify-writes.sql"));
    setPhase("restored repeated account deletions");
    repeatAccountDeletions(target);
    same(
      snapshot(target).rows,
      before.rows,
      "Access and write checks must roll back their test writes",
    );
    setPhase("comparison sensitivity");
    verifyComparisonSensitivity({ sql, snapshot }, target, before);
    console.log(
      `Restore passed: all rows, schema definitions, constraints, indexes, triggers, rights and ${migrations.length} migration records match; owner/foreign/anonymous checks, restored write paths, account deletion and repeated account deletions passed; the comparison detected a changed amount, grant and CHECK.`,
    );
  },
);
