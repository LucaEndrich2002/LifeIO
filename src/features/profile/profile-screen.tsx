import { ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { supportedTimeZones } from "@/domain/profile";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { DeleteAccountForm } from "@/features/profile/delete-account-form";
import { ProfileForm } from "@/features/profile/profile-form";
import { requireIdentity } from "@/server/identity";

export async function ProfileScreen({
  passwordUpdated,
}: {
  passwordUpdated: boolean;
}) {
  const { supabase, user } = await requireIdentity();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name,time_zone,currency")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Profile could not be loaded.");
  const onboarding = profile
    ? await supabase
        .from("onboarding")
        .select("completed_at,month")
        .eq("user_id", user.id)
        .maybeSingle()
    : null;
  if (onboarding?.error) throw new Error("Onboarding status unavailable.");
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      {passwordUpdated && (
        <FormAlert
          role="status"
          tone="success"
          message="Dein Passwort wurde geändert."
        />
      )}
      <PageHeader
        eyebrow="Dein Konto"
        title={profile ? "Dein Profil." : "Richte dein Profil ein."}
        description="Dein Anzeigename und deine Zeitzone bilden den Anfang deines persönlichen LifeOS."
      />
      <Card>
        <CardContent>
          <ProfileForm
            initial={
              profile ?? { display_name: "", time_zone: "Europe/Berlin" }
            }
            timeZones={supportedTimeZones}
            clearNotice={passwordUpdated}
          />
        </CardContent>
      </Card>
      {profile ? (
        <ButtonLink
          href={
            onboarding?.data?.completed_at
              ? `/account/money?month=${onboarding.data.month.slice(0, 7)}`
              : "/account/onboarding"
          }
          variant="secondary"
          size="lg"
          className="w-full"
        >
          {onboarding?.data?.completed_at
            ? "Meine Finanzübersicht öffnen"
            : "Weiter zur Einrichtung"}
        </ButtonLink>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Speichere zuerst dein Profil. Danach kannst du Einkommen, Fixkosten
          und dein erstes Sparziel einrichten sowie erste Aufgaben anlegen.
        </p>
      )}
      {onboarding?.data?.completed_at && (
        <ButtonLink href="/account/home" size="lg" className="w-full">
          Mein Dashboard öffnen
        </ButtonLink>
      )}
      <div className="flex flex-wrap gap-3">
        {profile && (
          <ButtonLink href="/account/password" variant="secondary">
            Passwort ändern
          </ButtonLink>
        )}
        <SignOutButton allDevices />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Konto löschen</CardTitle>
          <CardDescription>
            Löscht dein Konto und alle deine Daten in LifeOS sofort und
            endgültig. Das lässt sich nicht rückgängig machen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountForm />
        </CardContent>
      </Card>
    </div>
  );
}
