import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  mailCode,
  ownedRows,
  publicClient,
  removeFixture,
} from "../supabase/fixtures";
import { createPlanFixture } from "../supabase/plan-fixtures";
import { createTask } from "../supabase/task-fixtures";

let a: Awaited<ReturnType<typeof createPlanFixture>>;
let b: Awaited<ReturnType<typeof createPlanFixture>>;

beforeAll(async () => {
  a = await createPlanFixture();
  b = await createPlanFixture();
  await createTask(a, "Konto aufräumen", "2026-09-15");
  await createTask(b, "Bleibt erhalten", "2026-09-15");
  // A removed expense leaves an ID reservation that the deletion must clear too.
  const removed = randomUUID();
  for (const [operation, payload] of [
    [
      "create",
      {
        name: "Entfernt",
        amount: 1234,
        spent_on: "2026-09-15",
        category: "other",
      },
    ],
    ["delete", {}],
  ] as const) {
    const { error } = await a.client.rpc("mutate_money", {
      p_kind: "expense",
      p_operation: operation,
      p_id: removed,
      p_revision: 0,
      p_payload: payload,
    });
    if (error) throw new Error("Could not prepare a removed expense.");
  }
});
afterAll(async () => {
  for (const fixture of [a, b])
    if (fixture && (await ownedRows(fixture.id)).authUser)
      await removeFixture(fixture.id);
});

describe("delete_own_account", () => {
  it("is not available without a session", async () => {
    const { error } = await publicClient().rpc("delete_own_account");
    expect(error).not.toBeNull();
    expect((await ownedRows(a.id)).authUser).toBe(true);
  });

  it("refuses a session that did not just sign in with the password", async () => {
    const { error: requested } =
      await publicClient().auth.resetPasswordForEmail(b.email);
    expect(requested).toBeNull();
    const recovery = publicClient();
    const { error: verified } = await recovery.auth.verifyOtp({
      email: b.email,
      token: await mailCode(b.email, "Dein Code für ein neues LifeOS-Passwort"),
      type: "recovery",
    });
    expect(verified).toBeNull();
    const { error } = await recovery.rpc("delete_own_account");
    expect(error?.code).toBe("42501");
    expect((await ownedRows(b.id)).authUser).toBe(true);
  });

  it("removes the caller's auth user and every owned row, nothing else", async () => {
    const before = await ownedRows(a.id);
    for (const table of [
      "profiles",
      "onboarding",
      "goals",
      "tasks",
      "money_removals",
    ])
      expect(before.counts[table], table).toBeGreaterThan(0);
    const othersBefore = await ownedRows(b.id);

    const { error } = await a.client.rpc("delete_own_account");
    expect(error).toBeNull();

    const after = await ownedRows(a.id);
    expect(after.authUser).toBe(false);
    for (const [table, count] of Object.entries(after.counts))
      expect(count, table).toBe(0);
    expect(await ownedRows(b.id)).toEqual(othersBefore);
  });

  it("leaves a still valid access token nothing to read or write and no session, refresh token or identity", async () => {
    const c = await createPlanFixture();
    try {
      const tables = [
        "profiles",
        "onboarding",
        "incomes",
        "expenses",
        "goals",
      ] as const;
      for (const table of tables)
        expect(
          (await c.client.from(table).select("*")).data?.length,
          table,
        ).toBeGreaterThan(0);
      for (const [table, count] of Object.entries(authRows(c.id)))
        expect(count, table).toBeGreaterThan(0);

      expect((await c.client.rpc("delete_own_account")).error).toBeNull();

      // Same client: its access token stays formally valid until it expires.
      for (const table of tables) {
        const { data, error } = await c.client.from(table).select("*");
        expect(error, table).toBeNull();
        expect(data, table).toEqual([]);
      }
      // The app's profile write; no auth.users row is left to reference.
      const profile = await c.client.from("profiles").upsert(
        {
          user_id: c.id,
          display_name: "Alex Plans",
          time_zone: "Europe/Berlin",
          currency: "EUR",
        },
        { onConflict: "user_id" },
      );
      expect(profile.error?.code).toBe("23503");
      // The completed onboarding that money writes require went with the account.
      const expense = await c.client.rpc("mutate_money", {
        p_kind: "expense",
        p_operation: "create",
        p_id: randomUUID(),
        p_revision: 0,
        p_payload: {
          name: "Danach",
          amount: 1234,
          spent_on: "2026-09-15",
          category: "other",
        },
      });
      expect(expense.error?.code).toBe("42501");

      const after = await ownedRows(c.id);
      expect(after.authUser).toBe(false);
      for (const [table, count] of Object.entries(after.counts))
        expect(count, table).toBe(0);
      expect(authRows(c.id)).toEqual({
        sessions: 0,
        refresh_tokens: 0,
        identities: 0,
      });
    } finally {
      if ((await ownedRows(c.id)).authUser) await removeFixture(c.id);
    }
  });
});

// Kept below the cases: documents cite their line numbers.
import { spawnSync } from "node:child_process";
import {
  dockerCommand,
  isLocalDockerEndpoint,
  readDockerEndpoint,
} from "../../scripts/local-docker.mjs";

// What Auth itself keeps for one account; ownedRows counts only public tables.
function authRows(userId: string) {
  if (!isLocalDockerEndpoint(readDockerEndpoint()))
    throw new Error("Refusing auth row count outside local Docker.");
  const counts = ["sessions", "refresh_tokens", "identities"]
    .map(
      (table) =>
        `'${table}', (select count(*) from auth.${table} where user_id = '${userId}')`,
    )
    .join(", ");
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
    {
      input: `select json_build_object(${counts});`,
      encoding: "utf8",
      windowsHide: true,
      timeout: 15000,
    },
  );
  if (result.error || result.status !== 0)
    throw new Error("Could not count auth rows.");
  return JSON.parse(result.stdout) as Record<string, number>;
}
