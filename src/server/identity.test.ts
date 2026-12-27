// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A real Supabase client on purpose, as in sign-out.test.ts: which error it
// reports for which answer decides between the login page and a retry.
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
import { requireIdentity } from "./identity";

const auth = vi.fn<() => Response>();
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
  vi.stubGlobal("fetch", async () => auth());
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("requireIdentity", () => {
  it("returns the signed-in account", async () => {
    auth.mockImplementation(() => Response.json({ id: "test-user" }));
    expect((await requireIdentity()).user.id).toBe("test-user");
  });

  it.each([
    [401, "bad_jwt"],
    [403, "session_not_found"],
    [404, "user_not_found"],
  ])("asks for a sign-in when Auth refuses (%i, %s)", async (status, code) => {
    auth.mockImplementation(() =>
      Response.json({ error_code: code }, { status }),
    );
    await expect(requireIdentity()).rejects.toThrow("redirect:/auth/login");
  });

  it("asks for a sign-in without a session", async () => {
    jar.clear();
    await expect(requireIdentity()).rejects.toThrow("redirect:/auth/login");
    expect(auth).not.toHaveBeenCalled();
  });

  it("asks for a sign-in when Auth refuses to renew the session", async () => {
    jar.set(
      "sb-127-auth-token",
      "base64-" +
        Buffer.from(
          JSON.stringify({
            access_token: "test-access",
            refresh_token: "test-refresh",
            expires_at: 1,
          }),
        ).toString("base64url"),
    );
    auth.mockImplementation(() =>
      Response.json({ error_code: "refresh_token_not_found" }, { status: 400 }),
    );
    await expect(requireIdentity(true)).rejects.toThrow("redirect:/auth/login");
  });

  // The error page offers a retry; the login page would look like a lost account.
  it.each([
    [429, "{}"],
    [500, "{}"],
    [503, "<html></html>"],
    [540, "{}"],
    // A gateway in front of Auth answers with a page instead of JSON.
    [403, "<html></html>"],
  ])(
    "does not claim that the session ended during an outage (%i, %s)",
    async (status, body) => {
      auth.mockImplementation(() => new Response(body, { status }));
      await expect(requireIdentity()).rejects.toThrow(
        "Session could not be checked.",
      );
      expect(jar.size).toBe(1);
    },
  );
});
