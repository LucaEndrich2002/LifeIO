import { Card, CardContent } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";
import { AuthForm } from "@/features/auth/auth-form";
import type { AuthMode } from "@/features/auth/form-state";
import {
  changePassword,
  confirmEmail,
  requestRecovery,
  resendConfirmation,
  signIn,
  signUp,
  verifyRecovery,
} from "@/server/auth-actions";

const screens = {
  resend: {
    title: "Ein neuer Bestätigungscode.",
    description:
      "Falls die Registrierung noch nicht bestätigt ist, erhältst du einen neuen Code per E-Mail.",
    submitLabel: "Bestätigungscode anfordern",
    action: resendConfirmation,
  },
  login: {
    title: "Willkommen zurück.",
    description: "Melde dich an, um deinen persönlichen Überblick zu öffnen.",
    submitLabel: "Anmelden",
    action: signIn,
  },
  signup: {
    title: "Dein Anfang mit LifeOS.",
    description:
      "Erstelle dein Konto. Anschließend bestätigst du deine E-Mail-Adresse mit einem Code.",
    submitLabel: "Konto erstellen",
    action: signUp,
  },
  confirm: {
    title: "Bestätige deine E-Mail.",
    description:
      "Wenn die Registrierung möglich war, findest du einen sechsstelligen Code in deinem Postfach. Er gilt eine Stunde und kann einmal verwendet werden. Zur Sicherheit gibst du dazu dein Passwort ein.",
    submitLabel: "E-Mail bestätigen",
    action: confirmEmail,
  },
  recover: {
    title: "Passwort vergessen?",
    description:
      "Wir senden dir einen Code, mit dem du ein neues Passwort festlegen kannst.",
    submitLabel: "Code anfordern",
    action: requestRecovery,
  },
  recovery: {
    title: "Prüfe dein Postfach.",
    description:
      "Falls ein Konto zu dieser Adresse besteht, erhältst du einen sechsstelligen Code. Er gilt eine Stunde und kann einmal verwendet werden. Gib ihn zusammen mit deinem neuen Passwort ein.",
    submitLabel: "Passwort speichern",
    action: verifyRecovery,
  },
  password: {
    title: "Ein neues Passwort.",
    description: "Wähle ein langes Passwort, das du nur für LifeOS verwendest.",
    submitLabel: "Passwort speichern",
    action: changePassword,
  },
} as const;

export function AuthScreen({
  mode,
  notice,
  requireCurrentPassword,
}: {
  mode: AuthMode;
  notice?:
    | "account-deleted"
    | "devices-not-signed-out"
    | "password-not-set"
    | "password-unsafe";
  requireCurrentPassword?: boolean;
}) {
  const screen = screens[mode];
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      {notice === "account-deleted" && (
        <FormAlert
          role="status"
          tone="success"
          message="Dein Konto und alle deine Daten wurden gelöscht."
        />
      )}
      {notice === "devices-not-signed-out" && (
        <FormAlert
          role="status"
          tone="info"
          message="Du warst hier bereits abgemeldet. Andere Geräte wurden deshalb nicht abgemeldet. Melde dich an und versuche es im Profil erneut."
        />
      )}
      {notice === "password-not-set" && (
        <FormAlert
          role="status"
          tone="info"
          message="Dein Passwort wurde noch nicht gespeichert. Lege es hier fest."
        />
      )}
      {notice === "password-unsafe" && (
        <FormAlert
          role="status"
          tone="info"
          message="Dein Passwort wurde noch nicht gespeichert, weil es zu unsicher ist, zum Beispiel weil es aus einem Datenleck bekannt ist. Lege hier ein anderes fest."
        />
      )}
      <PageHeader
        eyebrow="Dein persönlicher Raum"
        title={screen.title}
        description={screen.description}
      />
      <Card>
        <CardContent>
          <AuthForm
            key={mode}
            mode={mode}
            action={screen.action}
            submitLabel={screen.submitLabel}
            requireCurrentPassword={requireCurrentPassword}
          />
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {mode !== "login" && mode !== "password" && (
          <TextLink href="/auth/login" tone="primary">
            Zur Anmeldung
          </TextLink>
        )}
        {mode === "login" && (
          <>
            <TextLink href="/auth/signup" tone="primary">
              Konto erstellen
            </TextLink>
            <TextLink href="/auth/recover" tone="primary">
              Passwort vergessen?
            </TextLink>
            <TextLink href="/auth/confirm" tone="primary">
              E-Mail bestätigen
            </TextLink>
          </>
        )}
        {mode === "recovery" && (
          <TextLink href="/auth/recover" tone="primary">
            Neuen Code anfordern
          </TextLink>
        )}
        {mode === "password" && (
          <>
            <TextLink href="/account">Zurück zum Profil</TextLink>
            <TextLink href="/auth/recover" tone="primary">
              Passwort vergessen?
            </TextLink>
          </>
        )}
        {mode === "confirm" && (
          <TextLink href="/auth/resend" tone="primary">
            Neuen Code anfordern
          </TextLink>
        )}
      </div>
    </div>
  );
}
