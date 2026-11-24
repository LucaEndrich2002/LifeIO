import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(
  new URL("../../scripts/db-network.mjs", import.meta.url),
);
const canary = "fictional-network-secret-must-not-escape";
const localHost = "tcp://127.0.0.1:2375";
const contextArgs = [
  "context",
  "inspect",
  "--format",
  "{{json .Endpoints.docker.Host}}",
];
const inspectArgs = ["network", "inspect", "lifeos-local"];
const bindingOption = "com.docker.network.bridge.host_binding_ipv4";
const createArgs = [
  "network",
  "create",
  "--driver",
  "bridge",
  "--opt",
  `${bindingOption}=127.0.0.1`,
  "lifeos-local",
];
const validNetwork = {
  Driver: "bridge",
  Options: { [bindingOption]: "127.0.0.1" },
};
const localMessage = "Select a local Docker context. No daemon was contacted.";
const configMessage =
  "The lifeos-local network must use the bridge driver and bind published ports to 127.0.0.1. No existing network was modified.";
const successMessage =
  "LifeOS Docker network verified: default binding is 127.0.0.1. Verify host ports after the first start.";
const ok = (stdout) => ({ status: 0, stdout, stderr: canary });
const failed = { status: 1, stdout: canary, stderr: canary };
const validInspection = ok(JSON.stringify([validNetwork]));

function runNetwork(calls, env = { DOCKER_HOST: localHost }) {
  // Run the real entry point, replacing every subprocess before it is imported.
  // The complete call sequence also rejects any unexpected network mutation.
  const source = `
    import assert from "node:assert/strict";
    import childProcess from "node:child_process";
    import { syncBuiltinESMExports } from "node:module";
    for (const key of Object.keys(process.env))
      if (key.startsWith("DOCKER_")) delete process.env[key];
    Object.assign(process.env, ${JSON.stringify(env)});
    const calls = ${JSON.stringify(calls)};
    let index = 0;
    childProcess.spawnSync = (command, args, options) => {
      assert.equal(command, process.platform === "win32" ? "docker.exe" : "docker");
      const expected = calls[index++];
      assert.ok(expected, "Unexpected Docker call");
      assert.deepEqual(args, expected[0]);
      assert.equal(options.timeout, 15_000);
      assert.equal(options.windowsHide, true);
      assert.equal(options.encoding, "utf8");
      return expected[1];
    };
    process.on("exit", () => assert.equal(index, calls.length, "Incomplete Docker call sequence"));
    syncBuiltinESMExports();
  `;
  const result = spawnSync(
    process.execPath,
    ["--import", `data:text/javascript,${encodeURIComponent(source)}`, entry],
    { encoding: "utf8", windowsHide: true, timeout: 15_000 },
  );
  assert.equal(result.error, undefined);
  assert.ok(!result.stdout.includes(canary));
  assert.ok(!result.stderr.includes(canary));
  return result;
}

function expectBlocked(calls, message, env) {
  const result = runNetwork(calls, env);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr.trim(), message);
}

function expectVerified(calls, env) {
  const result = runNetwork(calls, env);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.equal(result.stdout.trim(), successMessage);
}

test("network setup rejects remote and unknown host endpoints before subprocesses", () => {
  for (const endpoint of [
    "tcp://example.test:2375",
    "ssh://example.test",
    "npipe:////example.test/pipe/docker_engine",
    "tcp://127.0.0.1.example.test:2375",
    `tcp://${canary}@127.0.0.1:2375`,
    `https://127.0.0.1:2375/${canary}`,
  ]) {
    expectBlocked([], localMessage, { DOCKER_HOST: endpoint });
  }
});

test("network setup stops on unavailable or invalid context output", () => {
  for (const reply of [
    failed,
    { ...failed, status: null },
    ok(canary),
    ok("null"),
  ]) {
    expectBlocked([[contextArgs, reply]], localMessage, {});
  }
});

test("a remote named context overrides a local host and prevents daemon access", () => {
  expectBlocked(
    [
      [
        contextArgs.toSpliced(2, 0, "fictional-remote"),
        ok(JSON.stringify("tcp://example.test:2375")),
      ],
    ],
    localMessage,
    { DOCKER_CONTEXT: "fictional-remote", DOCKER_HOST: localHost },
  );
});

test("a local named context takes precedence over a remote host", () => {
  expectVerified(
    [
      [
        contextArgs.toSpliced(2, 0, "fictional-local"),
        ok(JSON.stringify(localHost)),
      ],
      [inspectArgs, validInspection],
    ],
    {
      DOCKER_CONTEXT: "fictional-local",
      DOCKER_HOST: "tcp://example.test:2375",
    },
  );
});

test("supported local transports retain a valid existing network without mutation", () => {
  for (const endpoint of [
    localHost,
    "tcp://[::1]:2375",
    "tcp://localhost:2375",
    "unix:///var/run/docker.sock",
    "npipe:////./pipe/docker_engine",
  ]) {
    expectVerified([[inspectArgs, validInspection]], { DOCKER_HOST: endpoint });
  }
});

test("the default context is resolved before inspecting an existing network", () => {
  expectVerified(
    [
      [contextArgs, ok(JSON.stringify(localHost))],
      [inspectArgs, validInspection],
    ],
    {},
  );
});

test("unsafe existing networks are rejected without repair or removal", () => {
  for (const network of [
    { ...validNetwork, Driver: "host" },
    { ...validNetwork, Options: {} },
    { ...validNetwork, Options: { [bindingOption]: "0.0.0.0" } },
    { ...validNetwork, Options: { [bindingOption]: "::" } },
  ]) {
    expectBlocked(
      [[inspectArgs, ok(JSON.stringify([network]))]],
      configMessage,
    );
  }
});

test("malformed inspection output is withheld and never treated as a safe network", () => {
  for (const output of [canary, "null", "{}", "[]", "[null]"]) {
    expectBlocked([[inspectArgs, ok(output)]], configMessage);
  }
});

test("failed network creation stops without follow-up operations or raw errors", () => {
  expectBlocked(
    [
      [inspectArgs, failed],
      [createArgs, failed],
    ],
    "Cannot create the LifeOS network. Check Docker Desktop.",
  );
});

test("creation requests a loopback bridge and verifies the resulting network", () => {
  expectVerified([
    [inspectArgs, failed],
    [createArgs, ok(canary)],
    [inspectArgs, validInspection],
  ]);
});

test("a successful create response cannot bypass configuration verification", () => {
  expectBlocked(
    [
      [inspectArgs, failed],
      [createArgs, ok(canary)],
      [inspectArgs, ok(JSON.stringify([{ ...validNetwork, Options: {} }]))],
    ],
    configMessage,
  );
});

test("failed reinspection remains a failure even with plausible stdout", () => {
  expectBlocked(
    [
      [inspectArgs, failed],
      [createArgs, ok(canary)],
      [inspectArgs, { ...validInspection, status: 1 }],
    ],
    configMessage,
  );
});
