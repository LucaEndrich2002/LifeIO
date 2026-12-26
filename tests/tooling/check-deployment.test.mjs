import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkDeployment } from "../../scripts/check-deployment.mjs";
import nextConfig from "../../next.config.ts";

const root = new URL("../../", import.meta.url);
const script = fileURLToPath(new URL("scripts/check-deployment.mjs", root));
const app = "https://app.example";
const project = "https://project.example";
const image = `${app}/_next/image`;
const foreignImage = `${image}?url=https%3A%2F%2Fexample.com%2Fimage.png&w=640&q=75`;
// Vercel answers the image path before the app, even with the optimizer off.
const vercelRefusal = {
  status: 400,
  headers: { "x-vercel-error": "INVALID_IMAGE_OPTIMIZE_REQUEST" },
};
const publishableKey = "sb_publishable_fictional_key_for_tests";
const canary = "fictional-value-must-not-escape";
const supabase = { url: project, publishableKey };

// The healthy target sends what the app really sends: headers from
// next.config.ts and two policies built by the production code.
const [{ headers: configured }] = await nextConfig.headers();
const appHeaders = Object.fromEntries(
  configured.map(({ key, value }) => [key.toLowerCase(), value]),
);
const policies = JSON.parse(
  execFileSync(
    process.execPath,
    [
      "--conditions=react-server",
      "--input-type=module",
      "-e",
      `import { createContentSecurityPolicy as create } from ${JSON.stringify(new URL("src/server/content-security-policy.ts", root).href)};
       console.log(JSON.stringify([create().policy, create().policy]));`,
    ],
    { env: { ...process.env, NODE_ENV: "production" }, encoding: "utf8" },
  ),
);
const migrations = new URL("supabase/migrations/", root);
const tables = readdirSync(migrations)
  .flatMap((file) => [
    ...readFileSync(new URL(file, migrations), "utf8").matchAll(
      /create table (?:if not exists )?public\.(\w+)/gi,
    ),
  ])
  .map((match) => match[1])
  .sort();

const json = (status, body) => ({ status, body: JSON.stringify(body) });
const jwt = (role) =>
  ["{}", JSON.stringify({ role, note: canary }), "signature"]
    .map((part) => Buffer.from(part).toString("base64url"))
    .join(".");

/** Every answer of a correct target, keyed by the requested URL. */
function healthy() {
  let documents = 0;
  const routes = {
    "http://app.example/": { status: 308, headers: { location: `${app}/` } },
    [`${app}/`]: {
      status: 200,
      headers: {
        ...appHeaders,
        "strict-transport-security": "max-age=63072000",
        "cache-control": "private, no-store, max-age=0",
        "content-security-policy": () => policies[documents++ % 2],
      },
      body: (response) =>
        `<!doctype html><script nonce="${/'nonce-([^']+)'/.exec(response.getHeader("content-security-policy"))?.[1]}"></script>`,
    },
    // Next.js 16.4.6 renders exactly this tag for a redirect after streaming
    // started (server/app-render/make-get-server-inserted-html.js).
    [`${app}/account`]: {
      status: 200,
      body: '<!doctype html><meta id="__next-page-redirect" http-equiv="refresh" content="1;url=/auth/login"/>',
    },
    [image]: { status: 404 },
    [`${app}/does-not-exist`]: { status: 404 },
    // Shape: supabase/auth v2.196.0, internal/api/settings.go.
    [`${project}/auth/v1/settings`]: json(200, {
      external: {
        anonymous_users: false,
        apple: false,
        google: false,
        email: true,
        phone: false,
      },
      disable_signup: false,
      mailer_autoconfirm: false,
      phone_autoconfirm: false,
      sms_provider: "twilio",
      saml_enabled: false,
      passkeys_enabled: false,
    }),
    [`${project}/auth/v1/.well-known/jwks.json`]: json(200, {
      keys: [{ kid: "fictional", kty: "EC", crv: "P-256", alg: "ES256" }],
    }),
  };
  for (const table of tables)
    routes[restUrl(table)] = json(401, {
      code: "42501",
      message: `permission denied for table ${table}`,
    });
  return routes;
}
const restUrl = (table) => `${project}/rest/v1/${table}?select=*&limit=1`;

// Real HTTP semantics (redirects, body streaming) without DNS or TLS: every
// request goes to one loopback server that looks up the intended URL.
async function serve(t, routes) {
  const requests = [];
  const server = createServer((request, response) => {
    const url = request.headers["x-target"];
    requests.push({ url, method: request.method, headers: request.headers });
    const { status, headers = {}, body = "" } = routes[url] ?? { status: 599 };
    for (const [name, value] of Object.entries(headers))
      if (value !== undefined)
        response.setHeader(name, typeof value === "function" ? value() : value);
    response.statusCode = status;
    response.end(typeof body === "function" ? body(response) : body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const local = `http://127.0.0.1:${server.address().port}/`;
  return {
    local,
    requests,
    fetch: (url, init) =>
      fetch(local, {
        ...init,
        headers: { ...init.headers, "x-target": String(url) },
      }),
  };
}

function failed(results) {
  assert.equal(results.length, 21);
  return results.filter(({ ok }) => ok === false).map(({ name }) => name);
}

test("accepts a correct target with read-only requests and a contained key", async (t) => {
  const target = await serve(t, healthy());
  const results = await checkDeployment(app, supabase, target.fetch);
  assert.deepEqual(failed(results), []);
  assert.deepEqual(
    results.filter(({ ok }) => ok === null).map(({ name }) => name),
    ["Supabase: Registrierung"],
  );
  for (const { url, method, headers } of target.requests) {
    assert.equal(method, "GET");
    assert.equal(headers.authorization, undefined);
    assert.equal(headers.cookie, undefined);
    assert.equal(
      headers.apikey,
      url.startsWith(`${project}/`) ? publishableKey : undefined,
    );
  }
  assert.ok(!JSON.stringify(results).includes(publishableKey));
  // A new table in a migration must be added to the script.
  assert.deepEqual(
    target.requests
      .map(({ url }) => /\/rest\/v1\/(\w+)/.exec(url)?.[1])
      .filter(Boolean)
      .sort(),
    tables,
  );
});

test("accepts a plain HTTP redirect to sign-in and empty tables", async (t) => {
  const routes = healthy();
  routes[`${app}/account`] = {
    status: 307,
    headers: { location: "/auth/login" },
  };
  for (const table of tables) routes[restUrl(table)] = json(200, []);
  const { fetch } = await serve(t, routes);
  assert.deepEqual(failed(await checkDeployment(app, supabase, fetch)), []);
});

test("accepts Vercel's own refusal to fetch an image from another host", async (t) => {
  const routes = healthy();
  routes[image] = vercelRefusal;
  routes[foreignImage] = vercelRefusal;
  const { fetch } = await serve(t, routes);
  assert.deepEqual(failed(await checkDeployment(app, supabase, fetch)), []);
});

test("names a table that is readable but still empty", async (t) => {
  const routes = healthy();
  routes[restUrl("expenses")] = json(200, []);
  const { fetch } = await serve(t, routes);
  const results = await checkDeployment(app, supabase, fetch);
  assert.deepEqual(failed(results), []);
  const { detail } = results.at(-1);
  assert.match(detail, /lesbar, aber leer: expenses \(/);
});

const page = `${app}/`;
const settings = `${project}/auth/v1/settings`;
const keys = `${project}/auth/v1/.well-known/jwks.json`;
const header = (name, value) => (routes) => {
  routes[page].headers[name] = value;
};
const policy = (change) => (routes) => {
  const original = routes[page].headers["content-security-policy"];
  routes[page].headers["content-security-policy"] = () => change(original());
};
const answer = (url, response) => (routes) => {
  routes[url] = response;
};
const setting = (change) => (routes) => {
  const body = JSON.parse(routes[settings].body);
  change(body);
  routes[settings] = json(200, body);
};
const settingNames = [
  "Supabase: E-Mail-Anmeldung",
  "Supabase: E-Mail-Bestätigung",
  "Supabase: anonyme Anmeldung",
  "Supabase: Telefon-Anmeldung",
  "Supabase: externe Anmeldedienste",
  "Supabase: Registrierung",
  "Supabase: SAML-Anmeldung",
  "Supabase: Passkeys",
];

const failures = [
  [
    "HTTP is served without a redirect",
    answer("http://app.example/", { status: 200 }),
    ["HTTPS-Umleitung"],
  ],
  [
    "HTTP redirects to another host",
    answer("http://app.example/", {
      status: 308,
      headers: { location: "https://other.example/" },
    }),
    ["HTTPS-Umleitung"],
  ],
  ["HSTS is missing", header("strict-transport-security", undefined), ["HSTS"]],
  [
    "HSTS is too short",
    header("strict-transport-security", "max-age=31535999"),
    ["HSTS"],
  ],
  [
    "the start page fails",
    (routes) => {
      routes[page].status = 500;
    },
    ["Startseite"],
  ],
  ...Object.keys(appHeaders).map((name) => [
    `${name} is missing`,
    header(name, undefined),
    ["Sicherheitsheader"],
  ]),
  [
    "the policy is missing",
    header("content-security-policy", undefined),
    ["Content Security Policy", "Neue Nonce je Anfrage"],
  ],
  [
    "the policy lacks strict-dynamic",
    policy((value) => value.replace(" 'strict-dynamic'", "")),
    ["Content Security Policy"],
  ],
  [
    "the policy allows inline styles",
    policy((value) =>
      value.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'"),
    ),
    ["Content Security Policy"],
  ],
  [
    "the policy allows eval",
    policy((value) =>
      value.replace("'strict-dynamic'", "'strict-dynamic' 'unsafe-eval'"),
    ),
    ["Content Security Policy"],
  ],
  [
    "the policy allows framing",
    policy((value) =>
      value.replace("frame-ancestors 'none'", "frame-ancestors 'self'"),
    ),
    ["Content Security Policy"],
  ],
  [
    "a cached page repeats its nonce",
    header("content-security-policy", policies[0]),
    ["Neue Nonce je Anfrage"],
  ],
  [
    "a fresh policy arrives with an old page",
    (routes) => {
      routes[page].body = '<!doctype html><script nonce="stale"></script>';
    },
    ["Neue Nonce je Anfrage"],
  ],
  [
    "the page may be cached",
    header("cache-control", "public, max-age=60"),
    ["Kein Zwischenspeichern"],
  ],
  [
    "the framework announces itself",
    header("x-powered-by", "Next.js"),
    ["Kein X-Powered-By"],
  ],
  [
    "the account page renders without a session",
    answer(`${app}/account`, { status: 200, body: canary }),
    ["Kontobereich ohne Anmeldung"],
  ],
  [
    "the account page redirects to another origin",
    answer(`${app}/account`, {
      status: 307,
      headers: { location: "//other.example/auth/login" },
    }),
    ["Kontobereich ohne Anmeldung"],
  ],
  [
    "the account page fails",
    answer(`${app}/account`, { status: 500 }),
    ["Kontobereich ohne Anmeldung"],
  ],
  [
    "the image optimizer is on",
    // An open optimizer passes on the 404 of an image it did fetch.
    (routes) => {
      routes[image] = { status: 400 };
      routes[foreignImage] = { status: 404 };
    },
    ["Fremde Bildadressen"],
  ],
  [
    "Vercel fetches images from other hosts",
    (routes) => {
      routes[image] = vercelRefusal;
      routes[foreignImage] = {
        status: 404,
        headers: { "x-vercel-error": "NOT_FOUND" },
      };
    },
    ["Fremde Bildadressen"],
  ],
  [
    "unknown pages answer 200",
    answer(`${app}/does-not-exist`, { status: 200 }),
    ["Unbekannte Seite"],
  ],
  [
    "e-mail sign-in is off",
    setting(({ external }) => (external.email = false)),
    [settingNames[0]],
  ],
  [
    "e-mail confirmation is off",
    setting((body) => (body.mailer_autoconfirm = true)),
    [settingNames[1]],
  ],
  [
    "anonymous users are allowed",
    setting(({ external }) => (external.anonymous_users = true)),
    [settingNames[2]],
  ],
  [
    "phone sign-in is on",
    setting(({ external }) => (external.phone = true)),
    [settingNames[3]],
  ],
  [
    "an OAuth provider is on",
    setting(({ external }) => (external.google = true)),
    [settingNames[4]],
  ],
  [
    "SAML sign-in is on",
    setting((body) => (body.saml_enabled = true)),
    ["Supabase: SAML-Anmeldung"],
  ],
  [
    "passkeys are on",
    setting((body) => (body.passkeys_enabled = true)),
    ["Supabase: Passkeys"],
  ],
  [
    "e-mail confirmation is not reported",
    setting((body) => delete body.mailer_autoconfirm),
    [settingNames[1]],
  ],
  [
    "the sign-up state is not reported",
    setting((body) => delete body.disable_signup),
    [settingNames[5]],
  ],
  [
    "OAuth providers are not reported",
    setting(({ external }) => {
      delete external.apple;
      delete external.google;
    }),
    [settingNames[4]],
  ],
  [
    "no provider is reported",
    setting((body) => delete body.external),
    [settingNames[0], ...settingNames.slice(2, 5)],
  ],
  [
    "the settings reject the key",
    answer(settings, json(401, { message: "Invalid API key" })),
    settingNames,
  ],
  [
    "the settings are not JSON",
    answer(settings, { status: 200, body: "<html>" }),
    settingNames,
  ],
  [
    "only a legacy secret signs",
    answer(keys, json(200, { keys: [] })),
    ["Supabase: Signierschlüssel"],
  ],
  [
    "the signing key has another algorithm",
    answer(keys, json(200, { keys: [{ kty: "RSA", alg: "RS256" }] })),
    ["Supabase: Signierschlüssel"],
  ],
  [
    "the key set has an unexpected shape",
    answer(keys, json(200, {})),
    ["Supabase: Signierschlüssel"],
  ],
  [
    "a table returns rows",
    answer(restUrl("expenses"), json(200, [{ note: canary }])),
    ["Supabase: Tabellen ohne Anmeldung"],
  ],
  [
    "a table is missing",
    answer(restUrl("expenses"), json(404, { code: "PGRST205" })),
    ["Supabase: Tabellen ohne Anmeldung"],
  ],
  [
    "the Data API rejects the key instead of the access",
    answer(restUrl("expenses"), json(401, { message: canary })),
    ["Supabase: Tabellen ohne Anmeldung"],
  ],
];

for (const [name, change, expected] of failures)
  test(`fails when ${name}`, async (t) => {
    const routes = healthy();
    change(routes);
    const { fetch } = await serve(t, routes);
    const results = await checkDeployment(app, supabase, fetch);
    assert.deepEqual(failed(results), expected);
    assert.ok(!JSON.stringify(results).includes(canary));
  });

test("names the affected table without its content", async (t) => {
  const routes = healthy();
  routes[restUrl("expenses")] = json(200, [{ note: canary }]);
  const { fetch } = await serve(t, routes);
  const results = await checkDeployment(app, supabase, fetch);
  const { detail } = results.find(({ ok }) => ok === false);
  assert.match(detail, /expenses/);
  assert.doesNotMatch(detail, /goals|fictional/);
});

test("reports an unreachable target as failed checks without raw errors", async () => {
  for (const [error, reason] of [
    [
      new TypeError(canary, { cause: { code: "ECONNREFUSED" } }),
      /nicht erreichbar \(ECONNREFUSED\)/,
    ],
    [new TypeError(canary), /nicht erreichbar/],
    [new DOMException(canary, "TimeoutError"), /keine Antwort/],
  ]) {
    const results = await checkDeployment(app, supabase, async (_, init) => {
      assert.ok(init.signal instanceof AbortSignal);
      throw error;
    });
    assert.ok(results.length > 10);
    for (const { ok, detail } of results) {
      assert.equal(ok, false);
      assert.match(detail, reason);
      assert.ok(!detail.includes(canary));
    }
  }
});

const privateKeys = {
  "secret key": `sb_secret_${canary}`,
  "service-role JWT": jwt("service_role"),
  "user JWT": jwt("authenticated"),
  "malformed value": canary,
};
for (const [name, key] of Object.entries(privateKeys))
  test(`refuses a ${name} before any request and without echoing it`, async () => {
    const requests = [];
    await assert.rejects(
      checkDeployment(app, { url: project, publishableKey: key }, (url) =>
        requests.push(url),
      ),
      (error) => {
        assert.match(error.message, /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
        assert.ok(!error.message.includes(key));
        assert.ok(!error.message.includes(canary));
        return true;
      },
    );
    assert.deepEqual(requests, []);
  });

test("accepts a legacy anon key", async (t) => {
  const { fetch } = await serve(t, healthy());
  const results = await checkDeployment(
    app,
    { url: project, publishableKey: jwt("anon") },
    fetch,
  );
  assert.deepEqual(failed(results), []);
});

test("refuses addresses that are not plain HTTPS origins", async () => {
  for (const address of [
    undefined,
    canary,
    "http://app.example",
    `https://user:${canary}@app.example`,
    `https://app.example/?token=${canary}`,
    `https://app.example/${canary}`,
  ])
    for (const [origin, url] of [
      [address, project],
      [app, address],
    ])
      await assert.rejects(
        checkDeployment(origin, { url, publishableKey }, () =>
          assert.fail("no request expected"),
        ),
        (error) =>
          /https:\/\//.test(error.message) && !error.message.includes(canary),
      );
});

function runCli(args, env, preload) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [...(preload ? ["--import", preload] : []), script, ...args],
      { env: { ...process.env, ...env }, timeout: 20_000 },
      (error, stdout, stderr) =>
        resolve({ status: error ? error.code : 0, output: stdout + stderr }),
    );
  });
}
const cliEnvironment = {
  NEXT_PUBLIC_SUPABASE_URL: project,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
};
const redirectFetch = (local) =>
  `data:text/javascript,${encodeURIComponent(
    `const real = fetch;
     globalThis.fetch = (url, init) => real(${JSON.stringify(local)}, {
       ...init, headers: { ...init.headers, "x-target": String(url) } });`,
  )}`;

test("the CLI prints one line per check and exits 0 or 1", async (t) => {
  const good = await serve(t, healthy());
  const passed = await runCli([app], cliEnvironment, redirectFetch(good.local));
  assert.equal(passed.status, 0, passed.output);
  const lines = passed.output.trim().split(/\r?\n/);
  assert.ok(lines.every((line) => /^(OK|HINWEIS) +\S/.test(line)));
  assert.equal(lines.filter((line) => line.startsWith("HINWEIS")).length, 1);
  assert.ok(!passed.output.includes(publishableKey));

  const routes = healthy();
  delete routes[page].headers["strict-transport-security"];
  const bad = await serve(t, routes);
  const rejected = await runCli(
    [app],
    cliEnvironment,
    redirectFetch(bad.local),
  );
  assert.equal(rejected.status, 1);
  assert.match(rejected.output, /^FEHLER +HSTS: /m);
});

test("the CLI refuses a secret key without echoing it", async () => {
  const { status, output } = await runCli([app], {
    ...cliEnvironment,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: privateKeys["secret key"],
  });
  assert.equal(status, 1);
  assert.match(output, /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  assert.ok(!output.includes(canary));
});
