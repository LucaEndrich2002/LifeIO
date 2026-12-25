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
import { signOut, signOutAllDevices } from "./auth-actions";

const auth = vi.fn<(url: string) => Response>();
const scopes = () =>
  auth.mock.calls.map(([url]) => new URL(url).searchParams.get("scope"));
const done = () => new Response(null, { status: 204 });
const revoked = () =>
  Response.json({ error_code: "session_not_found" }, { status: 403 });

beforeEach(() => {
  jar.clear();
  jar.set(
    "sb-127-auth-token",
    "base64-" +
      Buffer.from(
        JSON.stringify({
          access_token: "test-access",
          refresh_token: "test-refresh",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        }),
      ).toString("base64url"),
  );
  vi.stubGlobal("fetch", async (url: string) => auth(url));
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

  it("leads an already revoked session to login", async () => {
    auth.mockImplementation(revoked);
    await expect(signOutAllDevices()).rejects.toThrow("redirect:/auth/login");
    expect(jar.size).toBe(0);
  });

  it("leads a request without a session to login", async () => {
    jar.clear();
    await expect(signOutAllDevices()).rejects.toThrow("redirect:/auth/login");
    expect(auth).not.toHaveBeenCalled();
  });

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
