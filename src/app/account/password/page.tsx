import { AuthScreen } from "@/features/auth/auth-screen";
import { passwordChangeNeedsCurrent, requireIdentity } from "@/server/identity";
export const metadata = { title: "Passwort ändern" };
export default async function PasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase } = await requireIdentity();
  const { notice } = await searchParams;
  return (
    <AuthScreen
      mode="password"
      notice={
        notice === "password-not-set" || notice === "password-unsafe"
          ? notice
          : undefined
      }
      requireCurrentPassword={await passwordChangeNeedsCurrent(supabase)}
    />
  );
}
