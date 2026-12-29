import {
  expect,
  test,
  type BrowserContext,
  type Cookie,
  type Page,
} from "@playwright/test";
import { capturedAction } from "../server-actions";
import { createFixture, removeFixture } from "../supabase/fixtures";
import { resignAccessToken, supabaseRequest } from "../supabase/session-tokens";

const sessionCookie = /^sb-.+-auth-token(?:\.\d+)?$/;
type StoredSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
};

/** The chunked @supabase/ssr session cookie as the browser holds it. */
async function readSession(context: BrowserContext) {
  const chunks = (await context.cookies())
    .filter((cookie) => sessionCookie.test(cookie.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const first = chunks[0];
  if (!first) throw new Error("Expected session cookies after sign-in.");
  const session = JSON.parse(
    Buffer.from(
      chunks
        .map((cookie) => cookie.value)
        .join("")
        .slice("base64-".length),
      "base64url",
    ).toString("utf8"),
  ) as StoredSession;
  return { cookie: first, session };
}

async function writeSession(
  context: BrowserContext,
  cookie: Cookie,
  session: StoredSession,
) {
  const name = cookie.name.replace(/\.\d+$/, "");
  const value =
    "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const pieces = value.match(/.{1,3000}/g) ?? [];
  await context.clearCookies({ name: sessionCookie });
  await context.addCookies(
    pieces.map((piece, index) => ({
      ...cookie,
      name: pieces.length === 1 ? name : `${name}.${index}`,
      value: piece,
    })),
  );
}

test("logout blocks a captured profile action and a form left open in another tab", async ({
  page,
  context,
}) => {
  const user = await createFixture();
  try {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(user.email);
    await page.getByLabel("Passwort", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page).toHaveURL("/account");
    await page.getByLabel("Anzeigename").fill("Erlaubte Änderung");

    const pendingAction = page.waitForRequest(
      (request) =>
        request.method() === "POST" && !!request.headers()["next-action"],
    );
    await page.getByRole("button", { name: "Profil speichern" }).click();
    const action = await pendingAction;
    await expect(page.getByRole("status")).toHaveText(
      "Dein Profil wurde gespeichert.",
    );

    // The API context uses the browser's current cookie jar, including logout.
    const replay = capturedAction(action);
    const protectedName = "Geschützter Stand";
    async function setProtectedName() {
      const { error } = await user.client
        .from("profiles")
        .update({ display_name: protectedName })
        .eq("user_id", user.id);
      expect(error).toBeNull();
    }
    async function savedName() {
      // Independent ordinary-user session verifies actual database persistence.
      const { data, error } = await user.client
        .from("profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .single();
      expect(error).toBeNull();
      return data?.display_name;
    }

    // Positive control: the exact captured POST really can write while signed in.
    await setProtectedName();
    const allowed = await context.request.post(replay.url, replay.options);
    expect(allowed.status()).toBe(200);
    expect(await savedName()).toBe("Erlaubte Änderung");
    await allowed.dispose();
    await setProtectedName();

    const staleTab = await context.newPage();
    await staleTab.goto("/account");
    await expect(staleTab.getByLabel("Anzeigename")).toHaveValue(protectedName);
    await staleTab.getByLabel("Anzeigename").fill("Änderung nach Abmeldung");
    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");

    const denied = await context.request.post(replay.url, replay.options);
    // Next fetch actions return redirects through this header with HTTP 200.
    expect(denied.status()).toBe(200);
    expect(denied.headers()["x-action-redirect"]).toMatch(
      /^\/auth\/login(?:;|$)/,
    );
    expect(await savedName()).toBe(protectedName);
    await denied.dispose();

    await staleTab.getByRole("button", { name: "Profil speichern" }).click();
    await expect(staleTab).toHaveURL("/auth/login");
    expect(await savedName()).toBe(protectedName);
    await staleTab.close();
  } finally {
    await removeFixture(user.id);
  }
});

test("an expired access token or a revoked refresh session in the cookie leads to login, not to private data", async ({
  page,
  context,
}) => {
  const user = await createFixture();
  const now = () => Math.floor(Date.now() / 1000);
  try {
    await page.goto("/auth/login");
    await page.getByLabel("E-Mail-Adresse").fill(user.email);
    await page.getByLabel("Passwort", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(page).toHaveURL("/account");
    await page.getByLabel("Anzeigename").fill("Erlaubte Änderung");
    const pendingAction = page.waitForRequest(
      (request) =>
        request.method() === "POST" && !!request.headers()["next-action"],
    );
    await page.getByRole("button", { name: "Profil speichern" }).click();
    const replay = capturedAction(await pendingAction);
    await expect(page.getByRole("status")).toHaveText(
      "Dein Profil wurde gespeichert.",
    );
    const { cookie, session } = await readSession(context);

    const protectedName = "Geschützter Stand";
    async function setProtectedName() {
      const { error } = await user.client
        .from("profiles")
        .update({ display_name: protectedName })
        .eq("user_id", user.id);
      expect(error).toBeNull();
    }
    async function savedName() {
      // Independent ordinary-user session verifies actual database persistence.
      const { data, error } = await user.client
        .from("profiles")
        .select("display_name")
        .single();
      expect(error).toBeNull();
      return data?.display_name;
    }
    async function expectReplayRedirectsToLogin() {
      const denied = await context.request.post(replay.url, replay.options);
      // Next fetch actions return redirects through this header with HTTP 200.
      expect(denied.status()).toBe(200);
      expect(denied.headers()["x-action-redirect"]).toMatch(
        /^\/auth\/login(?:;|$)/,
      );
      await denied.dispose();
      expect(await savedName()).toBe(protectedName);
    }
    await setProtectedName();

    // (a) Positive control: the same re-signed copy with a future exp passes
    // the proxy, the page and the captured action.
    await writeSession(context, cookie, {
      ...session,
      access_token: resignAccessToken(session.access_token, now() + 300),
      expires_at: now() + 3600,
    });
    await page.goto("/account");
    await expect(page).toHaveURL("/account");
    await expect(page.getByLabel("Anzeigename")).toHaveValue(protectedName);
    const allowed = await context.request.post(replay.url, replay.options);
    expect(allowed.status()).toBe(200);
    expect(allowed.headers()["x-action-redirect"]).toBeUndefined();
    await allowed.dispose();
    expect(await savedName()).toBe("Erlaubte Änderung");
    await setProtectedName();

    // (b) Expired access token. expires_at stays in the future, so auth-js
    // does not refresh first and the server must reject the token itself.
    await writeSession(context, cookie, {
      ...session,
      access_token: resignAccessToken(session.access_token, now() - 300),
      expires_at: now() + 3600,
    });
    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");
    await expect(page.getByLabel("Anzeigename")).toHaveCount(0);
    await expectReplayRedirectsToLogin();

    // (c) Revoked refresh session: the real session ends at Auth, the cookie
    // still holds its tokens and claims to be expired, so the app must refresh.
    const logout = await supabaseRequest("/auth/v1/logout?scope=local", {
      token: session.access_token,
      method: "POST",
    });
    expect(logout.status).toBe(204);
    const revoked = { ...session, expires_at: 1 };
    await writeSession(context, cookie, revoked);
    await expectReplayRedirectsToLogin();
    await writeSession(context, cookie, revoked);
    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");
    await expect(page.getByLabel("Anzeigename")).toHaveCount(0);
    // auth-js drops a session whose refresh fails for good. Names only, so a
    // failure cannot print session values into the uploaded report.
    expect(
      (await context.cookies())
        .map((item) => item.name)
        .filter((name) => sessionCookie.test(name)),
    ).toEqual([]);
  } finally {
    await removeFixture(user.id);
  }
});

test("signing out on all devices ends another session, the ordinary sign-out does not", async ({
  page,
  browser,
}) => {
  const user = await createFixture();
  const otherContext = await browser.newContext();
  const displayName = "Privater Anzeigename";
  async function signIn(target: Page) {
    await target.goto("/auth/login");
    await target.getByLabel("E-Mail-Adresse").fill(user.email);
    await target.getByLabel("Passwort", { exact: true }).fill(user.password);
    await target.getByRole("button", { name: "Anmelden", exact: true }).click();
    await expect(target).toHaveURL("/account/onboarding/income");
    await target.goto("/account");
  }
  // Everything the server sends to the other session, before any redirect.
  async function otherResponse() {
    const response = await otherContext.request.get("/account");
    const body = await response.text();
    await response.dispose();
    return body;
  }
  try {
    const { error } = await user.client.from("profiles").insert({
      user_id: user.id,
      display_name: displayName,
      time_zone: "Europe/Berlin",
      currency: "EUR",
    });
    expect(error).toBeNull();
    const other = await otherContext.newPage();
    await signIn(page);
    await signIn(other);

    await page.getByRole("button", { name: "Abmelden", exact: true }).click();
    await expect(page).toHaveURL("/auth/login");
    await other.reload();
    await expect(other).toHaveURL("/account");
    await expect(other.getByLabel("Anzeigename")).toHaveValue(displayName);
    expect(await otherResponse()).toContain(displayName);

    await signIn(page);
    await page
      .getByRole("button", { name: "Auf allen Geräten abmelden", exact: true })
      .click();
    await expect(page).toHaveURL("/auth/login");
    await page.goto("/account");
    await expect(page).toHaveURL("/auth/login");

    expect(await otherResponse()).not.toContain(displayName);
    await other.reload();
    await expect(other).toHaveURL("/auth/login");
    await expect(other.getByLabel("Anzeigename")).toHaveCount(0);
  } finally {
    await otherContext.close();
    await removeFixture(user.id);
  }
});
