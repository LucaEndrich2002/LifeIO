"use server";

import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  deleteAccountSchema,
  emailFormSchema,
  loginSchema,
  newPasswordSchema,
  signupConfirmationSchema,
  signupSchema,
} from "@/domain/auth";
import type { FormState } from "@/features/auth/form-state";
import {
  authRefused,
  authUnreachable,
  passwordChangeNeedsCurrent,
} from "@/server/identity";
import {
  createSupabaseReadClient,
  createSupabaseServerClient,
} from "@/server/supabase";

const later =
  "Das ist gerade nicht möglich. Bitte versuche es in ein paar Minuten erneut.";

// Supabase can refuse passwords known from data leaks, if that is switched on.
const unsafePassword: FormState = {
  status: "error",
  message: "Bitte prüfe deine Eingaben.",
  errors: {
    password:
      "Dieses Passwort ist zu unsicher, zum Beispiel weil es aus einem Datenleck bekannt ist. Wähle ein anderes.",
  },
};

function invalid(error: z.ZodError, form: FormData): FormState {
  const email = form.get("email");
  return {
    status: "error",
    message: "Bitte prüfe deine Eingaben.",
    ...(typeof email === "string" && { email }),
    errors: Object.fromEntries(
      error.issues.map((issue) => [String(issue.path[0]), issue.message]),
    ),
  };
}

export async function signUp(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = signupSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp(input.data);
  if (error?.code === "weak_password")
    return { ...unsafePassword, email: input.data.email };
  // In the beta the owner creates the accounts: an invited person has one.
  if (error?.code === "signup_disabled")
    return {
      status: "error",
      message:
        "Neue Konten gibt es zurzeit nur auf Einladung. Bist du eingeladen, gibt es dein Konto schon: Wähle bei der Anmeldung „Passwort vergessen?“ und lege mit dem Code aus der E-Mail dein Passwort fest.",
      email: input.data.email,
    };
  if (error)
    return {
      status: "error",
      message:
        error.code === "over_email_send_rate_limit"
          ? "Gerade kann keine weitere Bestätigungsmail verschickt werden. Sieh in deinem Postfach nach oder versuche es später erneut."
          : "Die Registrierung ist gerade nicht möglich. Prüfe deine Angaben oder versuche es später erneut.",
      email: input.data.email,
    };
  // Same next step for new and already registered addresses; no account enumeration.
  redirect("/auth/confirm");
}

export async function signIn(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = loginSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error)
    return {
      status: "error",
      message: authRefused(error)
        ? "Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort und bestätige zuerst deine E-Mail-Adresse."
        : later,
      email: input.data.email,
    };
  // Home sends accounts without a finished setup on to their next step.
  redirect("/account/home");
}

export async function confirmEmail(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = signupConfirmationSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    email: input.data.email,
    token: input.data.token,
    type: "signup",
  });
  if (error)
    return {
      status: "error",
      message: authRefused(error)
        ? "Der Code ist ungültig oder abgelaufen. Prüfe auch die E-Mail-Adresse."
        : later,
      email: input.data.email,
    };
  // The code proves the address, not who chose the password: Auth keeps the
  // password of an earlier unconfirmed sign-up. Setting the one entered now
  // locks out anyone who pre-registered this address.
  await setPasswordAfterCode(supabase, input.data.password);
  redirect("/account");
}

async function setPasswordAfterCode(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  password: string,
) {
  const update = await supabase.auth.updateUser({ password });
  // If that fails, keep the fresh session and have the owner set a password
  // now; signing out would leave the earlier password in place.
  if (update.error && update.error.code !== "same_password")
    redirect(
      `/account/password?notice=${update.error.code === "weak_password" ? "password-unsafe" : "password-not-set"}`,
    );
}

export async function requestRecovery(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = emailFormSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(input.data.email);
  if (authUnreachable(error))
    return { status: "error", message: later, email: input.data.email };
  // One response to all Auth answers: unknown address, rate limit, failed mail.
  redirect("/auth/recovery");
}

export async function resendConfirmation(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = emailFormSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: input.data.email,
  });
  if (authUnreachable(error))
    return { status: "error", message: later, email: input.data.email };
  redirect("/auth/confirm");
}

export async function verifyRecovery(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = signupConfirmationSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    email: input.data.email,
    token: input.data.token,
    type: "recovery",
  });
  if (error)
    return {
      status: "error",
      message: authRefused(error)
        ? "Der Code ist ungültig oder abgelaufen. Fordere bei Bedarf einen neuen Code an."
        : later,
      email: input.data.email,
    };
  // Auth also confirms an unconfirmed sign-up with a recovery code and keeps
  // its password, which may be someone else's. Replace it in the same step,
  // as in confirmEmail.
  await setPasswordAfterCode(supabase, input.data.password);
  redirect("/account?notice=password-updated");
}

export async function changePassword(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = newPasswordSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const reader = await createSupabaseReadClient();
  const failed: FormState = {
    status: "error",
    message:
      "Das Passwort konnte nicht geändert werden. Versuche es erneut oder fordere über „Passwort vergessen?“ einen neuen Code an.",
  };
  const { data, error: sessionError } = await reader.auth.getUser();
  if (sessionError && !authRefused(sessionError)) return failed;
  if (!data.user?.email) redirect("/auth/login");
  // Only after the check, as in requireIdentity.
  const supabase = await createSupabaseServerClient();
  // Re-authenticate: an open session alone must not take over the account.
  // Only right after an e-mail code can the person not know a password.
  if (await passwordChangeNeedsCurrent(supabase)) {
    const errors = {
      currentPassword: "Bitte gib dein aktuelles Passwort ein.",
    };
    if (!input.data.currentPassword)
      return {
        status: "error",
        message: "Bitte gib zur Sicherheit dein aktuelles Passwort ein.",
        errors,
      };
    const login = await supabase.auth.signInWithPassword({
      email: data.user.email,
      password: input.data.currentPassword,
    });
    if (login.error?.code === "invalid_credentials")
      return {
        status: "error",
        message:
          "Das aktuelle Passwort stimmt nicht. Dein Passwort wurde nicht geändert.",
        errors,
      };
    if (login.error) return failed;
    if (login.data.user?.id !== data.user.id) {
      // The sign-in already wrote that account's session; do not keep it.
      await supabase.auth.signOut({ scope: "local" });
      return failed;
    }
  }
  const { error } = await supabase.auth.updateUser({
    password: input.data.password,
  });
  if (error?.code === "same_password")
    return {
      status: "error",
      message: "Bitte prüfe deine Eingaben.",
      errors: { password: "Wähle ein anderes Passwort als dein aktuelles." },
    };
  if (error?.code === "weak_password") return unsafePassword;
  if (error) return failed;
  redirect("/account?notice=password-updated");
}

export async function signOut(): Promise<FormState> {
  const unavailable: FormState = {
    status: "error",
    message: "Abmelden ist gerade nicht möglich. Bitte versuche es erneut.",
  };
  // The proxy could not renew the session, so Auth cannot end it now either.
  const reader = await createSupabaseReadClient();
  if ((await reader.auth.getSession()).error) return unavailable;
  // A session that is about to end needs no renewal first.
  const supabase = await createSupabaseServerClient(0);
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return unavailable;
  redirect("/auth/login");
}

export async function signOutAllDevices(): Promise<FormState> {
  // After an Auth error signOut would still clear this session's cookies. The
  // page would then go to login as if every device were signed out. The read
  // client cannot write cookies, so the error stays visible and a retry works.
  const supabase = await createSupabaseReadClient();
  const unavailable: FormState = {
    status: "error",
    message:
      "Abmelden auf allen Geräten ist gerade nicht möglich. Bitte versuche es erneut.",
  };
  // Without a valid session signOut sends nothing and still reports no error.
  const session = await supabase.auth.getUser();
  if (session.error) {
    if (!authRefused(session.error)) return unavailable;
    redirect("/auth/login?notice=devices-not-signed-out");
  }
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) return unavailable;
  return signOut();
}

export async function deleteAccount(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = deleteAccountSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error, form);
  const reader = await createSupabaseReadClient();
  const unavailable: FormState = {
    status: "error",
    message:
      "Dein Konto konnte gerade nicht gelöscht werden. Bitte versuche es später erneut.",
  };
  const { data, error: sessionError } = await reader.auth.getUser();
  if (sessionError && !authRefused(sessionError)) return unavailable;
  if (!data.user?.email) redirect("/auth/login");
  // Only after the check, as in requireIdentity.
  const supabase = await createSupabaseServerClient();
  // Re-authenticate: a copied session token alone must not erase the account.
  const login = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: input.data.password,
  });
  if (login.error?.code === "invalid_credentials")
    return {
      status: "error",
      message: "Das Passwort stimmt nicht. Dein Konto wurde nicht gelöscht.",
      errors: { password: "Bitte gib dein aktuelles Passwort ein." },
    };
  if (login.error) return unavailable;
  if (login.data.user?.id !== data.user.id) {
    // The sign-in already wrote that account's session; do not keep it.
    await supabase.auth.signOut({ scope: "local" });
    return unavailable;
  }
  // The database function also requires this fresh password sign-in.
  const { error } = await supabase.rpc("delete_own_account");
  if (error) return unavailable;
  // The account no longer exists; this only clears the local session cookies.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/auth/login?notice=account-deleted");
}
