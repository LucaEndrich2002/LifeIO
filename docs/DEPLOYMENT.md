# LifeOS – Beta online stellen

Stand: 26.12.2026. **Für die Beta noch nicht ausgeführt.** Eine kostenlose Testumgebung steht seit dem 26.12.2026 ([Ergebnis](#testumgebung-vom-26122026)); was dabei anders lief als beschrieben, ist unten eingearbeitet. Die Anleitung ist keine Beta-Freigabe; was dafür noch fehlt, steht in [V1_STATUS.md](product/V1_STATUS.md), Zeile „Hosting“ und folgende.

Kennzeichnung:

- **[Konto]**: braucht dein Konto beim Anbieter. Konto anlegen, anmelden, bezahlen und Bedingungen annehmen kannst nur du; einzelne Schritte kann ein Agent über einen von dir verbundenen Konnektor ausführen.
- **[Kosten]**: kann Geld kosten. Preise vor der Buchung beim Anbieter lesen.
- **[Entscheidung]**: getroffen in [OPEN_DECISIONS.md](OPEN_DECISIONS.md), änderbar durch den Projektinhaber. Die Nummer steht dabei.
- **[beim Anbieter prüfen]**: Verhalten hier nicht nachgewiesen. Vorher in der aktuellen Anbieterdokumentation oder am eigenen Projekt prüfen.

Namen von Menüs und Schaltern stammen aus der Anbieterdokumentation vom 25.12.2026 und können sich ändern. Entscheidend ist der Wert, nicht die Beschriftung.

## Vorher

1. Entscheidungen 1 bis 9 in [OPEN_DECISIONS.md](OPEN_DECISIONS.md) lesen und bei Bedarf ändern, vor allem Region (2) und Kostenrahmen (4). **[Entscheidung]**
2. `main` enthält den gewünschten Stand, und die CI dieses Commits ist grün.
3. Passwortmanager bereithalten. Datenbankpasswort, SMTP-Zugang und OpenAI-Schlüssel gehören nur dorthin und in die Felder der Anbieter: nie in Git, Chats, Screenshots oder Variablen mit `NEXT_PUBLIC_`.
4. Diesen Checkout wie in [DEVELOPMENT.md](DEVELOPMENT.md) einrichten (`pnpm install --frozen-lockfile`). Alle Befehle unten im Projektordner ausführen.

## 1. Supabase-Projekt anlegen

**[Konto]** **[Kosten]** (Entscheidung 4)

1. Auf `supabase.com` eine Organisation und darin ein neues Projekt anlegen.
2. Region: Empfohlen ist Frankfurt (`eu-central-1`). Eine bestimmte Region wählen, nicht die allgemeine Angabe „Europe“; die Region ist später nicht änderbar. **[Entscheidung]** 2
3. Ein langes, zufälliges Datenbankpasswort erzeugen und speichern.
4. PostgreSQL 17 verwenden, wie lokal (`supabase/config.toml`, `major_version`). Neue Projekte hatten das am 26.12.2026 ohne eigene Einstellung.
5. Tarif bewusst wählen: Free-Projekte pausieren bei zu wenig Aktivität und haben keine täglichen Sicherungen.

## 2. Data API absichern, vor der ersten Migration

**[Konto]**

1. In den Einstellungen der Data API **„Automatically expose new tables“ ausschalten**. Der Schalter wirkt nur auf Objekte, die danach entstehen; deshalb kommt er vor Schritt 3. Ohne Dashboard bewirkt das als Rolle `postgres` dasselbe, für `tables`, `sequences` und `functions`: `alter default privileges in schema public revoke all on <Objektart> from anon, authenticated, service_role;`
2. Freigegebene Schemas: nur `public`. Extra search path: `public, extensions`. Höchstens 1000 Zeilen je Antwort.
3. Storage, Realtime und Edge Functions nutzt LifeOS nicht. Dort nichts anlegen.

## 3. Datenbank einrichten

**[Konto]** Die CLI liegt als Version 2.117.0 im Repository; keine andere installieren.

```sh
pnpm exec supabase login
pnpm exec supabase link --project-ref <Projekt-Ref>
pnpm exec supabase db push --linked --dry-run
```

1. `login` öffnet den Browser. Die Projekt-Ref steht in der Adresse des Dashboards. Das Datenbankpasswort nur auf Nachfrage eingeben, nicht als Option im Befehl; sonst bleibt es im Verlauf des Terminals.
2. Der Probelauf muss genau die 24 Dateien aus `supabase/migrations` nennen, von `20260920160000_profiles.sql` bis `20261231180000_running_rate_correction.sql`. Er ändert nichts. Bei einer anderen Liste abbrechen: Dann ist es das falsche Projekt oder nicht mehr leer.
3. Erst dann anwenden und vergleichen:

```sh
pnpm exec supabase db push --linked
pnpm exec supabase migration list --linked
```

4. Beide Spalten der Liste müssen dieselben 24 Versionen zeigen.
5. Verknüpfung lösen, damit spätere lokale Befehle nicht versehentlich die Cloud treffen: `pnpm exec supabase unlink`.

Ob diese Befehle ohne laufendes Docker funktionieren, ist hier nicht erprobt. **[beim Anbieter prüfen]**

Bei einem Fehler nicht wiederholen und nichts von Hand reparieren, sondern nach [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#fehlgeschlagene-migration-in-produktion) vorgehen.

**Nie gegen das Cloud-Projekt ausführen:**

- `supabase config push`: überträgt die lokalen Entwicklungswerte, darunter die Site URL `http://127.0.0.1:3000`, eine Sekunde Mailabstand und die offene Registrierung.
- `supabase db reset --linked`: löscht alle Daten.
- `supabase migration repair` und `db push --include-seed`.

## 4. Auth einstellen

**[Konto]** `supabase/config.toml` gilt nur lokal. Jeden Wert im Dashboard unter „Authentication“ selbst setzen und danach noch einmal lesen. „Skript“ heißt: Das Prüfskript aus Schritt 8 sieht den Wert. Alles andere sieht nur, wer im Dashboard nachschaut.

| Einstellung                                                | Wert                                                                                        | Lokaler Name                    | Kontrolle         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------- | ----------------- |
| E-Mail-Anmeldung                                           | an                                                                                          | –                               | Skript            |
| Confirm email                                              | **an**                                                                                      | `enable_confirmations`          | Skript            |
| Allow new users to sign up                                 | **[Entscheidung]** 1; für die Abnahme in Schritt 9 an                                       | `enable_signup`                 | Skript, `HINWEIS` |
| Allow anonymous sign-ins                                   | aus                                                                                         | `enable_anonymous_sign_ins`     | Skript            |
| Telefon und alle externen Anbieter (Google, Apple usw.)    | aus                                                                                         | –                               | Skript            |
| SAML, Passkeys                                             | aus                                                                                         | –                               | Skript            |
| Web3                                                       | aus                                                                                         | –                               | Dashboard         |
| Mindestlänge des Passworts                                 | **12**                                                                                      | `minimum_password_length`       | Dashboard         |
| Secure password change (erneute Anmeldung nach 24 Stunden) | **an**                                                                                      | `secure_password_change`        | Dashboard         |
| Secure email change (beide Adressen bestätigen)            | an                                                                                          | `double_confirm_changes`        | Dashboard         |
| Länge des E-Mail-Codes                                     | **6**                                                                                       | `otp_length`                    | Dashboard         |
| Gültigkeit des E-Mail-Codes                                | 3600 Sekunden                                                                               | `otp_expiry`                    | Dashboard         |
| Gültigkeit des Zugriffstokens                              | 3600 Sekunden                                                                               | `jwt_expiry`                    | Dashboard         |
| Refresh-Token-Rotation mit Erkennung von Wiederverwendung  | an                                                                                          | `enable_refresh_token_rotation` | Dashboard         |
| Reuse-Intervall                                            | 10 Sekunden                                                                                 | `refresh_token_reuse_interval`  | Dashboard         |
| Signierschlüssel („JWT signing keys“ in den Einstellungen) | **ES256** (ECC P-256) als aktiver Schlüssel                                                 | –                               | Skript, teilweise |
| Site URL                                                   | endgültige Adresse der App, `https://<Domain>`                                              | `site_url`                      | Dashboard         |
| Weitere Redirect URLs                                      | keine                                                                                       | `additional_redirect_urls`      | Dashboard         |
| Mindestabstand zwischen Mails je Person                    | 60 Sekunden, **nicht** die lokale 1 Sekunde; erst nach Schritt 5.1 einstellbar              | `max_frequency`                 | Dashboard         |
| Mails pro Stunde                                           | zur Zahl der Testpersonen passend, nicht die lokalen 100; erst nach Schritt 5.1 einstellbar | `email_sent`                    | Dashboard         |

Dazu:

- **Signierschlüssel:** Ist noch das alte JWT-Secret (HS256) aktiv, vor den ersten echten Konten auf ES256 wechseln. Das Skript sieht nur, dass ein ES256-Schlüssel veröffentlicht ist; auch ein wartender Schlüssel steht in dieser Liste. Welcher gerade signiert, zeigt das Dashboard. Ein späterer Wechsel läuft nach [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#signierschlüssel-wechseln).
- **Sitzungsdauer:** Höchstdauer und Inaktivitätsgrenze gibt es ab dem Tarif Pro. **[Entscheidung]** 10 **[Kosten]**
- **Bekannt gewordene Passwörter ablehnen** („Leaked password protection“): gibt es ab dem Tarif Pro, die Testumgebung hat es deshalb nicht. Supabase vergleicht dann mit bekannten Datenlecks. Lehnt Supabase ein Passwort so ab (`weak_password`), sagen Registrierung und Passwortänderung das am Feld. Mit der eingeschalteten Prüfung selbst ist das noch nicht erprobt, nur mit Unit-Tests.
- **Anfragegrenzen je IP-Adresse:** Supabase sieht voraussichtlich alle Anmeldungen unter der Adresse des App-Servers. Dann können Fehlversuche einer Person andere aussperren. Gegenmaßnahme ist die Firewall-Regel bei Vercel, sie mindert das Risiko nur: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), B2. **[Entscheidung]** 9
- Warum diese Werte gelten und welche Restrisiken bleiben, steht in [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), Abschnitte „Sitzungen, Tokenablauf und Signierschlüssel“ und „Nicht abgedeckt“.

## 5. Mailversand und Vorlagen

**[Konto]** **[Kosten]** **[Entscheidung]** 3

1. Eigenen SMTP-Versand einrichten, zuerst. Der eingebaute Versand von Supabase erreicht nur Mitglieder deiner Organisation und höchstens zwei Mails pro Stunde. In neuen Free-Projekten lassen sich die Vorlagen ohne eigenen SMTP-Versand nicht ändern. Danach den Mindestabstand und die Mails pro Stunde aus Schritt 4 setzen; das Stundenlimit springt beim Einschalten auf 30.
2. Beim Mailanbieter die Absenderdomain bestätigen (SPF, DKIM, DMARC). Verfolgung von Klicks und Öffnungen dort ausschalten.
3. Danach unter „Email Templates“ drei Vorlagen ersetzen:

| Vorlage             | Betreff                                 | Inhalt                                                                            |
| ------------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| Confirm sign up     | Bestätige dein LifeOS-Konto             | [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html) |
| Reset password      | Dein Code für ein neues LifeOS-Passwort | [`supabase/templates/recovery.html`](../supabase/templates/recovery.html)         |
| Magic link oder OTP | Dein LifeOS-Code                        | wie `confirmation.html`; LifeOS verschickt diese Mail nicht                       |

4. In allen drei Vorlagen darf als Variable **nur `{{ .Token }}`** stehen, nie `{{ .ConfirmationURL }}`. Ein Link würde ein Konto ohne den Passwortschritt der App bestätigen und die Behebung von Befund B1 umgehen ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md)).

## 6. Vercel-Projekt anlegen

**[Konto]** **[Kosten]** (Entscheidung 4)

1. Zuerst GitHub mit dem Vercel-Konto verbinden (Kontoeinstellungen, Anmeldeverbindungen). Ohne diese Verbindung scheitern Import und Deployment aus dem Repository, auch wenn es öffentlich ist.
2. Auf `vercel.com` ein Projekt aus dem GitHub-Repository importieren. Der Import startet sofort ein erstes Deployment; deshalb die Variablen schon auf dieser Seite eintragen.
3. Framework: Next.js, Root Directory: Projektwurzel. Build- und Installationsbefehl nicht ändern.
4. Umgebungsvariablen **nur für „Production“**:

| Variable                               | Wert                                                | Wann                                                           |
| -------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://<Projekt-Ref>.supabase.co`                 | immer                                                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable Key (`sb_publishable_…`) aus „API Keys“ | immer                                                          |
| `OPENAI_API_KEY`                       | Schlüssel, als „Secret“ gespeichert                 | nur bei KI-Entscheidung „ja“ **[Entscheidung]** 5 **[Kosten]** |
| `OPENAI_MODEL`                         | Name des Modells                                    | nur zusammen mit `OPENAI_API_KEY`                              |

Kein Secret Key und kein Service-Role-Schlüssel: Die App braucht keinen. Eine Änderung an Variablen wirkt erst nach einem neuen Deployment.

5. Node.js-Version **24.x** (Settings, „Build and Deployment“). `package.json` verlangt `>=24 <25` und hat bei Vercel Vorrang; neue Projekte stehen sonst auf 26.x.
6. pnpm: Die Variable `ENABLE_EXPERIMENTAL_COREPACK=1` setzen. Damit nahm der Build am 26.12.2026 genau 10.34.5 aus `package.json`; ohne sie wählt Vercel die Version nach der Lockdatei, das kann 9 oder 10 sein.
7. Region der Funktionen nahe an der Datenbank: Empfohlen ist Frankfurt (`fra1`) zu Supabase Frankfurt (Settings, „Functions“). Ohne Einstellung laufen sie in Washington. **[Entscheidung]** 2 In welcher Region der Next.js-Proxy (`src/proxy.ts`) läuft, ist eigens festzustellen: Vercel verteilt Middleware standardmäßig auf alle Regionen. **[beim Anbieter prüfen]**
8. Vorschau-Deployments, eine von zwei Möglichkeiten:
   - **Aus:** Settings, „Build and Deployment“, „Ignored Build Step“ auf „Only build production“.
   - **An, mit eigenem Supabase-Projekt:** Schritte 1 bis 5 für ein zweites Projekt mit fiktiven Daten wiederholen und dessen beide Werte nur für „Preview“ eintragen.
   - Nie die Werte des Produktionsprojekts für „Preview“ verwenden.
9. „Deployment Protection“: „Standard Protection“. Damit bleibt die Produktionsdomain erreichbar, alles andere verlangt eine Vercel-Anmeldung.
10. Nach diesen Einstellungen neu deployen; Region und Node-Version in der Übersicht des Deployments ablesen.

Ab jetzt löst jeder Push auf `main` ein Deployment aus. Ob Vercel dabei auf die CI wartet, ist einzustellen. **[beim Anbieter prüfen]** Bei Änderungen mit Migration immer zuerst die Migration anwenden, dann die App ([Regeln](PRODUCTION_RECOVERY_DRAFT.md#schema-kompatibilität-expandcontract)).

## 7. Domain verbinden

**[Konto]** **[Kosten]**

1. Eigene Domain in Vercel hinzufügen und die angezeigten DNS-Einträge beim Domainanbieter setzen. Eine Adresse festlegen (mit oder ohne `www`); die andere leitet dorthin weiter.
2. Genau diese Adresse in Supabase als Site URL eintragen (Schritt 4).
3. HTTPS und HSTS liefert Vercel; die App setzt HSTS nicht selbst. Schritt 8 prüft beides.

## 8. Prüfskript ausführen

Das Skript stellt nur lesende Anfragen ohne Anmeldung und braucht nur die beiden öffentlichen Werte. Einen geheimen Schlüssel weist es ab. In PowerShell:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = "https://<Projekt-Ref>.supabase.co"
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "<Publishable Key>"
pnpm check:deployment https://<Domain>
```

Jede Zeile beginnt mit `OK`, `FEHLER` oder `HINWEIS`. Bei einem `FEHLER` endet das Skript mit Exit 1; dann keine Personen einladen. Häufige Ursachen:

| Meldung                                        | Zuerst prüfen                                                                                                                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Startseite: HTTP 401                           | Schritt 6.9: Der Schutz gilt auch für die Produktionsdomain                                                                                                                                               |
| Startseite: HTTP 307 oder 308                  | Die andere Adresse (mit oder ohne `www`) angeben                                                                                                                                                          |
| Kontobereich: HTTP 200 oder 500 ohne Umleitung | Schritt 6.4: Variablen fehlen oder nach der Änderung nicht neu deployt                                                                                                                                    |
| Fremde Bildadressen                            | Mit HTTP 401 oder 5xx zuerst die Startseite klären. Sonst `images` in `next.config.ts` prüfen: Die App antwortet auf `/_next/image` mit 404; Vercel antwortet selbst und lehnt fremde Adressen mit 400 ab |
| Supabase: HTTP 401                             | Projekt-URL und Schlüssel gehören nicht zusammen                                                                                                                                                          |
| Tabellen: Tabelle fehlt                        | Schritt 3                                                                                                                                                                                                 |
| Tabellen: liefert Zeilen                       | **Sofort anhalten.** Daten sind ohne Anmeldung lesbar; Data API im Dashboard abschalten, dann Schritte 2 und 3 prüfen                                                                                     |

`HINWEIS` zur Registrierung ist kein Fehler: Vergleiche den Wert mit Entscheidung 1.

Nennt das Skript Tabellen als „lesbar, aber leer“, ist das kein Beleg für Schutz: Vor dem ersten Konto sind alle Tabellen leer. Richtig ist, dass jede Tabelle den Zugriff ablehnt; sonst Schritte 2 und 3 prüfen.

Das Skript belegt nicht: Passwortlänge, Codes, Token-Laufzeiten, Mailvorlagen, Redirect URLs, aktiver Signierschlüssel, Rechte an Datenbankfunktionen, Cookie-Attribute und Anfragegrenzen. Die Rechte prüft die CI am selben Schema, aber nur lokal ([DATABASE_SECURITY_STATUS.md](DATABASE_SECURITY_STATUS.md)).

## 9. Von Hand abnehmen

Mit einem eigenen Prüfkonto und **nur fiktiven Beträgen**, einmal am Rechner und einmal am Smartphone. Datum, Commit und Ergebnis je Punkt notieren, keine Codes, Passwörter oder Cookies.

1. **Registrierung:** Konto mit einer Adresse anlegen, die nicht zu deiner Supabase-Organisation gehört. Die Mail kommt an, enthält einen sechsstelligen Code und keinen Link. Ein Passwort mit 11 Zeichen wird abgelehnt.
2. **Bestätigung:** Ein falscher Code wird abgelehnt. Der richtige Code führt mit dem Passwort ins Konto. Derselbe Code funktioniert kein zweites Mal.
3. **Anmeldung:** Abmelden, falsches Passwort (abgelehnt), richtiges Passwort (Konto öffnet sich). In den Entwicklerwerkzeugen haben die Sitzungs-Cookies `HttpOnly`, `Secure`, `SameSite=Lax` und höchstens 30 Tage Laufzeit.
4. **Kernabläufe:** Einrichtung abschließen, je eine Einnahme, Ausgabe, ein Budget, Ziel, eine Aufgabe und einen Termin speichern, neu laden, Werte vergleichen.
5. **Kontentrennung:** Mit einem zweiten Prüfkonto sind keine Daten des ersten sichtbar, auch nicht über eine kopierte Zieladresse.
6. **Wiederherstellung:** „Passwort vergessen?“, Code aus der Mail und neues Passwort eingeben. Das alte Passwort wird danach abgelehnt.
7. **Passwortänderung:** Ein falsches aktuelles Passwort wird abgelehnt, das richtige ändert es. Ein zweites angemeldetes Gerät ist danach abgemeldet.
8. **Löschung:** Prüfkonto in der App endgültig löschen. Die Anmeldung scheitert danach, und das Konto fehlt in der Nutzerliste im Supabase-Dashboard. Das belegt auch, dass `delete_own_account()` in der Cloud aus `auth.users` löschen darf.
9. Registrierung nach Entscheidung 1 einstellen und Schritt 8 noch einmal ausführen. Ist sie abgeschaltet, muss „Konto erstellen“ melden, dass es neue Konten nur auf Einladung gibt, und auf „Passwort vergessen?“ verweisen (seit 31.12.2026; nur per Unit-Test geprüft, gegen ein Supabase-Projekt mit abgeschalteter Registrierung noch nie).

## Danach

- Sicherung und Restore-Probe vor den ersten echten Daten: [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#nächste-erprobung). **[Entscheidung]** 8 Dort steht auch, was der Anbieter nach einem Restore noch bestätigen muss.
- App zurücksetzen: [App-Rückfall](PRODUCTION_RECOVERY_DRAFT.md#app-rückfall).
- Schritt 8 nach jedem Deployment und nach jeder Änderung im Supabase-Dashboard wiederholen.
- Ergebnis mit Datum in [V1_STATUS.md](product/V1_STATUS.md), Zeile „Hosting“, festhalten.

## Testumgebung vom 26.12.2026

Eingerichtet über die Konnektoren von Supabase und Vercel in Claude, Commit `8dd771f`, nur für fiktive Daten. Adresse und Projektkennungen stehen bewusst nicht im öffentlichen Repository.

**Eingerichtet:** Supabase Free in Frankfurt (`eu-central-1`, PostgreSQL 17.12), Vercel Hobby mit Funktionen in `fra1`, Node.js 24.x, „Standard Protection“, keine Vorschau-Deployments, KI aus.

**Bestanden:**

- Prüfskript aus Schritt 8: keine Zeile mit `FEHLER`; `HINWEIS`: Registrierung offen.
- Alle 21 Migrationen stimmen per Prüfsumme mit den Dateien überein.
- Rechte wie in `tests/integration/security-posture.test.ts`: 16 Tabellen, 29 Funktionen, 18 Regeln, keine Abweichung.
- Kernabläufe und Kontentrennung mit zwei erfundenen Konten als Rolle `authenticated`, direkt in der Datenbank und danach zurückgerollt. `delete_own_account()` löscht in der Cloud aus `auth.users`, alle Zeilen des Kontos verschwinden, das andere Konto bleibt.
- `postgres` hat das Löschrecht auf `auth.sessions` und `auth.refresh_tokens`; ein Restore wurde nicht erprobt.
- Abnahme im Browser über die öffentliche Adresse, automatisiert mit Playwright und fünf erfundenen Konten. Aus Schritt 9 bestanden: Punkt 3 (Anmeldung und Cookies), 4 (Kernabläufe, dazu Meilenstein, Wochenrückblick und Hinweise), 5 (Kontentrennung), 7 (Passwortänderung) und 8 (Löschung). Kernabläufe und Löschung in Chromium am Rechner und in Pixel-Größe, Firefox und WebKit in iPhone-Größe, die übrigen Punkte in Chromium am Rechner. Aus Punkt 1 nur, dass 11 Zeichen abgelehnt werden. Danach waren alle Konten gelöscht; Vercel meldete keine Laufzeitfehler.

Die Prüfkonten wurden direkt in der Datenbank bestätigt angelegt, weil Mails an erfundene Adressen nicht ankommen. Registrierung per Mail und Wiederherstellung sind damit **nicht** belegt; zur Registrierung siehe unten „Konto des Eigentümers“. WebKit schreibt beim schnellen Verlassen einer Seite „due to access control checks“ in die Konsole: Das sind abgebrochene Vorab-Ladevorgänge, kein Fehler.

**Auth-Einstellungen aus Schritt 4**, vom Eigentümer im Dashboard gesetzt und danach am Verhalten gemessen, wieder mit einem erfundenen Konto:

- Site URL: Das Auth-Protokoll nennt die Adresse der App.
- Mindestlänge 12: Eine Registrierung mit 11 Zeichen direkt an Supabase Auth scheitert mit `weak_password`.
- „Secure password change“: Eine zwei Tage alte Sitzung bekommt direkt an Supabase Auth `reauthentication_needed`. In der App gelingt die Änderung mit dem aktuellen Passwort trotzdem.
- ES256 signiert aktiv, das Zugriffstoken gilt 3600 Sekunden.
- Refresh-Tokens wechseln bei jeder Erneuerung. Ein abgelöstes Token wird sofort noch angenommen, nach 11,5 Sekunden mit `refresh_token_already_used` abgelehnt und beendet die Sitzung (Version 1, wie lokal).
- Nur vom Eigentümer gesetzt, nicht gemessen: „Secure email change“ und Codelänge 6. Nicht nachgesehen: Gültigkeit des Codes, weitere Redirect URLs, Web3.

**Hinweise der Supabase-Berater** (Sicherheit zuletzt abgerufen am 31.12.2026): „Leaked Password Protection Disabled“ (erst ab Pro, siehe Schritt 4). 17-mal „Signed-In Users Can Execute SECURITY DEFINER Function“, bis zum 29.12.2026 16-mal; seit dem neunten Deployment kommt `set_no_fixed_costs` dazu. Das sind genau die 17 aufrufbaren Funktionen, über die LifeOS schreibt; sie sind gewollt. Dazu ein fehlender Index für `expenses_successor_owner` und unbenutzte Indizes; bei leerer Datenbank ohne Aussage. Der gemeldete Index ist unnötig: `superseded_by` ist eindeutig und hat dadurch bereits einen.

**Anders als in der Anleitung:**

- Migrationen über den Konnektor statt `supabase db push`. Supabase vergibt dabei eigene Versionsnummern nach der Uhrzeit. `supabase db push` erkennt die Dateien an diesem Projekt deshalb voraussichtlich nicht als angewendet: **dort nicht verwenden**, weitere Migrationen ebenfalls über den Konnektor einspielen. Das Projekt für die Beta neu und nach Schritt 3 anlegen.
- Vercel ist nicht mit GitHub verbunden. Der Build lädt den genannten Commit selbst; ein Push auf `main` ändert die Testumgebung nicht.

**Offen:** Schritt 5, eigene Domain und aus Schritt 9 die Punkte 1, 2 und 6 sowie 9 und auf einem echten Smartphone alles außer der Anmeldung. Mit dem eingebauten Mailversand enthält die Bestätigungsmail einen Link statt eines Codes und erreicht nur Mitglieder der Supabase-Organisation. „Passwort vergessen?“ verlangt den Code und funktioniert deshalb erst nach Schritt 5. Keine anderen Personen einladen.

**Mail-Limit beim Testen:** Drei Registrierungen des Eigentümers scheiterten am 26.12.2026 mit `over_email_send_rate_limit`, obwohl noch keine Mail verschickt war. Supabase Auth 2.200.0 zählt laut Quelltext auch Registrierungen mit, deren Adresse danach mit `email_address_invalid` abgelehnt wird. Die Zeiten passen zu zwei Mails Vorrat, danach eine pro Stunde. Bis Schritt 5 also keine Registrierungen mit erfundenen Adressen testen.

**Zweites Deployment am 26.12.2026**, Commit `8efb754`: Registrierung, Anmeldung und Codeseiten zeigen Eingabefehler jetzt dauerhaft am Feld. Nach dem Deployment online geprüft: ungültige Eingaben auf `/auth/signup`, `/auth/login`, `/auth/confirm` und `/auth/recovery` in Chromium, Firefox und WebKit in iPhone-Größe; Prüfskript ohne `FEHLER`; keine Laufzeitfehler bei Vercel. Die übrigen Ergebnisse oben stammen von `8dd771f`; dazwischen hat sich am App-Code nur dieses Formular geändert. Die Meldung zum Mail-Limit erschien am selben Abend online beim Eigentümer (`over_email_send_rate_limit`).

**Drittes Deployment am 26.12.2026**, Commit `bf04958`: Die öffentliche Vorschau ist jetzt deutlich vom Konto getrennt (Hinweis „Das ist nicht dein Konto“, eigener Browsertitel, kein Weg mehr aus dem Konto-Rahmen auf `/`, Knopf zum Konto auf der 404-Seite). Nach dem Deployment online geprüft, ohne Anmeldung: Startseite, `/money`, 404-Seite und der Weg von dort zur Anmeldung in Chromium (Rechner, Pixel-Größe, 320 px breit), Firefox und WebKit in iPhone-Größe; Prüfskript ohne `FEHLER`; keine Laufzeitfehler bei Vercel. Die Änderungen im Kontobereich sind online nicht angesehen; sie belegen Unit-Tests und die Auth-Browsertests in [CI](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52011722219).

**Viertes Deployment am 27.12.2026**, Commit `b8be1dd`: Sicherheitsupdates mittelbarer Pakete, Korrekturen an Formularen und Anmeldung ([Einzelheiten](SECURITY_REVIEW_STATUS.md#nachtrag-vom-27122026-anmeldung-und-störungen)) und ein eigener Seitentitel je Bereich. CI [52154873187](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52154873187) bestand. Online geprüft am 27. und 28.12.2026 mit fünf erfundenen Konten: Kernabläufe und Löschung in Pixel-Größe, Firefox und WebKit in iPhone-Größe; am Rechner in Chromium dazu Kontentrennung, Passwortänderung und Ende der anderen Sitzungen. Neu dabei: Profil zweimal hintereinander speichern, Seitentitel, Fokus auf dem fehlerhaften Terminfeld und das Absenden der Anmeldung ohne JavaScript. Letzteres scheiterte mit der alten Version online an `Invalid Server Actions request`. Prüfskript ohne `FEHLER`; für die neue Version keine Laufzeitfehler bei Vercel. Danach waren alle Testkonten gelöscht. Nicht online geprüft: das Verhalten bei einem Ausfall oder einer Überlastung von Auth; das belegen Unit-Tests und lokale Browserläufe mit einem nachgestellten Auth-Dienst.

**Fünftes Deployment am 29.12.2026**, Commit `00880f7`: Die Anmeldung öffnet Home statt des Profils, so vom Eigentümer am selben Tag entschieden. CI [52597283420](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52597283420) bestand. Der erste Lauf auf `20fb353` ([52595462934](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52595462934)) scheiterte an zwei Prüfungen, die noch vom Profil ausgingen. Online geprüft mit fünf erfundenen Konten in Pixel-Größe, Firefox, WebKit in iPhone-Größe und Chromium am Rechner: Ein neues Konto landet beim Profil, eines mit offener Einrichtung bei den Fixkosten als nächstem Schritt, ein fertiges auf Home. Dazu bestanden Kernabläufe, Löschung und das Absenden der Anmeldung ohne JavaScript, am Rechner auch Kontentrennung und Passwortänderung. Prüfskript ohne `FEHLER`, keine Laufzeitfehler, danach blieb nur das Konto des Eigentümers. WebKit meldet „due to access control checks“, wenn eine Seite im ersten Moment wieder verlassen wird; bleibt sie offen, laden alle Vorabladungen.

**Sechstes Deployment am 29.12.2026**, Commit `5298de3`: Verhalten bei Störungen ([Einzelheiten](SECURITY_REVIEW_STATUS.md#nachtrag-vom-29122026-verhalten-bei-störungen)), geplante Sparraten lassen sich zurücknehmen und verschieben ([SAVINGS_GOALS_STATUS.md](SAVINGS_GOALS_STATUS.md)), Eurozeichen in Beträgen, Fokus und Ansagen nach dem Speichern. CI [52618659625](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52618659625) bestand vollständig. Die Migration `20261229180000_planned_rate_correction.sql` wurde unmittelbar vor dem Deployment über den Konnektor eingespielt: Vorher und nachher stimmte der Funktionstext per Prüfsumme mit dem Repository überein, Eigentümer und Rechte blieben gleich; das Projekt hat jetzt 22 Migrationen. Online geprüft mit fünf erfundenen Konten in Pixel-Größe, Firefox, WebKit in iPhone-Größe und Chromium am Rechner: Kernabläufe und Löschung, dazu eine Einzahlung mit Eurozeichen, der vorgelesene Titel, eine geplante Rate vorziehen und nach hinten schieben, die Ablehnung im laufenden Monat, der Fokus bei leerem Meilenstein und die Meldung nach dem Wochenrückblick; am Rechner auch Kontentrennung und Passwortänderung. Prüfskript ohne `FEHLER`, keine Laufzeitfehler, danach blieb nur das Konto des Eigentümers. Nicht online geprüft: das Verhalten bei einer Störung und bei verlorener Antwort; das belegen Unit-Tests und lokale Browserläufe mit einem nachgestellten Auth-Dienst.

**Siebtes Deployment am 30.12.2026**, Commit `69b65db`: die Korrekturen aus der [Sichtprüfung der privaten Seiten](design/DESIGN_SYSTEM.md), dazu eine verständliche Meldung, wenn ein Passwort als unsicher abgelehnt wird. CI [52638625687](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52638625687) bestand vollständig. Keine neue Migration. Beim Umschalten beantwortete die App 99 Anfragen im Sekundentakt ohne Fehler. Online geprüft mit fünf erfundenen Konten wie beim sechsten Deployment: Kernabläufe und Löschung in Pixel-Größe, Firefox und WebKit in iPhone-Größe, am Rechner in Chromium Löschung, Kontentrennung und Passwortänderung. Prüfskript ohne `FEHLER`, keine Laufzeitfehler. Nicht online geprüft: die neue Passwortmeldung, weil der Schutz vor geleakten Passwörtern erst im bezahlten Supabase-Tarif einschaltbar ist; das belegen Unit-Tests.

**Rückfall geprobt am 30.12.2026:** vom siebten auf das sechste Deployment und wieder vor, danach noch einmal zurück und mit dem neuen Build des achten Deployments vor. Messwerte und Grenzen stehen unter [App-Rückfall](PRODUCTION_RECOVERY_DRAFT.md#app-rückfall).

**Achtes Deployment am 30.12.2026**, Commit `1bf3458`: acht kleine Korrekturen aus der [Gegenprobe der Bilder](design/DESIGN_SYSTEM.md), vor allem Marken für überfällige Aufgaben und überschrittene Zieldaten im Wochenrückblick. CI [52644331544](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52644331544) bestand vollständig. Keine neue Migration. Online geprüft wie beim siebten Deployment, wieder mit fünf erfundenen Konten; die geänderten Seiten zusätzlich am Rechner und in Smartphone-Größe aufgerufen. Prüfskript ohne `FEHLER`, keine Laufzeitfehler. Alle erfundenen Konten wurden über die App gelöscht. Nicht online geprüft: die Einzahl bei genau einem neuen Hinweis, das belegt ein Unit-Test.

**Neuntes Deployment am 31.12.2026**, Commit `0ad4460`: die Angabe „Ich habe keine Fixkosten“ in der Einrichtung und unter „Fixkosten verwalten“ ([Regeln](FIXED_COSTS_BUDGET_STATUS.md), [Entscheidung 21g](OPEN_DECISIONS.md)). CI [52884736837](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52884736837) bestand vollständig. Die Migration `20261231090000_no_fixed_costs.sql` wurde nach dem grünen Lauf und vor dem Deployment unverändert über den Konnektor eingespielt; das Projekt hat jetzt 23 Migrationen. Nachgelesen: die neue Spalte ohne Vorgabewert, 30 Funktionen in `public`, davon 20 `security definer`; die Texte von `save_onboarding_step`, `read_money_month` und `set_no_fixed_costs` stimmen per Prüfsumme mit dem Repository überein, Eigentümer und Rechte der beiden ersetzten Funktionen blieben gleich. `set_no_fixed_costs` darf `authenticated` ausführen und `anon` nicht; ein abgemeldeter Aufruf über die Data API endet mit 42501. Online geprüft mit fünf erfundenen Konten wie beim siebten Deployment. Dazu neu, am Rechner in Chromium: die Einrichtung mit der Angabe bis zur Übersicht, der Satz dazu in Money, Zurücknehmen und erneutes Angeben unter „Fixkosten verwalten“ mit Statusmeldung und Fokus. Prüfskript ohne `FEHLER`, keine Laufzeitfehler. Alle erfundenen Konten wurden über die App gelöscht; im Projekt steht danach keine Angabe. Die geänderte Abfrage für die [Messzahlen](BETA_OPERATIONS_DRAFT.md#messplan-o08) lief dort ohne Fehler. Nicht online geprüft: ein Eintrag, der nach der Angabe entsteht („Davor keine Fixkosten“), und die Monate vor dem Startmonat; das belegen die Datenbank- und Browsertests in CI.

**Rückfall über die 23. Migration geprobt am 31.12.2026:** vom neunten auf das achte Deployment und wieder vor, ohne neuen Build; die Datenbank blieb auf dem Stand mit 23 Migrationen. Danach lief wieder das neunte Deployment. Messwerte und Grenzen stehen unter [App-Rückfall](PRODUCTION_RECOVERY_DRAFT.md#app-rückfall).

**Zehntes Deployment am 31.12.2026**, Commit `d9414c7`: Einzahl nach einer Eins bei Meilensteinen und Zielen, die Übersicht am Ende der Einrichtung nennt nur noch, was fehlt, und klarere Texte in der öffentlichen Vorschau. CI [52895556081](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52895556081) bestand vollständig. Keine neue Migration. Online geprüft wie beim siebten Deployment, wieder mit fünf erfundenen Konten; die Zielseite zeigt nach dem ersten erledigten Meilenstein „1 von 1 Meilenstein erledigt“. Prüfskript ohne `FEHLER`, keine Laufzeitfehler. Alle erfundenen Konten wurden über die App gelöscht. Nicht online geprüft: der neue Satz der Bestätigungsmail (die Vorlagen aus Schritt 5 sind im Projekt noch nicht gesetzt), die Übersicht der Einrichtung mit nur einer fehlenden Angabe und die Einzahl auf Home, im Wochenrückblick und im KI-Zielformular; das belegen Unit- und Browsertests in CI.

**Elftes Deployment am 31.12.2026**, Commit `55118d4`: Ein Speichern, dessen Antwort ausbleibt, behält das Formular und sagt, dass es nicht bestätigt ist; die Sparrate des laufenden Monats lässt sich berichtigen ([Entscheidung 21h](OPEN_DECISIONS.md)); dazu klarere Meldungen bei geschlossener Registrierung und wenn Auth nicht antwortet, und lange Namen ohne Leerzeichen umbrechen ([Einzelheiten](SECURITY_REVIEW_STATUS.md#nachtrag-vom-31122026-speichern-ohne-antwort-codes-ohne-auth-geschlossene-registrierung)). CI [52989728531](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52989728531) bestand vollständig. Die Migration `20261231180000_running_rate_correction.sql` wurde nach dem grünen Lauf und vor dem Deployment unverändert über den Konnektor eingespielt; das Projekt hat jetzt 24 Migrationen. Nachgelesen: Der Text von `mutate_goal` stimmt per Prüfsumme mit dem Repository überein; Eigentümer und Rechte blieben gleich, und es gibt weiterhin nur eine Fassung der Funktion. Online geprüft mit fünf erfundenen Konten wie beim siebten Deployment; die Browser liefen diesmal vorsichtshalber nacheinander statt gleichzeitig (nach der Abweisung im nächsten Absatz; dass die gleichzeitigen Browser sie auslösten, ist nicht belegt). Dazu neu, in Pixel-Größe, in Firefox und in WebKit in iPhone-Größe: Eine Aufgabe, deren Antwort der Test verwirft, bleibt im Formular stehen, die Seite meldet „Das Speichern wurde nicht bestätigt“, und der zweite Versuch legt sie genau einmal an; die Rate des laufenden Monats nimmt einen anderen Betrag an; ein vergangener Monat wird mit „Bitte prüfe den Monat der Sparrate.“ abgelehnt und das Feld markiert. Prüfskript ohne `FEHLER`, keine Laufzeitfehler. Alle erfundenen Konten wurden über die App gelöscht. Nicht online geprüft: die Meldung bei geschlossener Registrierung (dort ist sie offen), die Meldungen der Codeseiten, wenn Auth nicht antwortet, der Link zurück zum Monat nach einem gescheiterten Löschen eines Eintrags in Money, die Meldung der beiden Formulare ohne Eingabefeld („Ich habe keine Fixkosten“ und der Wochenrückblick), wenn Auth gestört ist, und der Umbruch langer Namen; das belegen Unit- und Browsertests in CI.

**Anmeldung vorübergehend abgewiesen am 31.12.2026:** Um 15:41 Uhr UTC lief das Prüfskript gegen das elfte Deployment (es fragt App und Projekt ab und meldet niemanden an), um 15:42 Uhr UTC begann der Prüflauf mit vier Browsern gleichzeitig. Er scheiterte an der Anmeldung: Jeder Versuch zeigte „Das ist gerade nicht möglich. Bitte versuche es in ein paar Minuten erneut.“, auch mit falschem Passwort. Am neuen Stand der App lag es nicht: Nach dem Rückfall auf das zehnte Deployment gegen 15:45 Uhr UTC blieb es dabei. An Vercel allein lag es auch nicht: Derselbe Commit, um 15:49 Uhr UTC lokal gebaut und gegen dasselbe Projekt gestartet, zeigte dieselbe Meldung. Erst direkte Aufrufe vom Prüfrechner (dem Rechner, von dem aus die Prüfläufe starten), mit Node und derselben Bibliothek, die auch die App verwendet, zeigten die Antwort: Auf `POST /auth/v1/token` kam um 15:49, 15:50 und noch einmal um 15:56 Uhr UTC Status 429 mit einer HTML-Seite von Cloudflare („Error 1015“, „You are being rate limited“) statt der JSON-Antwort von Supabase Auth. Vom App-Server selbst war nur die Meldung der App zu sehen und dass im Zugriffsprotokoll des Projekts keine seiner Anmeldeanfragen ankam. Andere Pfade kamen bei Supabase Auth an: `/auth/v1/user` vom App-Server um 15:46 Uhr UTC, also während der Abweisung, und `/auth/v1/settings` vom Prüfrechner um 16:00 Uhr UTC, vier Minuten nach der letzten belegten Abweisung. Um 15:44 und 15:50 Uhr UTC gelangen außerdem Anmeldungen vom Prüfrechner mit einem anderen Programm; der Rechner hat kein IPv6, beide Programme nutzten also dieselbe Adresse. An der Adresse allein hing die Abweisung demnach nicht. Über die App und mit Node scheiterte die Anmeldung von 15:42 bis 15:56 Uhr UTC; nach 31 Minuten ohne Anmeldeversuch gelang sie um 16:27 Uhr UTC mit Node und um 16:28 Uhr UTC über die App wieder. Wann die Abweisung dazwischen endete und was sie auslöste, ist nicht geklärt: Die Anmeldungen davor stammen aus den Prüfläufen am frühen Morgen (75 Anfragen des App-Servers an `/auth/v1/token` zwischen 02:32 und 04:05 Uhr UTC); nach der Stunde ab 04:00 Uhr UTC steht bis 15:41 Uhr UTC keine Anfrage im Zugriffsprotokoll des Projekts. Die [dokumentierte Grenze](https://supabase.com/docs/guides/auth/rate-limits) von 150 Anmeldungen und Erneuerungen je Adresse in fünf Minuten (**[Anbieter]**, abgerufen am 31.12.2026) war nach diesem Protokoll nicht erreicht; Cloudflare oder „Error 1015“ nennt die Seite nicht. Gegen 15:58 Uhr UTC nannte die Statusseite von Vercel für den 30. und 31.12.2026 keine Störung; die von Supabase zeigte „We're fully operational“, ihre Störungsliste ließ sich nicht lesen. Die Anmeldung zeigte dabei die Meldung für eine Störung, nicht die für falsche Zugangsdaten. Nach dem Code löscht der Proxy bei einer solchen Antwort keine Sitzung (`src/proxy.ts:62`); online beobachtet wurde das nicht. Gut 40 Minuten lief dabei das zehnte Deployment mit der Datenbank auf dem Stand von 24 Migrationen; gesehen wurde darin nur, dass die Anmeldeseite lädt und die Anmeldung ebenso scheitert (15:45 bis 15:47 Uhr UTC); eine Rückfallprobe ist das nicht. Seit 16:28 Uhr UTC läuft wieder das elfte. Einordnung: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), B2; für den Störfall: [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#reihenfolge-im-störfall), Fall E.

**Konto des Eigentümers am 26.12.2026**, geprüft über Kontostatus und Auth-Protokoll, ohne Einsicht in Inhalte:

- Registrierung mit echter Mail: Die Mail kam an. Ihr Link bestätigte die Adresse gut vier Stunden später nicht mehr. Eine über die App neu angeforderte Mail kam sofort, und ihr Link bestätigte die Adresse.
- Die Anmeldung mit diesem Konto scheiterte an den Zugangsdaten (`invalid_credentials`). Ohne eigenen Mailversand gibt es dafür in der App keinen Ausweg; das leere Konto wurde mit Zustimmung gelöscht.
- Ein neues Konto hat der Eigentümer wegen des Mail-Limits im Supabase-Dashboard bereits bestätigt angelegt. Damit gelang die Anmeldung mit Passwort um 20:50 Uhr; Sitzung und Profil sind vorhanden, Vercel meldete keine Laufzeitfehler.
- Echtes Smartphone: Um 21:14 Uhr gelang dort die Anmeldung mit demselben Konto. Das Gerät nennt der Eigentümer, der Server zeigt eine zweite, getrennte Sitzung. Nach einem kurzen Blick meldet er keine Darstellungsfehler; das Gerätemodell ist nicht festgehalten. Bis 21:16 Uhr wurde dort nichts gespeichert, die Kernabläufe auf dem Gerät sind also nicht belegt.
- Nicht belegt: der durchgehende Ablauf aus Registrierung per Mail und anschließender Anmeldung mit demselben Konto, dazu alles mit Code.

**Falle mit dem eingebauten Mailversand:** Die Links aus Bestätigungs- und Wiederherstellungsmail führen auf die öffentliche Startseite. Sie meldet niemanden an, zeigt aber Beispieldaten und wird leicht für das eigene Konto gehalten. Erkennungszeichen ab dem dritten Deployment: oben „Vorschau“ und über den Beispieldaten „Das ist nicht dein Konto“; im zweiten (`8efb754`) steht oben „PREVIEW“. Mit den Vorlagen aus Schritt 5 entfällt der Link.

## Quellen

Abgerufen am 25.12.2026. Supabase: [Regionen](https://supabase.com/docs/guides/platform/regions), [Data API](https://supabase.com/docs/guides/api/securing-your-api), [API-Schlüssel](https://supabase.com/docs/guides/getting-started/api-keys), [Mailversand](https://supabase.com/docs/guides/auth/auth-smtp), [Mailvorlagen](https://supabase.com/docs/guides/auth/auth-email-templates), [Signierschlüssel](https://supabase.com/docs/guides/auth/signing-keys), [Sitzungen](https://supabase.com/docs/guides/auth/sessions), [Passwörter](https://supabase.com/docs/guides/auth/password-security), [Anfragegrenzen](https://supabase.com/docs/guides/auth/rate-limits), [Pausieren](https://supabase.com/docs/guides/platform/free-project-pausing), [Sicherungen](https://supabase.com/docs/guides/platform/backups), [Antwort von `/settings`](https://github.com/supabase/auth/blob/v2.196.0/internal/api/settings.go). Vercel: [Node.js-Versionen](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Paketmanager](https://vercel.com/docs/package-managers), [Regionen](https://vercel.com/docs/functions/configuring-functions/region), [Umgebungsvariablen](https://vercel.com/docs/environment-variables), [Ignored Build Step](https://vercel.com/docs/project-configuration/project-settings), [Deployment Protection](https://vercel.com/docs/deployment-protection), [HTTPS und HSTS](https://vercel.com/docs/cdn-security/encryption). Befehle: Hilfe der installierten Supabase CLI 2.117.0.
