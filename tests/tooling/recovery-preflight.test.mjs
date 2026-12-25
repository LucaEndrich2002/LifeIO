import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";
import { withIsolatedDatabase } from "../../scripts/isolated-database.mjs";

const canary = "fictional-docker-secret-must-not-escape";
const endpoint = "tcp://127.0.0.1:2375";
const ok = (stdout = "") => ({ status: 0, stdout, stderr: canary });
const failed = { status: 1, stdout: canary, stderr: canary };
const context = ["context"];
const engine = [...context, "info"];
const image = [...engine, "image"];
const version = [...image, "version"];
const readCommands = {
  context: [
    "context",
    "inspect",
    "--format",
    "{{json .Endpoints.docker.Host}}",
  ],
  info: ["info", "--format", "{{.OSType}}"],
  image: ["image", "inspect", "public.ecr.aws/supabase/postgres:17.6.1.167"],
  version: ["version", "--format", "{{.Server.Version}}"],
};

for (const scenario of [
  {
    name: "unreadable context",
    replies: { context: failed },
    calls: context,
    phase: "local environment validation",
    message: "Docker context unavailable.",
  },
  {
    name: "remote context",
    replies: { context: ok(JSON.stringify("tcp://example.test:2375")) },
    calls: context,
    phase: "local environment validation",
    message: "A local Docker endpoint is required",
  },
  ...[
    ["stopped engine", failed],
    ["missing executable", { ...failed, error: new Error(canary) }],
    ["timed out engine", { ...failed, error: new Error(canary), status: null }],
  ].map(([name, reply]) => ({
    name,
    replies: { info: reply },
    calls: engine,
    phase: "local Docker engine check",
    message: "Local Docker engine unavailable.",
  })),
  {
    name: "Windows-container engine",
    replies: { info: ok("windows\n") },
    calls: engine,
    phase: "local Docker engine check",
    message: "A Linux-container Docker engine is required.",
  },
  {
    name: "unavailable local image",
    replies: { image: failed },
    calls: image,
    phase: "local PostgreSQL image check",
    message: "Required PostgreSQL image unavailable locally.",
  },
  {
    name: "unavailable server version",
    replies: { version: failed },
    calls: version,
    phase: "local Docker version check",
    message: "Docker server version unavailable.",
  },
  ...["27.9.0", canary].map((value) => ({
    name: value === canary ? "malformed server version" : "old server version",
    replies: { version: ok(value) },
    calls: version,
    phase: "local Docker version check",
    message: "Networked rehearsal requires Docker 28+",
  })),
  {
    name: "valid networked prerequisites reach network creation",
    replies: {},
    calls: [...version, "network"],
    phase: "private CLI network creation",
    message: "Command failed",
  },
  {
    name: "offline SQL rehearsal needs no network version check",
    kind: "restore",
    replies: {},
    calls: [...image, "create"],
    phase: "isolated container creation",
    message: "Command failed",
  },
]) {
  test(`recovery preflight: ${scenario.name}`, async (t) => {
    // Exercise the real harness while replacing every subprocess. All supplied
    // values are fictional; no daemon, network, container or provider is used.
    const calls = [];
    const output = [];
    const previousExitCode = process.exitCode;
    const previousContext = process.env.DOCKER_CONTEXT;
    const previousHost = process.env.DOCKER_HOST;
    const previousListeners = ["SIGINT", "SIGTERM"].map((signal) =>
      process.listeners(signal),
    );
    let ranScenario = false;
    const replies = {
      context: ok(JSON.stringify(endpoint)),
      info: ok("linux\n"),
      image: ok(),
      version: ok("28.0.0\n"),
      ...scenario.replies,
    };
    const subprocess = t.mock.method(
      childProcess,
      "spawnSync",
      (_cmd, args, options) => {
        calls.push({ args, options });
        const operation = args[0] === "--host" ? args[2] : args[0];
        // Stop even valid prerequisites at the first resource-creation boundary.
        return replies[operation] ?? failed;
      },
    );
    syncBuiltinESMExports();
    const stderr = t.mock.method(console, "error", (...args) =>
      output.push(...args),
    );
    const stdout = t.mock.method(console, "log", (...args) =>
      output.push(...args),
    );
    let exitCode;
    try {
      delete process.env.DOCKER_CONTEXT;
      delete process.env.DOCKER_HOST;
      await withIsolatedDatabase(scenario.kind ?? "auth-source", async () => {
        ranScenario = true;
      });
      exitCode = process.exitCode;
    } finally {
      subprocess.mock.restore();
      syncBuiltinESMExports();
      stderr.mock.restore();
      stdout.mock.restore();
      process.exitCode = previousExitCode;
      for (const [key, value] of [
        ["DOCKER_CONTEXT", previousContext],
        ["DOCKER_HOST", previousHost],
      ]) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
    assert.equal(exitCode, 1);
    assert.equal(ranScenario, false);
    assert.deepEqual(
      calls.map(({ args }) => (args[0] === "--host" ? args[2] : args[0])),
      scenario.calls,
    );
    assert.deepEqual(calls[0].args, readCommands.context);
    for (const { args, options } of calls.slice(1)) {
      assert.deepEqual(args.slice(0, 2), ["--host", endpoint]);
      if (readCommands[args[2]])
        assert.deepEqual(args.slice(2), readCommands[args[2]]);
      else if (args[2] === "network")
        assert.deepEqual(args.slice(2, 4), ["network", "create"]);
      else assert.equal(args[2], "create");
      assert.equal(options.env.DOCKER_CONTEXT, undefined);
      assert.equal(options.env.DOCKER_HOST, undefined);
      assert.equal(options.timeout, 30000);
    }
    assert.ok(output.join("\n").includes(`failed during ${scenario.phase}.`));
    assert.ok(output.join("\n").includes(scenario.message));
    assert.equal(output.join("\n").includes(canary), false);
    assert.deepEqual(
      ["SIGINT", "SIGTERM"].map((signal) => process.listeners(signal)),
      previousListeners,
    );
  });
}
