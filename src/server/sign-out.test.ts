// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Real Supabase clients on purpose: what signOut does with the session cookies
// after an Auth error is the library behavior these cases depend on.
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) =>
      value ? jar.set(name, value) : jar.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/lib/env/public", () => ({
  getSupabasePublicEnv: () => ({
    url: "http://127.0.0.1:54321",
    publishableKey: "test",
  }),
}));
import {
  changePassword,
  deleteAccount,
  signOut,
  signOutAllDevices,
} from "./auth-actions";

const auth = vi.fn<(url: string) => Response>();
const user = vi.fn<() => Response>();
const scopes = () =>
  auth.mock.calls.map(([url]) => new URL(url).searchParams.get("scope"));
const done = () => new Response(null, { status: 204 });
const revoked = () =>
  Response.json({ error_code: "session_not_found" }, { status: 403 });

const setSession = (expires_at: number) =>
  jar.set(
    "sb-127-auth-token",
    "base64-" +
      Buffer.from(
        JSON.stringify({
          access_token: "test-access",
          refresh_token: "test-refresh",
          expires_at,
        }),
      ).toString("base64url"),
  );

beforeEach(() => {
  auth.mockReset();
  jar.clear();
  setSession(Math.floor(Date.now() / 1000) + 3600);
  user.mockImplementation(() => Response.json({ id: "test-user" }));
  vi.stubGlobal("fetch", async (url: string) =>
    new URL(url).pathname === "/auth/v1/user" ? user() : auth(url),
  );
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("signOut", () => {
  it("ends only the current session", async () => {
    auth.mockImplementation(done);
    await expect(signOut()).rejects.toThrow("redirect:/auth/login");
    expect(scopes()).toEqual(["local"]);
    expect(jar.size).toBe(0);
  });
});

describe("signOutAllDevices", () => {
  it("ends every session, then clears this one", async () => {
    auth.mockImplementationOnce(done).mockImplementation(revoked);
    await expect(signOutAllDevices()).rejects.toThrow("redirect:/auth/login");
    expect(scopes()).toEqual(["global", "local"]);
    expect(jar.size).toBe(0);
  });

  // Nothing can be sent without a valid session. That must not look like success.
  it.each([
    ["was already revoked", () => user.mockImplementation(revoked)],
    // The proxy drops a session whose refresh fails before the action runs.
    ["is missing", () => jar.clear()],
  ])("says so when this session %s", async (_case, prepare) => {
    prepare();
    await expect(signOutAllDevices()).rejects.toThrow(
      "redirect:/auth/login?notice=devices-not-signed-out",
    );
    expect(auth).not.toHaveBeenCalled();
  });

  it.each([
    [402, "{}"],
    [409, "{}"],
    [429, "{}"],
    [500, "{}"],
    // A gateway in front of Auth answers with a page instead of JSON.
    [429, "<html></html>"],
    [403, "<html></html>"],
  ])(
    "reports an unavailable session check (%i, %s) without ending anything",
    async (status, body) => {
      user.mockImplementation(() => new Response(body, { status }));
      expect((await signOutAllDevices()).status).toBe("error");
      expect(auth).not.toHaveBeenCalled();
      expect(jar.size).toBe(1);
    },
  );

  it.each([429, 500])(
    "reports a failure (%i) and keeps this session for the retry",
    async (status) => {
      auth.mockImplementation(() => Response.json({}, { status }));
      expect(await signOutAllDevices()).toEqual({
        status: "error",
        message:
          "Abmelden auf allen Geräten ist gerade nicht möglich. Bitte versuche es erneut.",
      });
      expect(scopes()).toEqual(["global"]);
      expect(jar.size).toBe(1);
    },
  );
});

describe("forms that need the password", () => {
  const form = new FormData();
  form.set("password", "a new long password");
  form.set("confirm", "on");

  it.each([
    ["changePassword", changePassword],
    ["deleteAccount", deleteAccount],
  ])(
    "%s keeps an expired session when Auth cannot renew it",
    async (_name, action) => {
      setSession(1);
      auth.mockImplementation(() => Response.json({}, { status: 429 }));
      expect((await action({ status: "idle" }, form)).status).toBe("error");
      expect(jar.size).toBe(1);
    },
  );
});
