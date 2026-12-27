import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthScreen } from "@/features/auth/auth-screen";

// The names the browser shows in tabs and history, and reads out.
const titles: Record<string, string> = {
  login: "Anmelden",
  signup: "Konto erstellen",
  confirm: "E-Mail bestätigen",
  recover: "Passwort vergessen",
  recovery: "Neues Passwort festlegen",
  resend: "Neuer Bestätigungscode",
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ mode: string }>;
}): Promise<Metadata> {
  const { mode } = await params;
  // Even an undefined title would replace the general one.
  return Object.hasOwn(titles, mode) ? { title: titles[mode] } : {};
}

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const mode = z
    .enum(["login", "signup", "confirm", "recover", "recovery", "resend"])
    .safeParse((await params).mode);
  if (!mode.success) notFound();
  const { notice } = await searchParams;
  return (
    <AuthScreen
      mode={mode.data}
      notice={
        mode.data === "login" &&
        (notice === "account-deleted" || notice === "devices-not-signed-out")
          ? notice
          : undefined
      }
    />
  );
}
