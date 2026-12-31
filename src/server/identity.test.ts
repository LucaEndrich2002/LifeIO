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
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { signOut } from "./auth-actions";
import { authUnreachable, requireIdentity } from "./identity";
import { createSupabaseServerClient } from "./supabase";

const cookie = "sb-127-auth-token";
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const tokens = (expires_at: number, refresh_token = "test-refresh") => ({
  access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "test-user", exp: expires_at })}.c2ln`,
  refresh_token,
  token_type: "bearer",
  expires_in: 3600,
  expires_at,
  user: { id: "test-user" },
});
const soon = () => Math.floor(Date.now() / 1000) + 3600;
const auth = vi.fn<(path: string) => Response | Promise<Response>>();
beforeEach(() => {
  jar.clear();
  jar.set(cookie, "base64-" + encode(tokens(soon())));
  vi.stubGlobal("fetch", async (url: string) => auth(new URL(url).pathname));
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

  // The page and the action cannot hand a renewed cookie to the browser.
  it("leaves the renewal to the proxy", async () => {
    jar.set(cookie, "base64-" + encode(tokens(1)));
    await expect(requireIdentity(true)).rejects.toThrow(
      "Session could not be checked.",
    );
    expect(auth).not.toHaveBeenCalled();
    expect(jar.size).toBe(1);
  });

  // The error page offers a retry; the login page would look like a lost account.
  it.each([
    // A project over its quota, and too many renewals at the same time.
    [402, "{}"],
    [409, "{}"],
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

// Decides whether the page may say that a code is on its way.
describe("authUnreachable", () => {
  async function reported() {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(
      "person@example.test",
    );
    return error;
  }

  it.each([
    [502, "<html></html>"],
    [503, "{}"],
    [522, "<html></html>"],
    [540, "{}"],
    // A gateway in front of Auth answers with a page instead of JSON.
    [403, "<html></html>"],
    [200, "<html></html>"],
  ])("is true when Auth itself did not answer (%i, %s)", async (...answer) => {
    auth.mockImplementation(
      () => new Response(answer[1], { status: answer[0] }),
    );
    expect(authUnreachable(await reported())).toBe(true);
  });

  it("is true without a connection", async () => {
    auth.mockImplementation(() => {
      throw new TypeError("fetch failed");
    });
    expect(authUnreachable(await reported())).toBe(true);
  });

  it.each([
    [200, "{}"],
    [429, '{"error_code":"over_email_send_rate_limit"}'],
    // Auth itself can answer with these after it looked the address up.
    [500, '{"error_code":"unexpected_failure"}'],
    [501, "{}"],
    [504, '{"error_code":"request_timeout"}'],
  ])("is false once Auth answered (%i, %s)", async (...answer) => {
    auth.mockImplementation(
      () => new Response(answer[1], { status: answer[0] }),
    );
    expect(authUnreachable(await reported())).toBe(false);
  });
});

// After an hour the access token has expired, and the proxy renews it first.
describe("a visit with an expired access token", () => {
  async function visit() {
    const response = await proxy(
      new NextRequest("http://localhost:3000/account", {
        headers: { Cookie: `${cookie}=base64-${encode(tokens(1))}` },
      }),
    );
    // What the page of the same request sees.
    jar.clear();
    const seen = response.headers.get("x-middleware-request-cookie") ?? "";
    for (const part of seen.split("; ")) {
      const [name = "", value] = part.split("=");
      if (value) jar.set(name, value);
    }
    const result = (writable: boolean) =>
      requireIdentity(writable).then(
        ({ user }) => user.id,
        (error: Error) => error.message,
      );
    const page = await result(false);
    // A Server Action could also write cookies, so it must not end more.
    expect(await result(true)).toBe(page);
    return { page, sent: response.cookies.get(cookie), kept: jar.size };
  }

  it.each([
    [402, "{}"],
    [409, '{"error_code":"conflict"}'],
    [429, '{"error_code":"over_request_rate_limit"}'],
    [540, "{}"],
    [403, "<html></html>"],
  ])(
    "keeps the session when Auth cannot renew it (%i, %s)",
    async (...answer) => {
      auth.mockImplementation(
        () => new Response(answer[1], { status: answer[0] }),
      );
      expect(await visit()).toEqual({
        page: "Session could not be checked.",
        sent: undefined,
        kept: 1,
      });
    },
  );

  it("ends the session when Auth refuses to renew it", async () => {
    auth.mockImplementation(() =>
      Response.json({ error_code: "refresh_token_not_found" }, { status: 400 }),
    );
    const { page, sent } = await visit();
    expect(page).toBe("redirect:/auth/login");
    expect(sent).toMatchObject({ value: "", maxAge: 0 });
  });

  it("keeps a renewed session even if the check after it fails", async () => {
    auth.mockImplementation((path) =>
      path.endsWith("/token")
        ? Response.json(tokens(soon(), "renewed"))
        : new Response("{}", { status: 429 }),
    );
    const { page, sent } = await visit();
    expect(page).toBe("Session could not be checked.");
    expect(Buffer.from(sent!.value.slice(7), "base64url").toString()).toContain(
      '"refresh_token":"renewed"',
    );
  });

  // auth-js alone repeats a failed renewal for 25 seconds, in every client.
  describe("during an outage", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    /** Result and the seconds until it was there. */
    async function timed<T>(work: () => Promise<T>) {
      const start = Date.now();
      let seconds: number | undefined;
      const result = work().finally(() => {
        seconds = (Date.now() - start) / 1000;
      });
      while (seconds === undefined) await vi.advanceTimersByTimeAsync(50);
      return { seconds, result: await result };
    }

    it.each([
      ["503", () => new Response("{}", { status: 503 })],
      [
        "no connection",
        () => {
          throw new TypeError("fetch failed");
        },
      ],
    ])("answers soon and keeps the session (%s)", async (_name, answer) => {
      auth.mockImplementation(answer);
      const { seconds, result } = await timed(visit);
      expect(result).toEqual({
        page: "Session could not be checked.",
        sent: undefined,
        kept: 1,
      });
      expect(seconds).toBeLessThan(4);
      const out = await timed(signOut);
      expect(out.result.message).toContain("Abmelden ist gerade nicht möglich");
      expect(out.seconds).toBeLessThan(1);
      expect(jar.size).toBe(1);
    });

    // Shortly before its end the token still works, but auth-js renews it anyway.
    it("does not wait to sign out in the last minute of the token", async () => {
      jar.set(
        cookie,
        "base64-" + encode(tokens(Math.floor(Date.now() / 1000) + 60)),
      );
      auth.mockImplementation(() => new Response("{}", { status: 503 }));
      const { seconds, result } = await timed(signOut);
      expect(result.message).toContain("Abmelden ist gerade nicht möglich");
      expect(seconds).toBeLessThan(1);
    });

    it.each([
      ["after one failure", 0, 1],
      // Never cut off: Auth may already have replaced the old token.
      ["when Auth is slow", 12_000, 0],
      ["when Auth is slow after a failure", 3_000, 1],
    ])("still delivers a renewal %s", async (_name, delay, failures) => {
      let asked = 0;
      auth.mockImplementation(async (path) => {
        if (!path.endsWith("/token")) return Response.json({ id: "test-user" });
        if (asked++ < failures) {
          await wait(1_700);
          return new Response("{}", { status: 503 });
        }
        await wait(delay);
        return Response.json(tokens(soon(), "renewed"));
      });
      const { page, sent } = (await timed(visit)).result;
      expect(page).toBe("test-user");
      expect(
        Buffer.from(sent!.value.slice(7), "base64url").toString(),
      ).toContain('"refresh_token":"renewed"');
    });
  });
});
