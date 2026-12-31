import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthUnknownError,
  AuthWeakPasswordError,
} from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({
  auth: {
    signUp: vi.fn(),
    verifyOtp: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
    getClaims: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    resend: vi.fn(),
  },
  rpc: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/supabase", () => ({
  createSupabaseServerClient: async () => client,
  createSupabaseReadClient: async () => client,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
import {
  changePassword,
  confirmEmail,
  deleteAccount,
  requestRecovery,
  resendConfirmation,
  signIn,
  signUp,
  verifyRecovery,
} from "./auth-actions";

const form = (password = "victim password 1") => {
  const data = new FormData();
  data.set("email", "person@example.test");
  data.set("token", "123456");
  data.set("password", password);
  return data;
};

// What auth-js reports for a real refusal, and for everything else.
const refusal = (code: string, status = 400) =>
  new AuthApiError(code, status, code);
const outages = [
  ["a rate limit", refusal("over_request_rate_limit", 429)],
  ["an overloaded service", refusal("unexpected_failure", 540)],
  ["an unreachable service", new AuthRetryableFetchError("fetch failed", 0)],
] as const;
const later =
  "Das ist gerade nicht möglich. Bitte versuche es in ein paar Minuten erneut.";
// Auth itself gave no answer, so the page must not promise a code.
const unreachable = [
  ["no connection", new AuthRetryableFetchError("fetch failed", 0)],
  ["an unavailable service", new AuthRetryableFetchError("HTTP 503", 503)],
  ["a paused project", refusal("unexpected_failure", 540)],
  ["an error page", new AuthUnknownError("Unexpected token '<'", null)],
] as const;
// Auth answered. A different next step would reveal who has an account.
const answered = [
  ["a sent code", null],
  ["the mail limit", refusal("over_email_send_rate_limit", 429)],
  ["a failed mail", new AuthRetryableFetchError("HTTP 500", 500)],
  ["a timeout", new AuthRetryableFetchError("HTTP 504", 504)],
] as const;

const unsafe =
  "Dieses Passwort ist zu unsicher, zum Beispiel weil es aus einem Datenleck bekannt ist. Wähle ein anderes.";

describe("signIn", () => {
  it("opens Home after a successful sign-in", async () => {
    client.auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(signIn({ status: "idle" }, form())).rejects.toThrow(
      /^redirect:\/account\/home$/,
    );
  });

  it.each(["invalid_credentials", "email_not_confirmed"])(
    "gives the same advice for every refusal (%s) and keeps the address",
    async (code) => {
      client.auth.signInWithPassword.mockResolvedValue({
        error: refusal(code),
      });
      expect(await signIn({ status: "idle" }, form())).toEqual({
        status: "error",
        message:
          "Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort und bestätige zuerst deine E-Mail-Adresse.",
        email: "person@example.test",
      });
    },
  );

  it.each(outages)("does not blame the password for %s", async (_, error) => {
    client.auth.signInWithPassword.mockResolvedValue({ error });
    const state = await signIn({ status: "idle" }, form());
    expect(state.message).toBe(later);
  });

  it("returns the typed address with an input error, never the password", async () => {
    const data = form("");
    data.set("email", "person@");
    const state = await signIn({ status: "idle" }, data);
    expect(state.email).toBe("person@");
    expect(Object.keys(state.errors ?? {})).toEqual(["email", "password"]);
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("signUp", () => {
  it("names the field when the password is too short, without asking Auth", async () => {
    const state = await signUp({ status: "idle" }, form("short"));
    expect(state.errors?.password).toBe("Verwende mindestens 12 Zeichen.");
    expect(client.auth.signUp).not.toHaveBeenCalled();
  });

  it("does not blame the input when no more mail can be sent", async () => {
    client.auth.signUp.mockResolvedValue({
      error: { code: "over_email_send_rate_limit" },
    });
    const state = await signUp({ status: "idle" }, form());
    expect(state).toEqual({
      status: "error",
      message:
        "Gerade kann keine weitere Bestätigungsmail verschickt werden. Sieh in deinem Postfach nach oder versuche es später erneut.",
      email: "person@example.test",
    });
  });

  it("names the field when Auth refuses an unsafe password", async () => {
    client.auth.signUp.mockResolvedValue({
      error: new AuthWeakPasswordError("weak", 422, ["pwned"]),
    });
    expect(await signUp({ status: "idle" }, form())).toEqual({
      status: "error",
      message: "Bitte prüfe deine Eingaben.",
      errors: { password: unsafe },
      email: "person@example.test",
    });
  });

  it("points invited people to the code path when sign-up is switched off", async () => {
    client.auth.signUp.mockResolvedValue({
      error: refusal("signup_disabled", 422),
    });
    expect(await signUp({ status: "idle" }, form())).toEqual({
      status: "error",
      message:
        "Neue Konten gibt es zurzeit nur auf Einladung. Bist du eingeladen, gibt es dein Konto schon: Wähle bei der Anmeldung „Passwort vergessen?“ und lege mit dem Code aus der E-Mail dein Passwort fest.",
      email: "person@example.test",
    });
  });

  it("stays general for every other refusal", async () => {
    client.auth.signUp.mockResolvedValue({
      error: { code: "email_address_invalid" },
    });
    const state = await signUp({ status: "idle" }, form());
    expect(state.message).toContain(
      "Die Registrierung ist gerade nicht möglich.",
    );
    expect(state.errors).toBeUndefined();
  });

  it("goes to the confirmation page after a sign-up", async () => {
    client.auth.signUp.mockResolvedValue({ error: null });
    await expect(signUp({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/auth/confirm",
    );
  });
});

describe("confirmEmail", () => {
  beforeEach(() => {
    client.auth.verifyOtp.mockResolvedValue({ error: null });
    client.auth.updateUser.mockResolvedValue({ error: null });
    client.auth.signOut.mockResolvedValue({ error: null });
  });

  it("sets the password entered at confirmation, so a pre-registration cannot keep its own", async () => {
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      /^redirect:\/account$/,
    );
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      email: "person@example.test",
      token: "123456",
      type: "signup",
    });
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "victim password 1",
    });
  });

  it("accepts an unchanged password", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: { code: "same_password" },
    });
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      /^redirect:\/account$/,
    );
  });

  it("keeps the owner's session and asks for a new password when it cannot be set", async () => {
    client.auth.updateUser.mockResolvedValue({ error: { code: "weak" } });
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account/password?notice=password-not-set",
    );
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it.each(outages)("does not blame the code for %s", async (_, error) => {
    client.auth.verifyOtp.mockResolvedValue({ error });
    const state = await confirmEmail({ status: "idle" }, form());
    expect(state.message).toBe(later);
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it("requires a valid password before verifying the code", async () => {
    const state = await confirmEmail({ status: "idle" }, form("short"));
    expect(state.status).toBe("error");
    expect(client.auth.verifyOtp).not.toHaveBeenCalled();
  });
});

describe("requestRecovery", () => {
  it.each(unreachable)(
    "does not announce a code when Auth cannot be reached: %s",
    async (_, error) => {
      client.auth.resetPasswordForEmail.mockResolvedValue({ error });
      expect(await requestRecovery({ status: "idle" }, form())).toEqual({
        status: "error",
        message: later,
        email: "person@example.test",
      });
    },
  );

  it.each(answered)(
    "keeps one answer for sent, mail limit and failed mail: %s",
    async (_, error) => {
      client.auth.resetPasswordForEmail.mockResolvedValue({ error });
      await expect(requestRecovery({ status: "idle" }, form())).rejects.toThrow(
        "redirect:/auth/recovery",
      );
      expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "person@example.test",
      );
    },
  );
});

describe("resendConfirmation", () => {
  it.each(unreachable)(
    "does not announce a code when Auth cannot be reached: %s",
    async (_, error) => {
      client.auth.resend.mockResolvedValue({ error });
      expect(await resendConfirmation({ status: "idle" }, form())).toEqual({
        status: "error",
        message: later,
        email: "person@example.test",
      });
    },
  );

  it.each(answered)(
    "keeps one answer for sent, mail limit and failed mail: %s",
    async (_, error) => {
      client.auth.resend.mockResolvedValue({ error });
      await expect(
        resendConfirmation({ status: "idle" }, form()),
      ).rejects.toThrow("redirect:/auth/confirm");
      expect(client.auth.resend).toHaveBeenCalledWith({
        type: "signup",
        email: "person@example.test",
      });
    },
  );
});

describe("verifyRecovery", () => {
  beforeEach(() => {
    client.auth.verifyOtp.mockResolvedValue({ error: null });
    client.auth.updateUser.mockResolvedValue({ error: null });
    client.auth.signOut.mockResolvedValue({ error: null });
  });

  it("sets the new password together with the recovery code", async () => {
    await expect(verifyRecovery({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account?notice=password-updated",
    );
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      email: "person@example.test",
      token: "123456",
      type: "recovery",
    });
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "victim password 1",
    });
  });

  it("requires a valid new password before verifying the code", async () => {
    const state = await verifyRecovery({ status: "idle" }, form("short"));
    expect(state.status).toBe("error");
    expect(state.errors?.password).toBeDefined();
    expect(client.auth.verifyOtp).not.toHaveBeenCalled();
  });

  it.each([
    ["password-not-set", "unexpected_failure"],
    ["password-unsafe", "weak_password"],
  ])("keeps the session and shows %s after %s", async (notice, code) => {
    client.auth.updateUser.mockResolvedValue({ error: { code } });
    await expect(verifyRecovery({ status: "idle" }, form())).rejects.toThrow(
      `redirect:/account/password?notice=${notice}`,
    );
    expect(client.auth.updateUser).toHaveBeenCalled();
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it("accepts an unchanged password", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: { code: "same_password" },
    });
    await expect(verifyRecovery({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account?notice=password-updated",
    );
  });

  it("rejects an invalid code without touching the password", async () => {
    client.auth.verifyOtp.mockResolvedValue({
      error: refusal("otp_expired", 403),
    });
    const state = await verifyRecovery({ status: "idle" }, form());
    expect(state.status).toBe("error");
    expect(state.message).toContain("ungültig oder abgelaufen");
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it.each(outages)("does not blame the code for %s", async (_, error) => {
    client.auth.verifyOtp.mockResolvedValue({ error });
    const state = await verifyRecovery({ status: "idle" }, form());
    expect(state.message).toBe(later);
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });
});

const deletion = (password = "current password") => {
  const data = new FormData();
  data.set("password", password);
  data.set("confirm", "on");
  return data;
};

describe("deleteAccount", () => {
  beforeEach(() => {
    client.auth.getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "person@example.test" } },
    });
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" } },
      error: null,
    });
    client.rpc.mockResolvedValue({ error: null });
    client.auth.signOut.mockResolvedValue({ error: null });
  });

  it("re-authenticates, deletes and signs out", async () => {
    await expect(deleteAccount({ status: "idle" }, deletion())).rejects.toThrow(
      "redirect:/auth/login?notice=account-deleted",
    );
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "person@example.test",
      password: "current password",
    });
    expect(client.rpc).toHaveBeenCalledWith("delete_own_account");
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("rejects a wrong password without deleting", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials" },
    });
    const state = await deleteAccount({ status: "idle" }, deletion());
    expect(state.errors?.password).toBeDefined();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("returns the consent error before accessing Auth or deleting anything", async () => {
    const data = deletion();
    data.delete("confirm");
    const state = await deleteAccount({ status: "idle" }, data);
    expect(state.status).toBe("error");
    expect(state.errors?.confirm).toBe(
      "Bitte bestätige, dass du dein Konto löschen willst.",
    );
    expect(client.auth.getUser).not.toHaveBeenCalled();
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it("does not blame the password for an Auth outage", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "over_request_rate_limit" },
    });
    const state = await deleteAccount({ status: "idle" }, deletion());
    expect(state.status).toBe("error");
    expect(state.errors).toBeUndefined();
    expect(client.rpc).not.toHaveBeenCalled();
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it.each(outages)(
    "keeps the form open when the session cannot be checked: %s",
    async (_, error) => {
      client.auth.getUser.mockResolvedValue({ data: { user: null }, error });
      const state = await deleteAccount({ status: "idle" }, deletion());
      expect(state.status).toBe("error");
      expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
      expect(client.rpc).not.toHaveBeenCalled();
    },
  );

  it("asks for a sign-in once the session has ended", async () => {
    client.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: refusal("session_not_found", 403),
    });
    await expect(deleteAccount({ status: "idle" }, deletion())).rejects.toThrow(
      "redirect:/auth/login",
    );
  });

  it("drops the session of another account without deleting", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "u2" } },
      error: null,
    });
    const state = await deleteAccount({ status: "idle" }, deletion());
    expect(state.status).toBe("error");
    expect(state.errors).toBeUndefined();
    expect(client.rpc).not.toHaveBeenCalled();
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});

const change = (current?: string, password = "a new long password") => {
  const data = new FormData();
  if (current !== undefined) data.set("currentPassword", current);
  data.set("password", password);
  return data;
};
const seconds = () => Math.floor(Date.now() / 1000);
const session = (...amr: { method: string; timestamp: number }[]) => ({
  data: { claims: { sub: "u1", amr } },
  error: null,
});

describe("changePassword", () => {
  beforeEach(() => {
    client.auth.getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "person@example.test" } },
    });
    client.auth.getClaims.mockResolvedValue(
      session({ method: "password", timestamp: seconds() - 3600 }),
    );
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" } },
      error: null,
    });
    client.auth.updateUser.mockResolvedValue({ error: null });
  });

  it("asks a password session for the current password", async () => {
    const state = await changePassword({ status: "idle" }, change());
    expect(state).toEqual({
      status: "error",
      message: "Bitte gib zur Sicherheit dein aktuelles Passwort ein.",
      errors: { currentPassword: "Bitte gib dein aktuelles Passwort ein." },
    });
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it("re-authenticates with the current password, then changes it", async () => {
    await expect(
      changePassword({ status: "idle" }, change("current password")),
    ).rejects.toThrow("redirect:/account?notice=password-updated");
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "person@example.test",
      password: "current password",
    });
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "a new long password",
    });
    expect(
      client.auth.signInWithPassword.mock.invocationCallOrder[0],
    ).toBeLessThan(client.auth.updateUser.mock.invocationCallOrder[0]!);
  });

  it("rejects a wrong current password without changing it", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials" },
    });
    const state = await changePassword(
      { status: "idle" },
      change("wrong password"),
    );
    expect(state.message).toBe(
      "Das aktuelle Passwort stimmt nicht. Dein Passwort wurde nicht geändert.",
    );
    expect(state.errors).toEqual({
      currentPassword: "Bitte gib dein aktuelles Passwort ein.",
    });
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it.each([
    [
      "an Auth outage",
      { data: { user: null }, error: { code: "over_request_rate_limit" } },
    ],
    ["another account", { data: { user: { id: "u2" } }, error: null }],
  ])("does not blame the password for %s", async (_name, login) => {
    client.auth.signInWithPassword.mockResolvedValue(login);
    const state = await changePassword(
      { status: "idle" },
      change("current password"),
    );
    expect(state.status).toBe("error");
    expect(state.errors).toBeUndefined();
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it.each(outages)(
    "keeps the form open when the session cannot be checked: %s",
    async (_, error) => {
      client.auth.getUser.mockResolvedValue({ data: { user: null }, error });
      const state = await changePassword(
        { status: "idle" },
        change("current password"),
      );
      expect(state.status).toBe("error");
      expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
      expect(client.auth.updateUser).not.toHaveBeenCalled();
    },
  );

  it("drops the session of another account instead of keeping it", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "u2" } },
      error: null,
    });
    await changePassword({ status: "idle" }, change("current password"));
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session when Auth is unavailable", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "over_request_rate_limit" },
    });
    await changePassword({ status: "idle" }, change("current password"));
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it("lets a fresh recovery session set a new password without the current one", async () => {
    client.auth.getClaims.mockResolvedValue(
      session({ method: "otp", timestamp: seconds() - 60 }),
    );
    await expect(changePassword({ status: "idle" }, change())).rejects.toThrow(
      "redirect:/account?notice=password-updated",
    );
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "a new long password",
    });
  });

  it("requires the current password once the code session is older than 15 minutes", async () => {
    client.auth.getClaims.mockResolvedValue(
      session({ method: "otp", timestamp: seconds() - 15 * 60 - 5 }),
    );
    const state = await changePassword({ status: "idle" }, change());
    expect(state.errors?.currentPassword).toBeDefined();
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it("requires the current password when the session claims cannot be read", async () => {
    client.auth.getClaims.mockResolvedValue({
      data: null,
      error: { code: "bad_jwt" },
    });
    const state = await changePassword({ status: "idle" }, change());
    expect(state.errors?.currentPassword).toBeDefined();
    expect(client.auth.updateUser).not.toHaveBeenCalled();
  });

  it("explains an unchanged password", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: { code: "same_password" },
    });
    const state = await changePassword(
      { status: "idle" },
      change("current password"),
    );
    expect(state.errors).toEqual({
      password: "Wähle ein anderes Passwort als dein aktuelles.",
    });
  });

  it("names the field when Auth refuses an unsafe password", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: new AuthWeakPasswordError("weak", 422, ["pwned"]),
    });
    expect(
      await changePassword({ status: "idle" }, change("current password")),
    ).toEqual({
      status: "error",
      message: "Bitte prüfe deine Eingaben.",
      errors: { password: unsafe },
    });
  });

  it("points to recovery when Auth refuses the change", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: { code: "reauthentication_needed" },
    });
    const state = await changePassword(
      { status: "idle" },
      change("current password"),
    );
    expect(state.message).toBe(
      "Das Passwort konnte nicht geändert werden. Versuche es erneut oder fordere über „Passwort vergessen?“ einen neuen Code an.",
    );
    expect(state.errors).toBeUndefined();
  });
});
