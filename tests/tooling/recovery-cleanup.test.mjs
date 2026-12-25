import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";
import { withIsolatedDatabase } from "../../scripts/isolated-database.mjs";

const endpoint = "tcp://127.0.0.1:2375";
const contextName = "fictional-cleanup-context";
const container = "c".repeat(64);
const network = "d".repeat(64);
const canary = "fictional-cleanup-secret-must-not-escape";
const ok = (stdout = "") => ({ status: 0, stdout, stderr: canary });
const failed = { status: 1, stdout: canary, stderr: canary };
const containerCleanup = ["inspect", "rm"];
const networkCleanup = ["network-inspect", "network-rm"];

for (const scenario of [
  {
    name: "owned resources are removed in dependency order",
    tail: [...containerCleanup, ...networkCleanup],
  },
  {
    name: "changed container label prevents all removal",
    replies: { inspect: ok(canary) },
    tail: ["inspect"],
    cleanupFails: true,
  },
  {
    name: "unavailable container ownership prevents all removal",
    replies: { inspect: { ...failed, status: null } },
    tail: ["inspect"],
    cleanupFails: true,
  },
  {
    name: "failed container removal preserves the network",
    replies: { rm: failed },
    tail: containerCleanup,
    cleanupFails: true,
  },
  {
    name: "changed network label prevents network removal",
    replies: { "network-inspect": ok(canary) },
    tail: [...containerCleanup, "network-inspect"],
    cleanupFails: true,
  },
  {
    name: "unavailable network ownership prevents network removal",
    replies: { "network-inspect": failed },
    tail: [...containerCleanup, "network-inspect"],
    cleanupFails: true,
  },
  {
    name: "failed network removal is reported",
    replies: { "network-rm": failed },
    tail: [...containerCleanup, ...networkCleanup],
    cleanupFails: true,
  },
  {
    name: "failed container creation cleans only the owned network",
    replies: { create: failed },
    creationFails: true,
    tail: networkCleanup,
  },
  {
    name: "partial allocation still refuses a changed network label",
    replies: { create: failed, "network-inspect": ok(canary) },
    creationFails: true,
    tail: ["network-inspect"],
    cleanupFails: true,
  },
  {
    name: "offline rehearsal cleans only its own container",
    kind: "restore",
    tail: containerCleanup,
  },
  ...["network", "container"].flatMap((resource) =>
    [
      { description: "empty", id: "" },
      { description: "name", id: canary },
      { description: "short hex", id: "a".repeat(12) },
      { description: "option-like", id: "--all" },
      { description: "multiple IDs", id: `${container}\n${network}` },
    ].map(({ description, id }) => ({
      name: `invalid ${resource} ID (${description}) never becomes a cleanup target`,
      replies: {
        [resource === "network" ? "network-create" : "create"]: ok(id),
      },
      allocationFails: resource,
      tail: resource === "network" ? [] : networkCleanup,
    })),
  ),
]) {
  test(`recovery cleanup: ${scenario.name}`, async (t) => {
    // Stop the real harness during allocation or at the simulated container start.
    // Every subprocess is replaced; no Docker or database is used, even for rm.
    const kind = scenario.kind ?? "auth-source";
    const label = `io.lifeos.${kind}-rehearsal`;
    const networked = kind === "auth-source";
    const calls = [];
    const output = [];
    const previousExitCode = process.exitCode;
    const previousContext = process.env.DOCKER_CONTEXT;
    const previousHost = process.env.DOCKER_HOST;
    const previousListeners = ["SIGINT", "SIGTERM"].map((signal) =>
      process.listeners(signal),
    );
    let name;
    let ranScenario = false;
    const subprocess = t.mock.method(
      childProcess,
      "spawnSync",
      (command, args, options) => {
        const operation = args[0] === "--host" ? args.slice(2) : args;
        const key =
          operation[0] === "network" ? `network-${operation[1]}` : operation[0];
        calls.push({ command, args, options, operation, key });
        if (key === "create") name = operation[operation.indexOf("--name") + 1];
        if (key === "network-create") name = operation.at(-1);
        return (
          {
            context: ok(JSON.stringify(endpoint)),
            info: ok("linux"),
            image: ok(),
            version: ok("28.0.0"),
            "network-create": ok(network),
            create: ok(container),
            start: failed,
            inspect: ok(name),
            rm: ok(),
            "network-inspect": ok(name),
            "network-rm": ok(),
            ...scenario.replies,
          }[key] ?? failed
        );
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
      process.env.DOCKER_CONTEXT = contextName;
      process.env.DOCKER_HOST = "tcp://example.test:2375";
      await withIsolatedDatabase(kind, async () => {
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
    assert.match(name, new RegExp(`^lifeos-${kind}-[a-f0-9-]{36}$`));
    assert.deepEqual(
      calls.map(({ key }) => key),
      [
        "context",
        "info",
        "image",
        ...(networked ? ["version", "network-create"] : []),
        ...(scenario.allocationFails === "network" ? [] : ["create"]),
        ...(scenario.creationFails || scenario.allocationFails
          ? []
          : ["start"]),
        ...scenario.tail,
      ],
    );
    assert.deepEqual(calls[0].args, [
      "context",
      "inspect",
      contextName,
      "--format",
      "{{json .Endpoints.docker.Host}}",
    ]);
    for (const { command, args, options } of calls) {
      assert.equal(
        command,
        process.platform === "win32" ? "docker.exe" : "docker",
      );
      assert.equal(options.windowsHide, true);
      if (args[0] !== "--host") continue;
      assert.deepEqual(args.slice(0, 2), ["--host", endpoint]);
      assert.equal(options.env.DOCKER_CONTEXT, undefined);
      assert.equal(options.env.DOCKER_HOST, undefined);
      assert.equal(options.timeout, 30_000);
    }
    const create = calls.find(({ key }) => key === "create")?.operation;
    if (create) {
      assert.equal(create[create.indexOf("--label") + 1], `${label}=${name}`);
      assert.ok(create.includes("--pull=never"));
    }
    if (networked) {
      if (create)
        assert.equal(create[create.indexOf("--network") + 1], network);
      const allocation = calls.find(
        ({ key }) => key === "network-create",
      ).operation;
      assert.equal(
        allocation[allocation.indexOf("--label") + 1],
        `${label}=${name}`,
      );
    } else assert.ok(create.includes("--network=none"));
    const expectedCleanup = {
      inspect: [
        "inspect",
        "--format",
        `{{index .Config.Labels "${label}"}}`,
        container,
      ],
      rm: ["rm", "--force", "--volumes", container],
      "network-inspect": [
        "network",
        "inspect",
        "--format",
        `{{index .Labels "${label}"}}`,
        network,
      ],
      "network-rm": ["network", "rm", network],
    };
    for (const call of calls.slice(calls.length - scenario.tail.length)) {
      assert.deepEqual(call.operation, expectedCleanup[call.key]);
    }
    const phase =
      scenario.allocationFails === "network"
        ? "private CLI network creation"
        : "isolated container creation";
    assert.ok(output.join("\n").includes(`failed during ${phase}.`));
    if (scenario.allocationFails) {
      assert.ok(
        output
          .join("\n")
          .includes(
            `Invalid ${scenario.allocationFails} ID; inspect only the rehearsal ${scenario.allocationFails} ${name}.`,
          ),
      );
    }
    assert.equal(
      output
        .join("\n")
        .includes("Cleanup failed; inspect only the rehearsal container"),
      !!scenario.cleanupFails,
    );
    if (scenario.cleanupFails) assert.ok(output.join("\n").includes(name));
    assert.ok(!output.join("\n").includes(canary));
    assert.deepEqual(
      ["SIGINT", "SIGTERM"].map((signal) => process.listeners(signal)),
      previousListeners,
    );
  });
}
