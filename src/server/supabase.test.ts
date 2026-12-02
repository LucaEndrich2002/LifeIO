// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { CookieOptions } from "@supabase/ssr";

vi.mock("server-only", () => ({}));
type SetAll = (
  items: { name: string; value: string; options: CookieOptions }[],
) => void;
const mocks = vi.hoisted(() => ({
  set: vi.fn(),
  adapters: [] as { setAll?: SetAll }[],
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: mocks.set }),
}));
vi.mock("@/lib/env/public", () => ({
  getSupabasePublicEnv: () => ({
    url: "http://127.0.0.1:54321",
    publishableKey: "test",
  }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    options: { cookies: { setAll?: SetAll } },
  ) => {
    mocks.adapters.push(options.cookies);
    return {};
  },
}));
import { createSupabaseServerClient } from "./supabase";

describe("createSupabaseServerClient", () => {
  it("writes Auth cookies HttpOnly with a capped lifetime", async () => {
    await createSupabaseServerClient();
    mocks.adapters.at(-1)?.setAll?.([
      {
        name: "sb-127-auth-token",
        value: "session",
        options: {
          path: "/",
          sameSite: "lax",
          httpOnly: false,
          maxAge: 400 * 24 * 60 * 60,
        },
      },
      { name: "sb-127-auth-token.1", value: "", options: { maxAge: 0 } },
    ]);
    expect(mocks.set).toHaveBeenCalledWith(
      "sb-127-auth-token",
      "session",
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        maxAge: 30 * 24 * 60 * 60,
      }),
    );
    expect(mocks.set).toHaveBeenCalledWith(
      "sb-127-auth-token.1",
      "",
      expect.objectContaining({ httpOnly: true, maxAge: 0 }),
    );
  });
});
