import { AuthScreen } from "@/features/auth/auth-screen";
import { passwordChangeNeedsCurrent, requireIdentity } from "@/server/identity";
export const metadata = { title: "Passwort ändern" };
export default async function PasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase } = await requireIdentity();
  const notSet = (await searchParams).notice === "password-not-set";
  return (
    <AuthScreen
      mode="password"
      notice={notSet ? "password-not-set" : undefined}
      requireCurrentPassword={await passwordChangeNeedsCurrent(supabase)}
    />
  );
}
