import { check, read, same } from "./isolated-database.mjs";
import { request } from "./auth-rehearsal.mjs";
import { session } from "./recovery-refresh-sessions.mjs";

// HTTP status and GoTrue error code only; never tokens or bodies.
const observed = ({ status, data }) =>
  `HTTP ${status}, error_code ${
    typeof data?.error_code === "string" &&
    /^[a-z0-9_]{1,64}$/.test(data.error_code)
      ? data.error_code
      : "none"
  }`;

// Sessions from the backup on the restored target, before any fresh login.
// Tokens stay in memory; only outcomes are logged.
export async function endRestoredSessions({
  target,
  database,
  services,
  accounts,
}) {
  target.setPhase("restored backup sessions");
  // Characterization: without the runbook step a backup session renews here.
  const backup = await request(
    services.origin,
    "/token?grant_type=refresh_token",
    { body: { refresh_token: accounts[0].refresh } },
  );
  check(
    backup.status === 200,
    `Backup refresh token rejected before the session end: ${observed(backup)}`,
  );
  const renewed = session(backup, accounts[0]);
  same(
    await request(services.restOrigin, "/profiles?select=user_id", {
      token: renewed.access,
    }),
    { status: 200, data: [{ user_id: accounts[0].id }] },
    "A renewed backup session exposed the wrong profile",
  );

  target.setPhase("end all restored sessions");
  // As postgres, like the Supabase SQL editor; the count reads past RLS.
  target.sql(
    database,
    read("tests/recovery/end-restored-sessions.sql"),
    "postgres",
  );
  same(
    target.sql(
      database,
      "select (select count(*) from auth.sessions)+(select count(*) from auth.refresh_tokens);",
    ),
    "0",
    "Restored sessions remain after the session end",
  );
  for (const refreshToken of [accounts[1].refresh, renewed.refresh]) {
    const result = await request(
      services.origin,
      "/token?grant_type=refresh_token",
      { body: { refresh_token: refreshToken } },
    );
    check(
      result.status === 400 &&
        ["refresh_token_not_found", "session_not_found"].includes(
          result.data?.error_code,
        ) &&
        !result.data.access_token &&
        !result.data.refresh_token,
      `A backup session still renews after ending all restored sessions: ${observed(result)}`,
    );
  }
  console.log(
    "Restored backup sessions passed: a backup refresh token renews on the target until the runbook step ends all sessions; afterwards both backup refresh tokens are rejected and no session remains. Fresh logins follow.",
  );
}
