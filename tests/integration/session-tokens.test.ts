import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFixture, removeFixture } from "../supabase/fixtures";
import {
  refreshTokenGrant,
  resignAccessToken,
  supabaseRequest,
  tokenClaims,
} from "../supabase/session-tokens";

let fixture: Awaited<ReturnType<typeof createFixture>>;
const profile = {
  display_name: "Sitzungsprobe",
  time_zone: "Europe/Berlin",
  currency: "EUR",
};
const now = () => Math.floor(Date.now() / 1000);
// refresh_token_reuse_interval = 10 (supabase/config.toml) plus one second.
const beyondReuseInterval = () =>
  new Promise((resolve) => setTimeout(resolve, 11_000));

beforeAll(async () => {
  fixture = await createFixture();
  const { error } = await fixture.client
    .from("profiles")
    .upsert({ ...profile, user_id: fixture.id });
  if (error) throw new Error("Could not prepare the fixture profile.");
});
afterAll(async () => {
  if (fixture) await removeFixture(fixture.id);
});

function session(response: Awaited<ReturnType<typeof supabaseRequest>>) {
  expect(response.status).toBe(200);
  const access: unknown = response.data.access_token;
  const refresh: unknown = response.data.refresh_token;
  if (typeof access !== "string" || typeof refresh !== "string")
    throw new Error("Expected an access and a refresh token.");
  const claims = tokenClaims(access);
  expect(claims.sub).toBe(fixture.id);
  return { access, refresh, sessionId: claims.session_id };
}
/** A separate password login: its own Auth session next to fixture.client's. */
const login = async () =>
  session(
    await supabaseRequest("/auth/v1/token?grant_type=password", {
      body: { email: fixture.email, password: fixture.password },
    }),
  );
const refresh = async (refreshToken: string) =>
  session(await refreshTokenGrant(refreshToken));
const user = (token: string) => supabaseRequest("/auth/v1/user", { token });
const profiles = (token: string) =>
  supabaseRequest("/rest/v1/profiles?select=user_id,display_name", { token });
const ownProfile = () => ({
  status: 200,
  data: [{ user_id: fixture.id, display_name: profile.display_name }],
});
async function savedName() {
  // fixture.client is an independent session of the same account.
  const { data, error } = await fixture.client
    .from("profiles")
    .select("display_name")
    .single();
  expect(error).toBeNull();
  return data?.display_name;
}

describe("access tokens", () => {
  it("accepts a re-signed copy of a real session token before it expires", async () => {
    const { access, sessionId } = await login();
    const copy = resignAccessToken(access, now() + 300);
    expect(copy).not.toBe(access);
    expect(tokenClaims(copy).session_id).toBe(sessionId);
    const identity = await user(copy);
    expect(identity.status).toBe(200);
    expect(identity.data.id).toBe(fixture.id);
    expect(await profiles(copy)).toEqual(ownProfile());
  });

  it("rejects an expired access token at Auth and the Data API", async () => {
    const { access } = await login();
    // 300 s in the past: far outside any clock-skew allowance.
    const expired = resignAccessToken(access, now() - 300);
    const identity = await user(expired);
    expect(identity.status).toBe(403);
    expect(identity.data.error_code).toBe("bad_jwt");
    expect(identity.data.id).toBeUndefined();
    const read = await profiles(expired);
    expect(read.status).toBe(401);
    expect(read.data.code).toBe("PGRST303");
    expect(Array.isArray(read.data)).toBe(false);
    const write = await supabaseRequest(
      `/rest/v1/profiles?user_id=eq.${fixture.id}`,
      { token: expired, method: "PATCH", body: { display_name: "Abgelaufen" } },
    );
    expect(write.status).toBe(401);
    expect(await savedName()).toBe(profile.display_name);
  });

  it("a copied access token after local logout is rejected by Auth but accepted by the Data API until expiry (documented limit)", async () => {
    const { access, refresh: refreshToken } = await login();
    const logout = await supabaseRequest("/auth/v1/logout?scope=local", {
      token: access,
      method: "POST",
    });
    expect(logout.status).toBe(204);
    const identity = await user(access);
    expect(identity.status).toBe(403);
    expect(identity.data.error_code).toBe("session_not_found");
    const renewed = await refreshTokenGrant(refreshToken);
    expect(renewed.status).toBe(400);
    expect(renewed.data.access_token).toBeUndefined();
    // PostgREST checks only signature and exp, not auth.sessions: a copy of
    // the token keeps reading the account's own rows until jwt_expiry.
    expect(await profiles(access)).toEqual(ownProfile());
  });
});

describe("refresh tokens", () => {
  it("rotates refresh tokens within one session and hands the active token back to its direct parent", async () => {
    const first = await login();
    const second = await refresh(first.refresh);
    expect(second.refresh).not.toBe(first.refresh);
    expect(second.sessionId).toBe(first.sessionId);
    const third = await refresh(second.refresh);
    expect(third.refresh).not.toBe(second.refresh);
    expect(third.sessionId).toBe(first.sessionId);
    // A client that lost the answer to its last refresh gets the active
    // token back, not a new branch of the session.
    const again = await refresh(second.refresh);
    expect(again.refresh).toBe(third.refresh);
    expect(again.sessionId).toBe(first.sessionId);
  });

  it("rejects a replayed ancestor refresh token after the reuse interval and ends only that session", async () => {
    const first = await login();
    const second = await refresh(first.refresh);
    const third = await refresh(second.refresh);
    await beyondReuseInterval();
    const replay = await refreshTokenGrant(first.refresh);
    expect(replay.status).toBe(400);
    expect(replay.data.error_code).toBe("refresh_token_already_used");
    expect(replay.data.access_token).toBeUndefined();
    expect(replay.data.refresh_token).toBeUndefined();
    // The replay revoked the whole family and stamped it with the current
    // time, so the active token only leaves its reuse window one interval later.
    await beyondReuseInterval();
    const active = await refreshTokenGrant(third.refresh);
    expect(active.status).toBe(400);
    expect(active.data.error_code).toBe("refresh_token_already_used");
    expect(active.data.access_token).toBeUndefined();
    expect(active.data.refresh_token).toBeUndefined();
    // Documented limit: the session row stays, so its last access token keeps
    // passing Auth until it expires.
    expect((await user(third.access)).status).toBe(200);
    // Another session of the same account is not affected.
    const control = await fixture.client.auth.refreshSession();
    expect(control.error).toBeNull();
    expect(control.data.session?.user.id).toBe(fixture.id);
  }, 40_000);
});
