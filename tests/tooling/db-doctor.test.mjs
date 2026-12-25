import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const canary = "fictional-diagnostic-secret-must-not-escape";
const safeMessage =
  "Invalid database diagnostic arguments. Use --runtime and/or --storage-path <directory>. Values withheld.";
const doctorUrl = new URL("../../scripts/db-doctor.mjs", import.meta.url).href;

function runDoctor(args, storageFails = false, expectNoProbes = false) {
  // Exercise the real entry point in a separate process. All host inspection is
  // replaced before import: no Docker, WSL, filesystem probe or network access.
  const source = `
    import assert from "node:assert/strict";
    import childProcess from "node:child_process";
    import filesystem from "node:fs/promises";
    import os from "node:os";
    import { syncBuiltinESMExports } from "node:module";
    for (const key of Object.keys(process.env))
      if (key.startsWith("DOCKER_")) delete process.env[key];
    let probes = 0;
    process.on("exit", () => {
      if (${expectNoProbes}) assert.equal(probes, 0, "Invalid arguments reached host inspection");
    });
    os.totalmem = () => {
      probes++;
      return 16 * 1024 ** 3;
    };
    filesystem.statfs = async (path) => {
      probes++;
      const provided = ${JSON.stringify(args)}.indexOf("--storage-path");
      if (provided >= 0) assert.equal(path, ${JSON.stringify(args)}[provided + 1]);
      if (${storageFails}) throw new Error(${JSON.stringify(canary)});
      return { bavail: 25, bsize: 1024 ** 3 };
    };
    childProcess.spawnSync = (command, args) => {
      probes++;
      if (command === "wsl.exe") {
        assert.deepEqual(args, ["--version"]);
        return { status: 0, stdout: Buffer.from("WSL 2.1.5") };
      }
      assert.equal(command, process.platform === "win32" ? "docker.exe" : "docker");
      const reply = new Map([
        [JSON.stringify(["--version"]), "fictional Docker CLI"],
        [JSON.stringify(["context", "inspect", "--format", "{{json .Endpoints.docker.Host}}"]),
          JSON.stringify("tcp://127.0.0.1:2375")],
        [JSON.stringify(["info", "--format", "{{.OSType}}"]), "linux"],
      ]).get(JSON.stringify(args));
      assert.notEqual(reply, undefined, "Unexpected diagnostic subprocess");
      return { status: 0, stdout: Buffer.from(reply), stderr: Buffer.from(${JSON.stringify(canary)}) };
    };
    syncBuiltinESMExports();
  `;
  return spawnSync(
    process.execPath,
    [
      "--import",
      `data:text/javascript,${encodeURIComponent(source)}`,
      fileURLToPath(doctorUrl),
      ...args,
    ],
    { encoding: "utf8", windowsHide: true, timeout: 15_000 },
  );
}

for (const [name, args] of [
  ["positional value", [canary]],
  ["value after argument terminator", ["--", canary]],
  ["unknown option", [`--${canary}`]],
  ["value for boolean option", [`--runtime=${canary}`]],
  ["missing storage path", ["--storage-path"]],
  ["ambiguous storage path", ["--storage-path", `--${canary}`]],
]) {
  test(`database doctor withholds invalid ${name} before host inspection`, () => {
    const result = runDoctor(args, false, true);
    assert.equal(result.error, undefined);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr.trim(), safeMessage);
    assert.ok(!result.stderr.includes(canary));
  });
}

test("database doctor retains installation and runtime checks with valid arguments", () => {
  for (const args of [
    [],
    ["--runtime", "--storage-path", "fictional volume"],
  ]) {
    const result = runDoctor(args);
    assert.equal(result.error, undefined);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.ok(!result.stdout.includes(canary));
    assert.match(result.stdout, /Docker engine is running Linux containers/);
    assert.match(
      result.stdout,
      args.length ? /5 GiB of operating reserve/ : /20 GiB of installation/,
    );
  }
});

test("database doctor withholds storage errors and retains a failing exit status", () => {
  const result = runDoctor(["--storage-path", canary], true);
  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, "");
  assert.match(result.stdout, /Cannot inspect the selected storage volume/);
  assert.match(result.stdout, /1 prerequisite\(s\) need attention/);
  assert.ok(!result.stdout.includes(canary));
});
