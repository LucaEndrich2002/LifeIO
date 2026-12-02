import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import {
  dockerCommand,
  isLocalDockerEndpoint,
  readDockerEndpoint,
} from "../../scripts/local-docker.mjs";
import type { Database } from "../../src/types/database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.LIFEOS_TEST_SERVICE_KEY;
const mailUrl = process.env.LIFEOS_TEST_MAIL_URL;
if (!url || !publicKey || !serviceKey || !mailUrl)
  throw new Error("Use the local Supabase test runner.");
for (const endpoint of [url, mailUrl]) {
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(endpoint).hostname))
    throw new Error("Test fixtures require loopback endpoints.");
}
export const testMailUrl = mailUrl;
export const testSupabaseUrl = url;
export const testPublicKey = publicKey;
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
// Admin privileges are confined to fixture setup and removal on local Supabase.
const admin = createClient<Database>(url, serviceKey, options);
export const publicClient = () =>
  createClient<Database>(url, publicKey, options);
export const fixtureCredentials = () => ({
  email: `lifeos-test-${randomUUID()}@example.test`,
  password: `LifeOS-test-${randomUUID()}`,
});

export async function createFixture() {
  const credentials = fixtureCredentials();
  const { data, error } = await admin.auth.admin.createUser({
    ...credentials,
    email_confirm: true,
  });
  if (error || !data.user)
    throw new Error("Local auth fixture creation failed.");
  const client = publicClient();
  const login = await client.auth.signInWithPassword(credentials);
  if (login.error) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw new Error("Local auth fixture sign-in failed.");
  }
  return { ...credentials, id: data.user.id, client };
}

const ownedTables = [
  "ai_request_limits",
  "budgets",
  "calendar_events",
  "entity_links",
  "expenses",
  "goal_contributions",
  "goal_milestones",
  "goal_rates",
  "goals",
  "incomes",
  "money_removals",
  "notifications",
  "onboarding",
  "profiles",
  "tasks",
  "weekly_reviews",
] as const;

const fixtureId =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Deletion checks need a view past RLS: what is left of a synthetic account.
// Like the completion setup below, this reads through local psql; the service
// key stays limited to Auth admin calls.
export async function ownedRows(userId: string) {
  if (!fixtureId.test(userId) || !isLocalDockerEndpoint(readDockerEndpoint()))
    throw new Error("Refusing non-fixture row count.");
  const counts = ownedTables
    .map(
      (table) =>
        `'${table}', (select count(*) from public.${table} where user_id = '${userId}'::uuid)`,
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
      input: `select json_build_object(
        'authUser', exists (select 1 from auth.users where id = '${userId}'::uuid),
        'counts', json_build_object(${counts}));`,
      encoding: "utf8",
      windowsHide: true,
      timeout: 15000,
    },
  );
  if (result.error || result.status !== 0)
    throw new Error("Could not count fixture rows.");
  return JSON.parse(result.stdout) as {
    authUser: boolean;
    counts: Record<string, number>;
  };
}

export async function removeFixture(id: string) {
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) throw new Error("Could not remove a local auth fixture.");
}

// Only synthetic accounts may receive historical completion times for boundary
// tests. All tested application reads and mutations still use the user's client.
export async function setFixtureCompletionTime(
  userId: string,
  table: "tasks" | "goal_milestones",
  id: string,
  timestamp: string,
) {
  if (
    !fixtureId.test(userId) ||
    !fixtureId.test(id) ||
    !["tasks", "goal_milestones"].includes(table) ||
    !Number.isFinite(Date.parse(timestamp)) ||
    !isLocalDockerEndpoint(readDockerEndpoint())
  )
    throw new Error("Refusing non-fixture completion setup.");
  const account = await admin.auth.admin.getUserById(userId);
  if (
    account.error ||
    !/^lifeos-test-[0-9a-f-]+@example\.test$/.test(
      account.data.user?.email ?? "",
    )
  )
    throw new Error("Refusing non-fixture completion setup.");
  // No application grants are changed for test setup. Only allowlisted tables,
  // validated UUIDs and a canonical timestamp enter this local fixture query.
  const completedAt = new Date(timestamp).toISOString();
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
    ],
    {
      input: `do $$ begin
        update public.${table} set completed_at = '${completedAt}'::timestamptz
        where user_id = '${userId}'::uuid and id = '${id}'::uuid
          and exists (select 1 from auth.users where id = '${userId}'::uuid
            and email ~ '^lifeos-test-[0-9a-f-]+@example[.]test$');
        if not found then raise exception 'Fixture record missing'; end if;
      end $$;`,
      encoding: "utf8",
      windowsHide: true,
      timeout: 15000,
    },
  );
  if (result.error || result.status !== 0)
    throw new Error("Could not prepare fixture completion time.");
}

export async function removeFixtureByEmail(email: string) {
  if (!/^lifeos-test-[0-9a-f-]+@example\.test$/.test(email))
    throw new Error("Refusing non-fixture cleanup.");
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error) throw new Error("Could not locate a local auth fixture.");
    const user = data.users.find((candidate) => candidate.email === email);
    if (user) {
      await removeFixture(user.id);
      return;
    }
    if (data.users.length < 100) return;
  }
}

export async function mailCode(
  email: string,
  subject: string,
  // Wait until this many matching mails arrived and read the newest one.
  count = 1,
): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const response = await fetch(
      `${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    if (!response.ok) throw new Error("Local test inbox unavailable.");
    const result = (await response.json()) as {
      messages: { ID: string; Subject: string; Created: string }[];
    };
    const matches = result.messages
      .filter((item) => item.Subject === subject)
      .sort((a, b) => Date.parse(b.Created) - Date.parse(a.Created));
    const message = matches.length >= count ? matches[0] : undefined;
    if (message) {
      const content = (await fetch(
        `${mailUrl}/api/v1/message/${message.ID}`,
      ).then((value) => value.json())) as { Text: string; HTML: string };
      const code = (content.Text || content.HTML).match(/\b\d{6}\b/)?.[0];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("No confirmation code received in the local test inbox.");
}
