// Read-only check of a hosted LifeOS environment (docs/DEPLOYMENT.md).
// Sends GET requests only, never credentials and never a secret key.
const timeout = 10_000;
const redirects = [301, 302, 303, 307, 308];
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
const tables = [
  "ai_request_limits",
  "budgets",
  "calendar_events",
  "entity_links",
  "expenses",
  "goal_contributions",
  "goal_milestones",
  "goal_rates",
  "goals",
  "incomes",
  "money_removals",
  "notifications",
  "onboarding",
  "profiles",
  "tasks",
  "weekly_reviews",
];

function httpsOrigin(value, message) {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url?.protocol !== "https:" || url.href !== `${url.origin}/`)
    throw new Error(message);
  return url.origin;
}

// Same rule as src/lib/env/public.ts: accept only what is public anyway.
function isPublicKey(value) {
  if (/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(value)) return true;
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value))
    return false;
  try {
    const payload = JSON.parse(
      Buffer.from(value.split(".")[1], "base64url").toString("utf8"),
    );
    return payload?.role === "anon";
  } catch {
    return false;
  }
}

async function load(request, url, headers = {}) {
  try {
    const response = await request(url, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(timeout),
    });
    return {
      status: response.status,
      headers: response.headers,
      body: await response.text(),
    };
  } catch (error) {
    // Raw messages can contain request details; keep only the error code.
    return {
      failure:
        error?.name === "TimeoutError"
          ? `keine Antwort innerhalb von ${timeout / 1000} Sekunden`
          : `nicht erreichbar (${error?.cause?.code ?? "Netzwerkfehler"})`,
    };
  }
}

function parseJson(body) {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

async function loadJson(request, url, headers) {
  const response = await load(request, url, headers);
  if (response.failure) return response;
  if (response.status !== 200)
    return { failure: `HTTP ${response.status} statt 200` };
  const data = parseJson(response.body);
  return data && typeof data === "object"
    ? { data }
    : { failure: "Antwort ist kein JSON-Objekt" };
}

const verdict = (ok, good, bad) => ({ ok, detail: ok ? good : bad });

function appPolicy(response) {
  const policy = response.headers.get("content-security-policy") ?? "";
  const directives = policy.split(";").map((directive) => directive.trim());
  return {
    nonce: /'nonce-([A-Za-z0-9+/=]+)'/.exec(policy)?.[1],
    strict:
      directives.some((directive) =>
        /^script-src .*'nonce-.*'strict-dynamic'/.test(directive),
      ) &&
      directives.includes("frame-ancestors 'none'") &&
      !/'unsafe-(inline|eval)'/.test(policy),
  };
}

function signInRedirect(response, origin) {
  // src/app/account/loading.tsx starts streaming before the page has checked
  // the session. Next.js then answers 200 and sends the redirect as this tag.
  const target =
    response.status === 200
      ? /<meta id="__next-page-redirect" http-equiv="refresh" content="\d+;url=([^"]+)"/.exec(
          response.body,
        )?.[1]
      : redirects.includes(response.status) && response.headers.get("location");
  return (
    !!target &&
    URL.canParse(target, origin) &&
    new URL(target, origin).href === `${origin}/auth/login`
  );
}

// Not a failure, but no proof of protection either: the tables grant nothing
// to anonymous requests, so a correct project denies access.
const readableButEmpty = Symbol("empty");

function tableProblem({ failure, status, body }) {
  if (failure) return failure;
  const data = parseJson(body);
  if (status === 200 && Array.isArray(data))
    return data.length ? "liefert Zeilen" : readableButEmpty;
  // PostgreSQL "permission denied"; a rejected key is a 401 without this code.
  if ([401, 403].includes(status) && data?.code === "42501") return undefined;
  return data?.code === "PGRST205"
    ? "Tabelle fehlt, Migrationen prüfen"
    : `unerwartete Antwort HTTP ${status}`;
}

/** `ok` is null for a value that is only reported, never judged. */
export async function checkDeployment(origin, supabase, request = fetch) {
  const app = httpsOrigin(
    origin,
    "Aufruf: node scripts/check-deployment.mjs https://<Domain der App> (ohne Pfad und Zugangsdaten).",
  );
  const project = httpsOrigin(
    supabase.url,
    "NEXT_PUBLIC_SUPABASE_URL fehlt oder hat nicht die Form https://<Projekt>.",
  );
  if (!isPublicKey(supabase.publishableKey))
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY fehlt oder ist kein öffentlicher Schlüssel. Secret- und Service-Role-Schlüssel nie verwenden. Der Wert wird nicht ausgegeben.",
    );
  const results = [];
  const check = (name, response, judge) =>
    results.push({
      name,
      ...(response.failure
        ? { ok: false, detail: response.failure }
        : judge(response)),
    });

  const { host } = new URL(app);
  check(
    "HTTPS-Umleitung",
    await load(request, `http://${host}/`),
    ({ status, headers }) => {
      const location = headers.get("location") ?? "";
      const target = URL.canParse(location) ? new URL(location) : undefined;
      return verdict(
        redirects.includes(status) &&
          target?.protocol === "https:" &&
          target.host === host,
        `HTTP ${status} auf denselben Host`,
        `HTTP ${status} ohne Umleitung auf https:// desselben Hosts`,
      );
    },
  );

  const page = await load(request, `${app}/`);
  const secondPage = await load(request, `${app}/`);
  check("HSTS", page, ({ headers }) => {
    const age = Number(
      /(?:^|;)\s*max-age="?(\d+)/i.exec(
        headers.get("strict-transport-security") ?? "",
      )?.[1] ?? 0,
    );
    return verdict(
      age >= 31_536_000,
      `max-age=${age}`,
      "fehlt oder max-age unter 31536000",
    );
  });
  check("Startseite", page, ({ status }) =>
    verdict(status === 200, "HTTP 200", `HTTP ${status} statt 200`),
  );
  check("Sicherheitsheader", page, ({ headers }) => {
    const wrong = Object.entries(securityHeaders)
      .filter(([name, value]) => headers.get(name) !== value)
      .map(([name]) => name);
    return verdict(
      !wrong.length,
      "wie in next.config.ts",
      `fehlt oder weicht ab: ${wrong.join(", ")}`,
    );
  });
  check("Content Security Policy", page, (response) =>
    verdict(
      appPolicy(response).strict,
      "Nonce und strict-dynamic, keine unsafe-Freigabe, kein Einbetten",
      "fehlt oder ist schwächer als src/server/content-security-policy.ts",
    ),
  );
  check(
    "Neue Nonce je Anfrage",
    page.failure ? page : secondPage,
    (response) => {
      // The proxy renews the header even for a stored page, so the delivered
      // scripts have to carry the nonce of their own response.
      const [first, second] = [page, response].map((answer) => {
        const { nonce } = appPolicy(answer);
        return nonce && answer.body.includes(` nonce="${nonce}"`) && nonce;
      });
      return verdict(
        !!first && !!second && first !== second,
        "zwei Anfragen, zwei Nonces, jeweils auch in der Seite",
        "Nonce fehlt, wiederholt sich oder steht nicht in der Seite (Seite aus einem Zwischenspeicher?)",
      );
    },
  );
  check("Kein Zwischenspeichern", page, ({ headers }) =>
    verdict(
      /\bno-store\b/.test(headers.get("cache-control") ?? ""),
      "Cache-Control enthält no-store",
      "Cache-Control enthält kein no-store",
    ),
  );
  check("Kein X-Powered-By", page, ({ headers }) =>
    verdict(!headers.has("x-powered-by"), "nicht gesetzt", "Header gesetzt"),
  );
  check(
    "Kontobereich ohne Anmeldung",
    await load(request, `${app}/account`),
    (response) =>
      verdict(
        signInRedirect(response, app),
        "führt zu /auth/login",
        `HTTP ${response.status} ohne Umleitung zu /auth/login`,
      ),
  );
  // The app answers 404 with the optimizer off. Vercel answers this path itself,
  // before the app; there only a refused foreign address shows it is closed.
  const image = await load(request, `${app}/_next/image`);
  if (image.headers?.has("x-vercel-error"))
    check(
      "Fremde Bildadressen",
      await load(
        request,
        `${app}/_next/image?url=https%3A%2F%2Fexample.com%2Fimage.png&w=640&q=75`,
      ),
      ({ status, headers }) =>
        verdict(
          status === 400 &&
            headers.get("x-vercel-error") === "INVALID_IMAGE_OPTIMIZE_REQUEST",
          "von Vercel abgelehnt",
          `HTTP ${status}, von Vercel nicht abgelehnt`,
        ),
    );
  else
    check("Fremde Bildadressen", image, ({ status }) =>
      verdict(
        status === 404,
        "Bildoptimierung aus, HTTP 404",
        `HTTP ${status} statt 404`,
      ),
    );
  check(
    "Unbekannte Seite",
    await load(request, `${app}/does-not-exist`),
    ({ status }) =>
      verdict(status === 404, "HTTP 404", `HTTP ${status} statt 404`),
  );

  const key = { apikey: supabase.publishableKey };
  // Fields: supabase/auth v2.196.0, internal/api/settings.go.
  const settings = await loadJson(request, `${project}/auth/v1/settings`, key);
  const missing = (field) => ({
    ok: false,
    detail: `Feld ${field} fehlt in der Antwort`,
  });
  const setting = (name, field, expected, good, bad) =>
    check(`Supabase: ${name}`, settings, ({ data }) => {
      const value = field
        .split(".")
        .reduce((object, part) => object?.[part], data);
      return typeof value === "boolean"
        ? verdict(value === expected, good, bad)
        : missing(field);
    });
  setting("E-Mail-Anmeldung", "external.email", true, "an", "aus");
  setting(
    "E-Mail-Bestätigung",
    "mailer_autoconfirm",
    false,
    "Pflicht",
    "aus; neue Konten gelten ohne Code als bestätigt",
  );
  setting("anonyme Anmeldung", "external.anonymous_users", false, "aus", "an");
  setting("Telefon-Anmeldung", "external.phone", false, "aus", "an");
  check("Supabase: externe Anmeldedienste", settings, ({ data }) => {
    const providers = Object.entries(data.external ?? {}).filter(
      ([name]) => !["email", "phone", "anonymous_users"].includes(name),
    );
    if (!providers.length) return missing("external.<Dienst>");
    const active = providers
      .filter(([, enabled]) => enabled !== false)
      .map(([name]) => name);
    return verdict(!active.length, "alle aus", `an: ${active.join(", ")}`);
  });
  check("Supabase: Registrierung", settings, ({ data }) =>
    typeof data.disable_signup === "boolean"
      ? {
          ok: null,
          detail: data.disable_signup
            ? "abgeschaltet, nur bestehende Konten"
            : "offen für alle",
        }
      : missing("disable_signup"),
  );
  setting("SAML-Anmeldung", "saml_enabled", false, "aus", "an");
  setting("Passkeys", "passkeys_enabled", false, "aus", "an");
  check(
    "Supabase: Signierschlüssel",
    await loadJson(request, `${project}/auth/v1/.well-known/jwks.json`, key),
    ({ data }) =>
      verdict(
        Array.isArray(data.keys) &&
          data.keys.some(
            (entry) => entry?.kty === "EC" && entry.alg === "ES256",
          ),
        "ES256 veröffentlicht; ob er aktiv signiert, zeigt nur das Dashboard",
        "kein ES256-Schlüssel veröffentlicht",
      ),
  );
  const answers = await Promise.all(
    tables.map(async (table) => {
      const problem = tableProblem(
        await load(
          request,
          `${project}/rest/v1/${table}?select=*&limit=1`,
          key,
        ),
      );
      return { table, problem };
    }),
  );
  const problems = answers.filter(
    ({ problem }) => problem && problem !== readableButEmpty,
  );
  const empty = answers.filter(({ problem }) => problem === readableButEmpty);
  check("Supabase: Tabellen ohne Anmeldung", {}, () =>
    verdict(
      !problems.length,
      `${tables.length} Tabellen liefern keine Zeilen${empty.length ? `; lesbar, aber leer: ${empty.map(({ table }) => table).join(", ")} (Rechte prüfen)` : ""}`,
      problems.map(({ table, problem }) => `${table}: ${problem}`).join("; "),
    ),
  );
  return results;
}

if (import.meta.main) {
  try {
    const results = await checkDeployment(process.argv[2], {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    for (const { name, ok, detail } of results)
      console.log(
        `${(ok === null ? "HINWEIS" : ok ? "OK" : "FEHLER").padEnd(7)} ${name}: ${detail}`,
      );
    if (results.some(({ ok }) => ok === false)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
