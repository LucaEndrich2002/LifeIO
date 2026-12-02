import assert from "node:assert/strict";
import test from "node:test";
import { sqlFailureLocator } from "../../scripts/isolated-database.mjs";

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
    "PL/pgSQL function ok_fn(text, integer[]) line 6 at RAISE",
  ].join("\n");
  const result = sqlFailureLocator(stderr);
  assert.equal(
    result,
    "SQL failed at input line 2, SQLSTATE P0001; PL/pgSQL: ok_fn(text, integer[]) line 6.",
  );
  assert.ok(!result.includes("bad"));
});
