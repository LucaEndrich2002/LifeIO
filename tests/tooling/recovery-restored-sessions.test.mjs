import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import test from "node:test";
import { endRestoredSessions } from "../../scripts/recovery-restored-sessions.mjs";

const database = "lifeos_restore_target";
const endSql = readFileSync(
  new URL("../../tests/recovery/end-restored-sessions.sql", import.meta.url),
  "utf8",
);
const accounts = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    refresh: "fictional-backup-refresh-one",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    refresh: "fictional-backup-refresh-two",
  },
];
const base64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const accessToken = (sub, session) =>
  [
    base64url({ alg: "HS256", typ: "JWT" }),
    base64url({ sub, role: "authenticated", session_id: session }),
    "fictional-signature",
  ].join(".");

// A stand-in for restored Auth and the Data API. Backup refresh tokens renew
// until the session-end SQL runs as postgres (unless `ignoreEnd`), or never
// (`rejectBackup`).
async function rehearse(
  t,
  { ignoreEnd = false, remaining = "0", rejectBackup = false } = {},
) {
  const sessions = new Map(
    rejectBackup
      ? []
      : accounts.map((account, index) => [
          account.refresh,
          {
            sub: account.id,
            session: `0000000${index}-0000-4000-8000-000000000000`,
          },
        ]),
  );
  const access = new Map();
  const events = [];
  let ended = false;
  let issued = 0;
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const reply = (status, data) =>
      res
        .writeHead(status, { "Content-Type": "application/json" })
        .end(JSON.stringify(data));
    if (req.url === "/token?grant_type=refresh_token") {
      const { refresh_token: token } = JSON.parse(Buffer.concat(chunks));
      const found = sessions.get(token);
      events.push(["refresh", token, found && !ended ? 200 : 400]);
      if (!found || ended)
        return reply(400, { error_code: "refresh_token_not_found" });
      const next = `fictional-rotated-refresh-${++issued}`;
      const minted = accessToken(found.sub, found.session);
      sessions.set(next, found);
      access.set(minted, found.sub);
      return reply(200, {
        access_token: minted,
        refresh_token: next,
        user: { id: found.sub },
      });
    }
    if (req.url === "/profiles?select=user_id") {
      const sub = access.get(
        req.headers.authorization?.replace(/^Bearer /, ""),
      );
      events.push(["profiles", sub]);
      return reply(200, sub ? [{ user_id: sub }] : []);
    }
    reply(404, {});
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = () => `http://127.0.0.1:${server.address().port}`;
  const output = [];
  t.mock.method(console, "log", (...args) => output.push(...args));
  const target = {
    setPhase: (phase) => events.push(["phase", phase]),
    sql: (where, query, role) => {
      events.push([
        "sql",
        where,
        query === endSql ? "end-sessions" : query,
        role,
      ]);
      if (query === endSql && role === "postgres" && !ignoreEnd) ended = true;
      return query === endSql ? "" : remaining;
    },
  };
  const run = endRestoredSessions({
    target,
    database,
    services: { origin, restOrigin: origin },
    accounts,
  });
  return { run, events, output };
}

test("a restore ends every backup session with the runbook SQL run as postgres", async (t) => {
  const { run, events, output } = await rehearse(t);
  await run;
  assert.deepEqual(events, [
    ["phase", "restored backup sessions"],
    // Characterization: without the step a backup session renews on the target.
    ["refresh", accounts[0].refresh, 200],
    ["profiles", accounts[0].id],
    ["phase", "end all restored sessions"],
    ["sql", database, "end-sessions", "postgres"],
    [
      "sql",
      database,
      "select (select count(*) from auth.sessions)+(select count(*) from auth.refresh_tokens);",
      undefined,
    ],
    ["refresh", accounts[1].refresh, 400],
    ["refresh", "fictional-rotated-refresh-1", 400],
  ]);
  const log = output.join("\n");
  assert.ok(!log.includes("fictional-"), "No token reaches the log");
});

test("a backup session that still renews after the session end fails the drill", async (t) => {
  const { run } = await rehearse(t, { ignoreEnd: true });
  // Status and error code only: the tokens of the 200 response stay out.
  await assert.rejects(run, {
    message:
      "A backup session still renews after ending all restored sessions: HTTP 200, error_code none",
  });
});

test("a backup refresh token rejected before the session end names status and error code", async (t) => {
  const { run, events } = await rehearse(t, { rejectBackup: true });
  await assert.rejects(run, {
    message:
      "Backup refresh token rejected before the session end: HTTP 400, error_code refresh_token_not_found",
  });
  assert.deepEqual(events, [
    ["phase", "restored backup sessions"],
    ["refresh", accounts[0].refresh, 400],
  ]);
});

test("sessions left in Auth after the session end fail the drill", async (t) => {
  const { run, events } = await rehearse(t, { remaining: "1" });
  await assert.rejects(run, {
    message: "Restored sessions remain after the session end",
  });
  assert.equal(events.filter(([kind]) => kind === "refresh").length, 1);
});

test("the runbook SQL deletes every refresh token and session in one transaction", () => {
  const statements = endSql
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("--"));
  assert.deepEqual(statements, [
    "begin;",
    "delete from auth.refresh_tokens;",
    "delete from auth.sessions;",
    "commit;",
  ]);
});
