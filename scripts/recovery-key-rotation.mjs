import { check, same } from "./isolated-database.mjs";
import { request, waitForAuth, waitForDataApi } from "./auth-rehearsal.mjs";
import {
  applicationSnapshotQuery,
  session,
} from "./recovery-refresh-sessions.mjs";

// A hard HS256 key change under live sessions of the restored target. Tokens
// stay in memory; only outcomes are logged.
export async function verifyKeyRotation({
  source,
  target,
  database,
  services,
  accounts,
  applicationTables,
}) {
  target.setPhase(
    "signing-key rotation keeps refresh sessions but cuts old access tokens",
  );
  const query = applicationSnapshotQuery(applicationTables);
  const sourceBefore = source.sql(source.source, query);
  const targetBefore = target.sql(database, query);
  const login = async (account) =>
    session(
      await request(services.origin, "/token?grant_type=password", {
        body: { email: account.email, password: account.password },
      }),
      account,
    );
  const issued = [];
  for (const account of accounts) issued.push(await login(account));

  services.rotateSigningKey();
  await waitForAuth(services);
  await waitForDataApi(services);

  for (const [index, old] of issued.entries()) {
    const account = accounts[index];
    const oldIdentity = await request(services.origin, "/user", {
      token: old.access,
    });
    check(
      oldIdentity.status === 403 && oldIdentity.data.error_code === "bad_jwt",
      "Auth accepted an access token signed with the replaced key",
    );
    const oldRest = await request(
      services.restOrigin,
      "/profiles?select=user_id",
      { token: old.access },
    );
    check(
      oldRest.status === 401 && oldRest.data.code === "PGRST301",
      "Data API accepted an access token signed with the replaced key",
    );
    const renewed = session(
      await request(services.origin, "/token?grant_type=refresh_token", {
        body: { refresh_token: old.refresh },
      }),
      account,
    );
    check(
      renewed.id === old.id && renewed.refresh !== old.refresh,
      "A key change must keep the refresh session and rotate its token",
    );
    const identity = await request(services.origin, "/user", {
      token: renewed.access,
    });
    check(
      identity.status === 200 && identity.data.id === account.id,
      "Renewed token did not authenticate its owner",
    );
    same(
      await request(services.restOrigin, "/profiles?select=user_id", {
        token: renewed.access,
      }),
      { status: 200, data: [{ user_id: account.id }] },
      "Renewed token exposed the wrong profile",
    );
    same(
      await request(
        services.restOrigin,
        "/incomes?select=user_id,amount_minor,currency",
        { token: renewed.access },
      ),
      {
        status: 200,
        data: [{ user_id: account.id, amount_minor: 280001, currency: "EUR" }],
      },
      "Renewed token lost financial data isolation",
    );
    same(
      await request(
        services.restOrigin,
        `/profiles?user_id=eq.${accounts[1 - index].id}&select=user_id`,
        { token: renewed.access },
      ),
      { status: 200, data: [] },
      "Renewed token exposed another account",
    );
    await login(account);
  }
  same(
    target.sql(database, query),
    targetBefore,
    "Key rotation changed application data",
  );
  same(
    source.sql(source.source, query),
    sourceBefore,
    "Key rotation changed source application data",
  );
  console.log(
    "Signing-key rotation passed: old access tokens rejected at once by Auth and the Data API, refresh sessions kept with the same session ID, fresh logins work, application data unchanged. A key change is no session revocation. Supabase Cloud asymmetric key rotation (standby, rotate, revoke) and JWKS caches remain separate checks.",
  );
}
