// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { sessionCookieOptions } from "./session-cookies";

const library = {
  path: "/",
  sameSite: "lax",
  httpOnly: false,
  maxAge: 400 * 24 * 60 * 60,
} as const;

describe("sessionCookieOptions", () => {
  it("denies scripts and caps the 400-day library default", () => {
    expect(sessionCookieOptions(library, "http://127.0.0.1:54321")).toEqual({
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: false,
      maxAge: 30 * 24 * 60 * 60,
    });
  });

  it("keeps deletions immediate", () => {
    expect(
      sessionCookieOptions({ ...library, maxAge: 0 }, "http://127.0.0.1:54321"),
    ).toMatchObject({ httpOnly: true, maxAge: 0 });
  });

  it("marks cookies Secure when Auth runs over HTTPS", () => {
    expect(
      sessionCookieOptions(library, "https://abc.supabase.co").secure,
    ).toBe(true);
  });
});
