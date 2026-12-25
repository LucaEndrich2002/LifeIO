import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";
import {
  sqlFailureLocator,
  withIsolatedDatabase,
} from "../../scripts/isolated-database.mjs";

const unavailable = "SQL failed; location unavailable.";

test("names input line, SQLSTATE and block line without record contents", () => {
  const stderr = [
    "psql:<stdin>:41: ERROR:  P0001: owner restore-owner@example.test balance 280000 is wrong",
    "DETAIL:  restore-owner@example.test holds 280000",
    'CONTEXT:  SQL statement "select restore-owner@example.test, 280000"',
    "PL/pgSQL function inline_code_block line 23 at RAISE",
    "LOCATION:  exec_stmt_raise, pl_exec.c:3911",
  ].join("\n");
  const result = sqlFailureLocator(stderr);
  assert.equal(
    result,
    "SQL failed at input line 41, SQLSTATE P0001; PL/pgSQL: inline_code_block line 23.",
  );
  for (const secret of ["restore-owner@example.test", "280000", "is wrong"])
    assert.ok(!result.includes(secret));
});

test("lists nested frames in output order", () => {
  const stderr = [
    "psql:<stdin>:9: ERROR:  P0001: boom",
    "CONTEXT:  PL/pgSQL function public.delete_own_account() line 7 at RAISE",
    "PL/pgSQL function inline_code_block line 3 at PERFORM",
  ].join("\n");
  assert.equal(
    sqlFailureLocator(Buffer.from(stderr)),
    "SQL failed at input line 9, SQLSTATE P0001; PL/pgSQL: public.delete_own_account() line 7; inline_code_block line 3.",
  );
});

test("does not leak a unique-violation key value", () => {
  const stderr = [
    "psql:<stdin>:5: ERROR:  23505: duplicate key value violates unique constraint",
    "DETAIL:  Key (id)=(11111111-1111-1111-1111-111111111111) already exists.",
  ].join("\n");
  const result = sqlFailureLocator(stderr);
  assert.equal(result, "SQL failed at input line 5, SQLSTATE 23505.");
  assert.ok(!result.includes("1111"));
});

test("reports unavailable location for garbage input", () => {
  for (const input of ["", "garbage", undefined, null, Buffer.alloc(0)])
    assert.equal(sqlFailureLocator(input), unavailable);
});

test("drops frames with names outside the allowed set", () => {
  const stderr = [
    "psql:<stdin>:2: ERROR:  P0001: x",
    "PL/pgSQL function bad\"name'() line 4 at RAISE",
    "PL/pgSQL function ok_fn(text,integer[]) line 6 at RAISE",
  ].join("\n");
  const result = sqlFailureLocator(stderr);
  assert.equal(
    result,
    "SQL failed at input line 2, SQLSTATE P0001; PL/pgSQL: ok_fn(text,integer[]) line 6; 1 frame(s) withheld.",
  );
  assert.ok(!result.includes("bad"));
});

const canary = "fictional-canary-280000-must-not-escape";

test("frame-shaped text inside message, DETAIL and statement never leaks", () => {
  const result = sqlFailureLocator(
    [
      `psql:<stdin>:12: ERROR:  P0001: PL/pgSQL function leak_280000() line 4 at RAISE`,
      `DETAIL:  PL/pgSQL function leak_280000() line 5 at RAISE`,
      `CONTEXT:  SQL statement "PL/pgSQL function leak_280000() line 6 at RAISE"`,
      "PL/pgSQL function inline_code_block line 3 at RAISE",
      "LOCATION:  exec_stmt_raise, pl_exec.c:3911",
    ].join("\n"),
  );
  assert.ok(!result.includes("280000"), result);
  assert.match(result, /inline_code_block line 3/);
});

test("argument lists outside the allowed set are dropped and counted", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:2: ERROR:  P0001: x",
      "CONTEXT:  PL/pgSQL function f(jane doe 280000) line 4 at RAISE",
      'PL/pgSQL function f(text,"Foo") line 5 at RAISE',
      "PL/pgSQL function g(character varying[],double precision) line 6 at RAISE",
    ].join("\n"),
  );
  assert.equal(
    result,
    "SQL failed at input line 2, SQLSTATE P0001; PL/pgSQL: g(character varying[],double precision) line 6; 2 frame(s) withheld.",
  );
});

test("a forged head after a NOTICE cannot echo long digits", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:3: NOTICE:  00000: note",
      "psql:<stdin>:4111111111111111: ERROR:  SECRT: forged",
      "psql:<stdin>:9: ERROR:  P0001: real",
    ].join("\n"),
  );
  assert.ok(!result.includes("4111111111111111"));
  assert.match(result, /^SQL failed at input line 9, SQLSTATE P0001/);
});

test("line-only psql errors keep the line", () => {
  assert.equal(
    sqlFailureLocator("psql:<stdin>:7: error: connection to server was lost"),
    "SQL failed at input line 7.",
  );
});

// Runs the real harness with simulated subprocesses; psqlReply answers failing SQL.
async function failingRestore(t, psqlReply) {
  const container = "c".repeat(64);
  const calls = [];
  let name;
  const output = [];
  const subprocess = t.mock.method(
    childProcess,
    "spawnSync",
    (command, args, options) => {
      const operation = args[0] === "--host" ? args.slice(2) : args;
      calls.push(operation);
      if (operation[0] === "info") return { status: 0, stdout: "linux" };
      if (operation[0] === "create") {
        name = operation[operation.indexOf("--name") + 1];
        return { status: 0, stdout: container, stderr: canary };
      }
      if (operation[0] === "inspect")
        return {
          status: 0,
          stdout: operation[1] === "--format" ? name : "",
          stderr: "",
        };
      if (operation[0] === "exec" && operation.includes("psql")) {
        if (options.input === "show data_directory;")
          return {
            status: 0,
            stdout: "/var/lib/postgresql/data\n",
            stderr: "",
          };
        return psqlReply;
      }
      return { status: 0, stdout: "", stderr: canary };
    },
  );
  syncBuiltinESMExports();
  t.mock.method(console, "error", (...args) => output.push(...args));
  t.mock.method(console, "log", (...args) => output.push(...args));
  const previous = {
    exitCode: process.exitCode,
    DOCKER_CONTEXT: process.env.DOCKER_CONTEXT,
    DOCKER_HOST: process.env.DOCKER_HOST,
  };
  let exitCode;
  try {
    delete process.env.DOCKER_CONTEXT;
    process.env.DOCKER_HOST = "tcp://127.0.0.1:2375";
    process.exitCode = undefined;
    await withIsolatedDatabase("restore", async () => {});
    exitCode = process.exitCode;
  } finally {
    subprocess.mock.restore();
    syncBuiltinESMExports();
    process.exitCode = previous.exitCode;
    for (const key of ["DOCKER_CONTEXT", "DOCKER_HOST"]) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
  return {
    psql: calls.find((op) => op[0] === "exec" && op.includes("psql")),
    text: output.join("\n"),
    exitCode,
  };
}

const realisticStderr = [
  `psql:<stdin>:8: ERROR:  P0001: ${canary}`,
  `DETAIL:  ${canary}`,
  `CONTEXT:  SQL statement "select '${canary}'"`,
  "PL/pgSQL function inline_code_block line 2 at SQL statement",
  "LOCATION:  exec_stmt_raise, pl_exec.c:3911",
].join("\n");

test("harness passes -f - and VERBOSITY and prints only the locator", async (t) => {
  const run = await failingRestore(t, {
    status: 3,
    stdout: canary,
    stderr: realisticStderr,
  });
  assert.ok(run.psql.join(" ").includes("--set VERBOSITY=verbose"));
  assert.equal(run.psql[run.psql.indexOf("-f") + 1], "-");
  assert.ok(
    run.text.includes(
      "SQL failed at input line 8, SQLSTATE P0001; PL/pgSQL: inline_code_block line 2.",
    ),
    run.text,
  );
  assert.ok(!run.text.includes(canary));
});

test("harness reports a psql spawn error without stderr", async (t) => {
  const run = await failingRestore(t, {
    error: new Error(canary),
    status: null,
    stdout: "",
    stderr: realisticStderr,
  });
  assert.ok(run.text.includes("SQL command did not complete."), run.text);
  assert.ok(!run.text.includes(canary));
  assert.equal(run.exitCode, 1);
});

const frame = (n, text = "a()", at = "RAISE") =>
  `PL/pgSQL function ${text} line ${n} at ${at}`;

test("oversized line numbers and identifiers are dropped and counted", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:1: ERROR:  P0001: x",
      frame("4111111111111111"),
      frame(3, `${"a".repeat(70)}()`),
      frame(4, "ok()"),
    ].join("\n"),
  );
  assert.equal(
    result,
    "SQL failed at input line 1, SQLSTATE P0001; PL/pgSQL: ok() line 4; 2 frame(s) withheld.",
  );
});

test("a head-like string inside a NOTICE message is not the head", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:3: NOTICE:  00000: x psql:<stdin>:4: ERROR:  SECRT: y",
      "psql:<stdin>:9: ERROR:  P0001: real",
    ].join("\n"),
  );
  assert.equal(result, "SQL failed at input line 9, SQLSTATE P0001.");
});

test("an error without SQLSTATE never echoes its message", () => {
  assert.equal(
    sqlFailureLocator("psql:<stdin>:4: ERROR:  owner jane has 280000: x"),
    "SQL failed at input line 4.",
  );
});

test("at most five distinct frames are listed", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:1: ERROR:  P0001: x",
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => frame(n, `f${n}()`)),
    ].join("\n"),
  );
  assert.match(result, /f5\(\) line 5\.$/);
  assert.ok(!result.includes("f6") && !result.includes("f7"));
});

test("the withheld count is capped", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:1: ERROR:  P0001: x",
      ...Array.from({ length: 12 }, (_, n) => frame(n, "Bad Name()")),
    ].join("\n"),
  );
  assert.equal(
    result,
    "SQL failed at input line 1, SQLSTATE P0001; 9+ frame(s) withheld.",
  );
});

test("a frame with trailing text after the statement kind is dropped", () => {
  const result = sqlFailureLocator(
    ["psql:<stdin>:1: ERROR:  P0001: x", frame(4, "a()", "RAISE 280000")].join(
      "\n",
    ),
  );
  assert.ok(!result.includes("280000"));
  assert.match(result, /1 frame\(s\) withheld\.$/);
});

test("identifiers longer than PostgreSQL allows are withheld", () => {
  for (const name of [`f(${"t".repeat(64)})`, `${"s".repeat(64)}.f()`]) {
    const result = sqlFailureLocator(
      ["psql:<stdin>:1: ERROR:  P0001: x", frame(2, name)].join("\n"),
    );
    assert.equal(
      result,
      "SQL failed at input line 1, SQLSTATE P0001; 1 frame(s) withheld.",
    );
  }
});

test("100 arguments are listed and 101 are withheld", () => {
  const args = (n) => `f(${Array(n).fill("t").join(",")})`;
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:1: ERROR:  P0001: x",
      frame(2, args(100)),
      frame(3, args(101)),
    ].join("\n"),
  );
  assert.ok(result.includes(`${args(100)} line 2`));
  assert.ok(!result.includes("line 3"));
  assert.match(result, /1 frame\(s\) withheld\.$/);
});

test("frames before the real error line are ignored", () => {
  const result = sqlFailureLocator(
    [
      "psql:<stdin>:3: NOTICE:  00000: note",
      "CONTEXT:  PL/pgSQL function inline_code_block line 2 at RAISE",
      "psql:<stdin>:9: ERROR:  P0001: real",
    ].join("\n"),
  );
  assert.equal(result, "SQL failed at input line 9, SQLSTATE P0001.");
});
