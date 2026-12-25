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
