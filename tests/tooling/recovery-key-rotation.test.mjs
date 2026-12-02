import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";
import { withIsolatedDatabase } from "../../scripts/isolated-database.mjs";

const endpoint = "tcp://127.0.0.1:2375";
const canary = "fictional-rotation-secret-must-not-escape";
const container = "c".repeat(64);
const network = "d".repeat(64);
const ok = (stdout = "") => ({ status: 0, stdout, stderr: canary });

// Runs the real harness up to its Auth services and a signing-key rotation.
// Every subprocess is simulated; no Docker, database or network is used.
async function rehearse(t, kind, { changedLabel, rotate = true } = {}) {
  const label = `io.lifeos.${kind}-rehearsal`;
  const ports = [
    9999,
    8025,
    3001,
    ...(kind === "browser-target" ? [8000] : []),
  ];
  const calls = [];
  const output = [];
  const ids = new Map();
  let name;
  let marks;
  const labelOf = (id) =>
    changedLabel && ids.get(id) === changedLabel ? canary : name;
  const reply = (operation, input) => {
    const [command, ...rest] = operation;
    if (command === "info") return ok("linux");
    if (command === "version") return ok("28.0.0");
    if (command === "image" || command === "start" || command === "rm")
      return ok();
    if (command === "network" && rest[0] === "create") {
      name = operation.at(-1);
      return ok(network);
    }
    if (command === "network")
      return rest[1] === "--format"
        ? ok(name)
        : ok(
            JSON.stringify([
              {
                Id: network,
                Labels: { [label]: name },
                Driver: "bridge",
                Internal: false,
                Options: {
                  "com.docker.network.bridge.enable_ip_masquerade": "false",
                  "com.docker.network.bridge.gateway_mode_ipv4": "nat",
                },
                Containers: { [container]: {} },
              },
            ]),
          );
    if (command === "create") {
      const created = operation[operation.indexOf("--name") + 1];
      if (created === name) return ok(container);
      const id = (ids.size + 1).toString(16).padStart(64, "0");
      ids.set(id, created.slice(name.length + 1));
      return ok(id);
    }
    if (command === "exec")
      return ok(
        input === "show data_directory;" ? "/var/lib/postgresql/data\n" : "",
      );
    if (command === "inspect" && rest[0] === "--format")
      return ok(rest[2] === container ? name : labelOf(rest[2]));
    if (command === "inspect" && rest[0] === container)
      return ok(
        JSON.stringify([
          {
            Id: container,
            State: { Running: true },
            Config: { Labels: { [label]: name } },
            NetworkSettings: {
              Networks: { [name]: { NetworkID: network } },
              Ports: Object.fromEntries(
                ports.map((port, index) => [
                  `${port}/tcp`,
                  [{ HostIp: "127.0.0.1", HostPort: String(41000 + index) }],
                ]),
              ),
            },
          },
        ]),
      );
    if (command === "inspect" && ids.has(rest[0]))
      return ok(
        JSON.stringify([
          {
            Id: rest[0],
            State: { Running: true },
            Config: { Labels: { [label]: labelOf(rest[0]) } },
            HostConfig: { NetworkMode: `container:${container}` },
          },
        ]),
      );
    return { status: 1, stdout: canary, stderr: canary };
  };
  const subprocess = t.mock.method(
    childProcess,
    "spawnSync",
    (command, args, options) => {
      const operation = args[0] === "--host" ? args.slice(2) : args;
      calls.push({ args, operation });
      return reply(operation, options.input);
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
  let rotateSigningKey;
  try {
    delete process.env.DOCKER_CONTEXT;
    process.env.DOCKER_HOST = endpoint;
    process.exitCode = undefined;
    await withIsolatedDatabase(kind, async (context) => {
      const services = context.startAuthServices(context.target);
      rotateSigningKey = services.rotateSigningKey;
      if (!rotate) return;
      marks = { start: calls.length };
      try {
        services.rotateSigningKey();
      } finally {
        marks.end = calls.length;
      }
    });
    return {
      calls,
      output: output.join("\n"),
      ids,
      name,
      label,
      marks,
      rotateSigningKey,
      exitCode: process.exitCode,
    };
  } finally {
    subprocess.mock.restore();
    syncBuiltinESMExports();
    process.exitCode = previous.exitCode;
    for (const key of ["DOCKER_CONTEXT", "DOCKER_HOST"]) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

const envOf = (operation, key) =>
  operation
    .filter((value, index) => operation[index - 1] === "--env")
    .find((value) => value.startsWith(`${key}=`))
    ?.slice(key.length + 1);
const serviceCreates = (calls) =>
  calls
    .filter(({ operation }) => operation[0] === "create")
    .map(({ operation }) => operation)
    .filter((operation) =>
      operation[operation.indexOf("--network") + 1]?.startsWith("container:"),
    );

test("key rotation recreates only Auth and Data API with one new secret", async (t) => {
  const run = await rehearse(t, "auth-target");
  assert.equal(run.exitCode, undefined, run.output);
  const rotation = run.calls.slice(run.marks.start, run.marks.end);
  const [mail, auth, rest] = [...run.ids.keys()];
  assert.deepEqual(
    rotation.map(({ operation }) => operation.slice(0, 2)),
    [
      ["inspect", container],
      ["network", "inspect"],
      ["inspect", mail],
      ["inspect", auth],
      ["inspect", rest],
      ["rm", "--force"],
      ["rm", "--force"],
      ["create", "--pull=never"],
      ["start", [...run.ids.keys()][3]],
      ["create", "--pull=never"],
      ["start", [...run.ids.keys()][4]],
    ],
  );
  assert.deepEqual(
    rotation
      .filter(({ operation }) => operation[0] === "rm")
      .map(({ operation }) => operation),
    [
      ["rm", "--force", "--volumes", auth],
      ["rm", "--force", "--volumes", rest],
    ],
  );
  const creates = serviceCreates(run.calls);
  assert.deepEqual(
    creates.map((operation) => operation[operation.indexOf("--name") + 1]),
    ["mail", "auth", "rest", "auth", "rest"].map(
      (suffix) => `${run.name}-${suffix}`,
    ),
  );
  for (const operation of creates) {
    assert.equal(
      operation[operation.indexOf("--label") + 1],
      `${run.label}=${run.name}`,
    );
    assert.equal(
      operation[operation.indexOf("--network") + 1],
      `container:${container}`,
    );
  }
  const before = envOf(creates[1], "GOTRUE_JWT_SECRET");
  const after = envOf(creates[3], "GOTRUE_JWT_SECRET");
  assert.match(before, /^[a-f0-9-]{72}$/);
  assert.match(after, /^[a-f0-9-]{72}$/);
  assert.notEqual(after, before);
  assert.equal(envOf(creates[2], "PGRST_JWT_SECRET"), before);
  assert.equal(envOf(creates[4], "PGRST_JWT_SECRET"), after);
  // Same Auth target and database credentials as before the rotation.
  for (const key of ["API_EXTERNAL_URL", "GOTRUE_DB_DATABASE_URL"])
    assert.equal(envOf(creates[3], key), envOf(creates[1], key));
  assert.equal(
    envOf(creates[4], "PGRST_DB_URI"),
    envOf(creates[2], "PGRST_DB_URI"),
  );
  // Cleanup removes the recreated services, the untouched mailbox, the
  // database container and nothing else.
  const removed = run.calls
    .slice(run.marks.end)
    .filter(({ operation }) => operation[0] === "rm")
    .map(({ operation }) => operation.at(-1));
  assert.deepEqual(removed, [
    [...run.ids.keys()][4],
    [...run.ids.keys()][3],
    mail,
    container,
  ]);
  assert.ok(!run.output.includes(before) && !run.output.includes(after));
  assert.ok(!run.output.includes(canary));
});

test("key rotation stops before removing anything when a service label changed", async (t) => {
  const run = await rehearse(t, "auth-target", { changedLabel: "auth" });
  assert.equal(run.exitCode, 1);
  const rotation = run.calls.slice(run.marks.start, run.marks.end);
  assert.ok(rotation.length > 0);
  for (const { operation } of rotation)
    assert.ok(
      ["inspect", "network"].includes(operation[0]),
      operation.join(" "),
    );
  assert.equal(serviceCreates(run.calls).length, 3);
  assert.ok(run.output.includes("Auth service ownership changed"));
  assert.ok(!run.output.includes(canary));
});

test("the browser target offers no key rotation", async (t) => {
  // Its gateway's anon key is signed with the first secret.
  const run = await rehearse(t, "browser-target", { rotate: false });
  assert.equal(run.exitCode, undefined, run.output);
  assert.equal(run.rotateSigningKey, undefined);
});
