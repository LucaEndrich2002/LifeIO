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
    for (const table of ["profiles", "onboarding", "goals", "tasks"])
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
});
