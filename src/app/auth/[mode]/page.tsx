import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthScreen } from "@/features/auth/auth-screen";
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
  const deleted =
    mode.data === "login" && (await searchParams).notice === "account-deleted";
  return (
    <AuthScreen
      mode={mode.data}
      notice={deleted ? "account-deleted" : undefined}
    />
  );
}
