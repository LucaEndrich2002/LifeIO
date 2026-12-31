import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const patterns = [
  // OpenAI keys at a word start or after an escaped \n, \r, \t (JSON text).
  /(?:\b|(?<=\\[nrt]))sk-[A-Za-z0-9_-]{20,}/,
  /sb_secret_[A-Za-z0-9_-]+/,
  /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY/,
];
// Split, like every sample below, so that this file passes its own scan.
const secretPrefix = "sb_" + "secret_";
// Fictional placeholders, each allowed only as this exact line of this file.
const allowed = {
  "src/lib/env/public.test.ts": [
    `"${secretPrefix}private-key-must-not-escape",`,
  ],
  "tests/tooling/local-test-configuration.test.mjs": [
    `SECRET_KEY: "${secretPrefix}fictional",`,
    `serviceKey: "${secretPrefix}fictional",`,
  ],
};

const isEnvironmentFile = (file) =>
  /(^|\/)\.env(\.(?!example$).+)?$/.test(file);

/** Reports places only: a matched value must never reach the test output. */
const secretLines = (file, text) =>
  text
    .split("\n")
    .flatMap((line, index) =>
      patterns.some((pattern) => pattern.test(line)) &&
      !allowed[file]?.includes(line.trim())
        ? [`${file}:${index + 1}`]
        : [],
    );

test("tracked files hold no environment file and no secret", () => {
  const files = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);

  const found = files.flatMap((file) => {
    if (isEnvironmentFile(file)) return [file];
    const path = join(root, file);
    // A tracked file deleted in the working tree has nothing to scan.
    if (!existsSync(path)) return [];
    // NUL bytes are dropped, not taken as a sign of a binary file: UTF-16
    // text then reads as plain text and is scanned like any other file.
    return secretLines(file, fileText(readFileSync(path)));
  });

  assert.deepEqual(found, []);
});

test("the scan finds synthetic secrets and reports only their place", () => {
  const key = "A1b2".repeat(6);
  const part = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const secrets = [
    `sk-${key}`,
    `sk-proj-${key}`,
    secretPrefix + key,
    [part({ alg: "HS256" }), part({ role: "service_role" }), key].join("."),
    `-----BEGIN ${"PRIVATE"} KEY-----`,
    `-----BEGIN RSA ${"PRIVATE"} KEY-----`,
  ];

  for (const secret of secrets) {
    assert.deepEqual(
      secretLines("src/a.ts", `const a = 1;\r\nconst b = "${secret}";\r\n`),
      ["src/a.ts:2"],
    );
  }
});

test("the scan spares harmless text and allows placeholders in one file only", () => {
  const harmless = [
    "criterion task-completion-and-comprehension-in-the-first-week",
    "sk-short",
    "sb_publishable_fictional",
    secretPrefix + "${canary}",
    "malformed.jwt.value",
    "-----BEGIN PUBLIC KEY-----",
  ];
  assert.deepEqual(secretLines("docs/a.md", harmless.join("\n")), []);

  for (const [file, lines] of Object.entries(allowed)) {
    for (const line of lines) {
      assert.deepEqual(secretLines(file, `    ${line}\r\n`), []);
      assert.deepEqual(secretLines("src/a.ts", line), ["src/a.ts:1"]);
      assert.deepEqual(secretLines(file, `${line} // more`), [`${file}:1`]);
    }
  }
});

test("only the example environment file may be tracked", () => {
  for (const file of [".env", ".env.local", "apps/web/.env.production"]) {
    assert.ok(isEnvironmentFile(file), file);
  }
  for (const file of [".env.example", "src/lib/env/public.ts"]) {
    assert.ok(!isEnvironmentFile(file), file);
  }
});

// Kept below the cases: documents cite their line numbers.
function fileText(content) {
  return content.toString().replaceAll("\0", "");
}

test("the scan reads UTF-16 text instead of skipping it as binary", () => {
  const secret = `sk-proj-${"A1b2".repeat(6)}`;
  const text = `const a = 1;\r\nconst b = "${secret}";\r\n`;
  const little = Buffer.from(`\ufeff${text}`, "utf16le");
  const big = Buffer.from(little).swap16();
  for (const content of [Buffer.from(text), little, big])
    assert.deepEqual(secretLines("notes.txt", fileText(content)), [
      "notes.txt:2",
    ]);
});

test("the scan finds a key right after an escaped line break or tab", () => {
  const secret = `sk-proj-${"A1b2".repeat(6)}`;
  for (const mark of ["\\n", "\\r", "\\t"])
    assert.deepEqual(
      secretLines("report.json", `{"log":"first line${mark}${secret}"}`),
      ["report.json:1"],
    );
  // A word that merely follows an escaped tab is still spared.
  assert.deepEqual(
    secretLines("report.json", '"\\task-completion-and-comprehension-first"'),
    [],
  );
});
