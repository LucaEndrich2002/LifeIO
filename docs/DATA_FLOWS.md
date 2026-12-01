# LifeOS – Datenflüsse und Datenschutz

Stand: 28.11.2026. Beschreibung der personenbezogenen und finanziellen Datenflüsse, ausschließlich aus Code und Repository-Dokumenten abgeleitet (Branch `claude/v1-restarbeiten-20261128`, Commit `efe66bb`; der Branch liegt seit dem 28.11.2026 auf GitHub). Keine Datenschutzerklärung, keine rechtliche Bewertung, keine Beta-Freigabe. Es gibt weder ein Supabase-Cloud-Projekt noch ein Deployment; Aussagen zum Betrieb betreffen die lokale Umgebung. Was von einer offenen Entscheidung abhängt, ist mit **Offen** markiert.

## Überblick

```text
Browser ──► Next.js-Server (Proxy, Server Components, Server Actions)
                ├──► Supabase Auth ──► E-Mail-Zustellung ──► Postfach
                ├──► Supabase Data API ──► PostgreSQL (RLS)
                └──► OpenAI Responses API (optional, nur nach Freigabe je Anfrage)
```

- Der Browser spricht nur mit dem eigenen Origin. Die CSP setzt `connect-src 'self'` und `font-src 'self'` (`src/server/content-security-policy.ts:18-19`). Supabase und OpenAI werden ausschließlich serverseitig aufgerufen.
- Alle Supabase-Zugriffe der App verwenden den Publishable Key und die Sitzung des Nutzers (`src/server/supabase.ts:9-32`, `src/proxy.ts:25`). RLS beschränkt jede Anwendungstabelle auf den Eigentümer ([DATABASE_SECURITY_STATUS.md](DATABASE_SECURITY_STATUS.md)). Privilegierte Schlüssel verwenden nur Testwerkzeuge (`tests/supabase/fixtures.ts`).
- Keine Analytics-, Tracking- oder Monitoring-Bibliothek in `package.json` oder `src` (Suche am 28.11.2026). [PRD.md](product/PRD.md):271 veranlasst ausdrücklich keine Analytics-Integration.

## Speicherort

| Umgebung       | Stand                                                                                                                                                                                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lokal          | Supabase CLI in Docker nach `supabase/config.toml`: PostgreSQL 17, Auth, Data API (nur Schema `public`, `auto_expose_new_tables = false`), Studio und ein lokaler Mail-Eingang ohne externen Versand (`[local_smtp]`, Zeile 31–34). Realtime, Storage, Edge Functions und Supabase-Analytics sind deaktiviert (Zeile 68–81). Seed-Daten sind aus. |
| Supabase Cloud | **Offen.** Kein Projekt, keine Region (O07, [PRD.md](product/PRD.md):283; [V1_STATUS.md](product/V1_STATUS.md):68, 70). `supabase/config.toml` gilt laut Zeile 1 nur lokal; Auth- und API-Einstellungen müssen im Cloud-Projekt separat gesetzt und geprüft werden.                                                                               |
| App-Hosting    | **Offen.** Geplant ist Vercel ([SYSTEM.md](architecture/SYSTEM.md):121). Kein Konto, keine Region, kein Deployment.                                                                                                                                                                                                                               |

## Gespeicherte Daten

### Supabase Auth (Schema `auth`)

- Die Registrierung nimmt nur E-Mail-Adresse und Passwort an (`src/domain/auth.ts:13-16`). An `signUp` gehen keine weiteren Metadaten (`src/server/auth-actions.ts:35`).
- Supabase Auth hält Konto (E-Mail, Passwort als Hash, Bestätigungs- und Anmeldezeitpunkte), Sitzungen, Refresh-Tokens und einmalige Codes in eigenen Tabellen. Die App liest diese Tabellen nicht direkt. Einziger direkter Schreibzugriff ist `delete_own_account()`: Die Funktion löscht den eigenen Eintrag in `auth.users` (`supabase/migrations/20261128090000_account_deletion.sql:18`, siehe Kontolöschung).
- Bestätigungs- und Wiederherstellungscodes: sechs Stellen, 3600 Sekunden gültig (lokal, `supabase/config.toml:53-54`).
- Welche technischen Metadaten Supabase zusätzlich ablegt (etwa IP-Adresse, User-Agent, Audit-Einträge), wurde nicht an einer laufenden Instanz geprüft. Alle Auth-Aufrufe gehen vom Next.js-Server aus und geben keine Client-IP weiter (`src/server/supabase.ts:13`, `src/proxy.ts:25`). Supabase sieht daher voraussichtlich die Adresse des Servers, nicht die des Nutzers.

### Anwendungstabellen (Schema `public`)

15 Tabellen aus 18 Migrationen in `supabase/migrations`, alle mit RLS und Eigentümerspalte `user_id`. Beträge sind ganze Cent in EUR (Spalten `*_minor`, Obergrenze 99.999.999.999).

| Tabelle              | Inhalt (Kategorien)                                                                                                 | Migration(en)                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `profiles`           | Anzeigename (1–80 Zeichen), Profilzeitzone, Währung EUR, Zeitstempel                                                | `20260920160000_profiles.sql`                                                                        |
| `onboarding`         | Status der Einstiegsschritte, Startmonat, Abschlusszeitpunkt                                                        | `20260921090000_financial_onboarding.sql`, `20261011090000_onboarding_tasks.sql`                     |
| `incomes`            | Bezeichnung, Betrag, Monat                                                                                          | `20260921090000_financial_onboarding.sql`, `20260921120000_money_transactions.sql`                   |
| `expenses`           | Bezeichnung, Betrag; einmalige Ausgaben mit Datum und Kategorie; Fixkosten mit Start-/Endmonat und Nachfolgefassung | `…financial_onboarding.sql`, `…money_transactions.sql`, `20260921150000_fixed_costs_and_budgets.sql` |
| `budgets`            | Bezeichnung, Monatslimit, Monat                                                                                     | `20260921150000_fixed_costs_and_budgets.sql`                                                         |
| `goals`              | Name, Art (Spar- oder persönliches Ziel), Zielbetrag, Startguthaben, Monatsrate, Zieldatum                          | `…financial_onboarding.sql`, `20260926160000_savings_goals.sql`, `20260927120000_personal_goals.sql` |
| `goal_rates`         | geplante Monatsraten je Ziel ab Monat                                                                               | `20260926160000_savings_goals.sql`, `20260926161000_goal_currency.sql`                               |
| `goal_contributions` | Einzahlung: Betrag, Datum, Notiz (bis 80 Zeichen), Stornozeitpunkt                                                  | `20260926160000_savings_goals.sql`, `20260926161000_goal_currency.sql`                               |
| `goal_milestones`    | Titel, Abschluss- und Entfernzeitpunkt                                                                              | `20260927090000_goal_milestones.sql`                                                                 |
| `tasks`              | Titel, Priorität, Fälligkeit, Abschluss- und Entfernzeitpunkt                                                       | `20260928120000_tasks.sql`, `20261011090000_onboarding_tasks.sql`                                    |
| `calendar_events`    | Titel, Beginn, Ende, Zeitzone, Entfernzeitpunkt                                                                     | `20260929090000_calendar_events.sql`                                                                 |
| `entity_links`       | Verknüpfung Ziel ↔ Budget, Aufgabe oder Termin, Entfernzeitpunkt                                                    | `20260928090000_goal_budget_links.sql`, `20260930190000_goal_plan_links.sql`                         |
| `weekly_reviews`     | gespeicherter Wochenrückblick als JSON-Snapshot                                                                     | `20261011130000_weekly_reviews.sql`                                                                  |
| `notifications`      | Hinweisart, Quellverweis, Kontext als JSON, Lesestatus                                                              | `20261012090000_notifications.sql`                                                                   |
| `ai_request_limits`  | KI-Anfragezähler: UTC-Tag, Anzahl Versuche, letzter Zeitpunkt. Keine Fragen, Antworten oder Finanzinhalte           | `20261001190000_ai_request_limits.sql`                                                               |

Freitext entsteht im Anzeigenamen sowie in Bezeichnungen, Namen, Titeln und Notizen. Die App prüft Länge und Form, nicht den Inhalt; Nutzer können dort auch sensible Angaben eintragen.

### Kopien in abgeleiteten Daten

- `weekly_reviews.snapshot` enthält Wochensummen, je Monat Budgetname und -limit, die Zielübersicht mit bis zu sechs Zielnamen sowie bis zu je drei Aufgaben-, Termin- und Zieltitel (`20261011130000_weekly_reviews.sql:63-115`, `20261001090000_home_goals.sql:22-34`, `20260927120000_personal_goals.sql:186`). Der Snapshot ändert sich nicht automatisch, wenn die Quelle geändert oder entfernt wird. Erst „Rückblick aktualisieren“ ersetzt ihn durch den aktuellen Stand (`20261011130000_weekly_reviews.sql:133`).
- `notifications.context` kopiert Titel bzw. Name und Fälligkeit der Quelle, bei Budgethinweisen auch Limit und Ausgaben (`20261012090000_notifications.sql:80-97`).

## Empfänger

| Empfänger                             | Daten                                                                                                                                                                                                                                                                                                                                    | Auslöser                                           | Stand                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase (Auth, Data API, PostgreSQL) | alle oben genannten Daten; E-Mail und Passwort bei Registrierung, Anmeldung, E-Mail-Bestätigung (seit `9fbecb7` mit Passwort, `src/server/auth-actions.ts:84`), Wiederherstellung (seit 01.12.2026 mit neuem Passwort, `:137`), Passwortänderung und Kontolöschung; E-Mail und sechsstelliger Code bei Bestätigung und Wiederherstellung | jede private Seite und Aktion                      | Lokal in Docker. Cloud-Projekt, Region und Vertrag **offen** (O07).                                                                                                                                                                                                                                                                                                                                       |
| E-Mail-Zustellung                     | E-Mail-Adresse, Betreff, sechsstelliger Code. Die Vorlagen enthalten als Variable nur `{{ .Token }}` (`supabase/templates/confirmation.html`, `recovery.html`)                                                                                                                                                                           | Registrierung, erneutes Senden, Passwort vergessen | Lokal nur Test-Eingang, kein externer Versand. SMTP-Anbieter, Absenderdomain und Versandlimits **offen** ([V1_STATUS.md](product/V1_STATUS.md):70).                                                                                                                                                                                                                                                       |
| App-Hosting (geplant Vercel)          | alle HTTP-Anfragen einschließlich Formularinhalten (Passwörter, Finanzangaben), Cookies und IP-Adresse; von dort gehen die Aufrufe an Supabase und OpenAI aus                                                                                                                                                                            | jede Anfrage                                       | **Offen**: Konto, Region, Protokolle und deren Aufbewahrung. Nichts eingerichtet.                                                                                                                                                                                                                                                                                                                         |
| OpenAI (optional)                     | Frage und angezeigte Fakten der jeweiligen Ansicht, siehe unten                                                                                                                                                                                                                                                                          | nur nach ausdrücklicher Freigabe je Anfrage        | Aktiv nur, wenn `OPENAI_API_KEY` und `OPENAI_MODEL` gesetzt sind (`src/server/ai/provider.ts:16-22`). In Tests leer. Lokal ist seit dem 07.10.2026 eine Providerkonfiguration hinterlegt; der einzige Verbindungstest scheiterte an fehlendem API-Guthaben ([AI_MONTH_STATUS.md](AI_MONTH_STATUS.md):5). Weitere Live-Tests sind auf Nutzerwunsch ausgesetzt. Vertrag, Region und Aufbewahrung **offen**. |
| GitHub Actions (CI)                   | keine Nutzerdaten; nur fiktive Testkonten. Browserberichte und Screenshots sieben Tage (`.github/workflows/ci.yml:88-110`)                                                                                                                                                                                                               | Push, Pull Request                                 | eingerichtet                                                                                                                                                                                                                                                                                                                                                                                              |
| Google Fonts                          | keine Nutzerdaten. `next/font/google` lädt die Schriften beim Build; ausgeliefert werden sie vom eigenen Origin (`src/app/layout.tsx:2`)                                                                                                                                                                                                 | Build                                              | eingerichtet                                                                                                                                                                                                                                                                                                                                                                                              |
| Analytics, Monitoring                 | keine                                                                                                                                                                                                                                                                                                                                    | –                                                  | Beta-Messplan (O08) und Fehlererkennung **offen**. Ein Werkzeug wäre ein weiterer Empfänger.                                                                                                                                                                                                                                                                                                              |

### OpenAI im Detail

Eine Anfrage verlässt den Server nur, wenn alle Bedingungen in dieser Reihenfolge erfüllt sind (`src/server/ai/answer.ts:15-71`):

1. Das Formular enthält die Freigabe `consent: "yes"` (`src/domain/ai-month.ts:42`, `ai-goal.ts:54`, `ai-plan.ts:75`, `ai-goals.ts:103`). Die Checkbox „Ich möchte die angezeigten Daten und meine Frage zur Erklärung an OpenAI senden.“ wird bei jeder Änderung der Frage zurückgesetzt (`src/features/ai/explanation-form.tsx:139-158`).
2. Die Sitzung ist gültig.
3. Der Fingerabdruck der angezeigten Fakten stimmt mit dem aktuellen Datenstand überein. Sonst wird nichts gesendet.
4. Der Provider ist konfiguriert. Sonst meldet die App, dass nichts an OpenAI gesendet wurde.
5. Das Kontingent ist frei: 30 Sekunden Abstand, höchstens 20 Versuche je Konto und UTC-Tag (`claim_ai_request`).

| Ansicht                     | Gesendete Fakten                                                                                                                                                    | Nicht enthalten                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Monat (`/account/ai`, Home) | Monat, Zeitzone, Summen für Einnahmen, Fixkosten, variable Ausgaben, Sparen und Verfügbares, Anzahl Einträge, Budgetstatus (`src/domain/ai-month.ts:12-36`)         | Bezeichnungen einzelner Einträge |
| Sparziel                    | Stichtag, Zeitzone, Ziel-, Ist- und Restbetrag, Zieldatum, Prognosestatus und -daten (`src/domain/ai-goal.ts:13-48`)                                                | Zielname                         |
| Ziele (Übersicht, Home)     | bis zu sechs Ziele als „Ziel A“ bis „Ziel F“ mit Beträgen, Zieldatum, Prognose bzw. Meilensteinzahlen (`src/domain/ai-goals.ts:19-77`)                              | Zielnamen                        |
| Plan (Woche, Home)          | Titel, Priorität und Fälligkeit offener Aufgaben dieser Woche; Titel, Beginn und Ende laufender und kommender Termine; je bis zu 25 (`src/domain/ai-plan.ts:23-55`) | – (Titel sind Freitext)          |

- Jede Anfrage enthält zusätzlich die Frage mit bis zu 600 Zeichen. Das Formular weist darauf hin, keine Zugangsdaten einzugeben.
- E-Mail-Adresse, Anzeigename und Nutzer-ID werden nicht mitgeschickt. Die Anfrage authentifiziert sich mit dem Schlüssel der App (`src/server/ai/provider.ts:152-195`).
- Feste Zieladresse `https://api.openai.com/v1/responses`, `store: false`, 20 Sekunden Abbruchfrist, höchstens 1200 Ausgabetokens, keine Wiederholung, Antwort höchstens 64 KiB (`provider.ts:152-164`; Antwortgrenze 65536 Bytes in `provider.ts:55-65`).
- Die Antwort geht nur an den Browser zurück und wird nicht gespeichert. Der Hinweis unter der Checkbox nennt, dass OpenAI Inhalte zum Missbrauchsschutz verarbeiten und aufbewahren kann (`explanation-form.tsx:159-170`).
- Home lädt ohne ausdrückliche Auswahl weder eine KI-Vorschau noch den Provider (`src/server/ai/home-data.ts:15-16`).

## Cookies und Browser-Speicher

| Name                                                              | Zweck                    | Inhalt                                                                                                                                                                                                                                                                                                                                                     | Eigenschaften                                                                                                                                                                              |
| ----------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sb-<projekt>-auth-token` (bei Überlänge geteilt in `.0`, `.1` …) | Anmeldung                | Supabase-Sitzung mit Zugriffstoken (JWT, 3600 Sekunden, `supabase/config.toml:40`) und Refresh-Token; Base64URL-kodiert, nicht verschlüsselt. Mit dem Standard-Encoding enthält das Cookie auch das Nutzerobjekt (u. a. Nutzer-ID und E-Mail-Adresse); `cookies.encode: "tokens-only"` ist nicht gesetzt (`src/server/supabase.ts:13`, `src/proxy.ts:25`). | Standard von `@supabase/ssr` 0.12.7: `path=/`, `SameSite=Lax`, `httpOnly: false`, 400 Tage. Gesetzt über den Proxy auf `/auth` und `/account` (`src/proxy.ts:8`) und durch Server Actions. |
| `sb-<projekt>-auth-token-…-code-verifier`                         | PKCE-Ablauf von Supabase | zufälliger Prüfwert                                                                                                                                                                                                                                                                                                                                        | bei Registrierung, erneutem Senden und Passwort vergessen. Aus dem Bibliothekscode abgeleitet (`@supabase/auth-js` 2.116.0), nicht im Browser nachgemessen.                                |
| `localStorage`-Eintrag `theme`                                    | Farbschema               | `light` oder `dark` (der Umschalter setzt nur diese Werte, `src/components/theme-toggle.tsx:17`); ohne Eintrag gilt `system`                                                                                                                                                                                                                               | `next-themes` 0.4.6 mit Standardschlüssel (`src/components/theme-provider.tsx`); geschrieben erst beim Umschalten.                                                                         |

- Weitere Cookies, `sessionStorage` oder IndexedDB verwendet der Anwendungscode nicht (Suche in `src` am 28.11.2026).
- `httpOnly: false` und die Laufzeit von 400 Tagen sind Bibliotheksstandard. Die statische Sicherheitsprüfung führt das als Befund B3 (niedrig, offen) und empfiehlt `httpOnly: true` sowie in Produktion `secure: true` ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md):163-179). Die Cookie-Attribute in der Zielumgebung sind **offen** (ebd.:177; [RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md):20).
- Ob mit diesen Einträgen ein Einwilligungsbanner nötig ist, ist rechtlich nicht geprüft. Ein späteres Analytics-Werkzeug würde die Lage ändern.

## Protokolle

- Anwendung: keine `console`-Aufrufe in `src` außerhalb von Tests (Suche am 28.11.2026). Fehleransichten zeigen feste Texte. KI-Fehler werden in feste Meldungen umgewandelt; Fragen und Antworten werden nicht protokolliert (`src/server/ai/answer.ts:82-88`, [LOGS_SECRETS_LIMITS_STATUS.md](LOGS_SECRETS_LIMITS_STATUS.md)).
- Framework, Supabase und Hosting: eigene Protokolle nicht untersucht. Supabase-Analytics ist lokal aus. Ausgabe und Aufbewahrung in der Zielumgebung sind **offen** (LOGS_SECRETS_LIMITS_STATUS.md, Abschnitt „Vor dem Onlinebetrieb offen“).
- CI: Berichte und Screenshots mit fiktiven Daten, sieben Tage; Auth-Traces deaktiviert.

## Löschung und Aufbewahrung

### Kontolöschung

Seit Commit `c1196b4` vom 28.11.2026:

- Ablauf: Karte „Konto löschen“ auf `/account`, Server Action `deleteAccount` (`src/server/auth-actions.ts:169-201`). Das aktuelle Passwort wird über eine erneute Anmeldung geprüft. Danach ruft die Action `delete_own_account()` auf (`supabase/migrations/20261128090000_account_deletion.sql`): `security definer`, ohne Argumente, löscht nur den eigenen Eintrag in `auth.users`. `profiles` und `ai_request_limits` verweisen mit `on delete cascade` auf `auth.users`; alle übrigen Tabellen hängen per Kaskade an `profiles` oder an Zielen, Aufgaben, Terminen, Budgets und Rückblicken des Kontos. Abschließend lokale Abmeldung und Hinweis auf der Anmeldeseite.
- Nachweis: `tests/integration/account-deletion.test.ts` prüft, dass für das Konto alle 15 Tabellen leer sind, der Auth-Nutzer fehlt und ein zweites Konto unverändert bleibt. Vor der Löschung hat das Testkonto nur Zeilen in `profiles`, `onboarding`, `incomes`, `expenses`, `goals`, `goal_rates` und `tasks`. Die Kaskade über `budgets`, `calendar_events`, `entity_links`, `goal_contributions`, `goal_milestones`, `notifications`, `weekly_reviews` und `ai_request_limits` ist nur aus dem Schema abgeleitet. `tests/auth-e2e/account.spec.ts` deckt die Oberfläche ab. Beide Tests brauchen Docker. Lokal ist Docker nicht verfügbar; die Tests laufen erst in CI nach einem Push, den der Nutzer noch nicht freigegeben hat. Die Löschung ist am 28.11.2026 also nicht ausgeführt nachgewiesen.
- Nicht abgedeckt: Supabase-interne Auth-Tabellen (Sitzungen, Tokens, Protokolle) prüft der Test nicht. Sicherungen, Hosting- und Provider-Protokolle, bei OpenAI aufbewahrte Inhalte und bereits zugestellte E-Mails bleiben unberührt. Die Regel für Daten in Sicherungen ist **offen** ([BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):52).

### Einzelne Einträge

| Bereich                                        | Aktion in der App                     | Wirkung in der Datenbank                                                                                                                                                                                                        |
| ---------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Einnahmen, einmalige Ausgaben                  | Löschen                               | physisch gelöscht (`20260921120000_money_transactions.sql:64, 80`)                                                                                                                                                              |
| Budgets                                        | Löschen                               | physisch gelöscht, abhängige Hinweise und Verknüpfungen per Fremdschlüssel (`20260921150000_fixed_costs_and_budgets.sql:133`, `20261012090000_notifications.sql:20`, `20260928090000_goal_budget_links.sql:13`)                 |
| Fixkosten                                      | Beenden oder ab einem Monat ändern    | keine Löschung; frühere Fassungen bleiben (`20260921150000_fixed_costs_and_budgets.sql:43`, Arbeitsannahme O02)                                                                                                                 |
| Onboarding-Entwurf                             | Schritt überspringen, Einträge kürzen | betroffene Startwerte vor Abschluss physisch gelöscht (`20261011090000_onboarding_tasks.sql:66-136`)                                                                                                                            |
| Ziele                                          | –                                     | weder Löschen noch Archivieren; `mutate_goal` kennt nur Anlegen, Ändern, Einzahlen, Stornieren (`20260927120000_personal_goals.sql:73`, [PERSONAL_GOALS_STATUS.md](PERSONAL_GOALS_STATUS.md):14)                                |
| Einzahlungen                                   | Stornieren                            | Zeile bleibt mit `cancelled_at` (`20260926160000_savings_goals.sql:111`)                                                                                                                                                        |
| Aufgaben, Termine, Meilensteine, Verknüpfungen | Entfernen                             | Zeile bleibt mit `removed_at` samt Titel; RLS blendet sie aus. Entfernte Aufgaben löschen ihre Hinweise und markieren ihre Verknüpfungen (`20261012090000_notifications.sql:42-51`, `20260930190000_goal_plan_links.sql:22-39`) |
| Wochenrückblicke                               | Aktualisieren                         | kein Einzellöschen; Aktualisieren überschreibt den Snapshot (`20261011130000_weekly_reviews.sql:133`, [NOTIFICATIONS_STATUS.md](NOTIFICATIONS_STATUS.md):32)                                                                    |
| Hinweise                                       | gelesen/ungelesen                     | kein Einzellöschen; verschwinden mit ihrer Quelle                                                                                                                                                                               |
| Profil                                         | Anzeigename und Zeitzone ändern       | kein Löschen außer über das Konto                                                                                                                                                                                               |
| E-Mail-Adresse                                 | –                                     | nicht änderbar; `updateUser` wird nur mit Passwort aufgerufen (`src/server/auth-actions.ts:84, 146`)                                                                                                                            |

### Aufbewahrung

Es gibt keine automatischen Fristen und keine Bereinigungsjobs. Zeilen mit `removed_at` oder `cancelled_at`, frühere Fixkosten-Fassungen, Rückblicke mit ihren Kopien sowie Hinweise zu Zielen und Rückblicken bleiben bis zur Kontolöschung. Hinweise zu Aufgaben und Budgets verschwinden beim Entfernen bzw. Löschen der Quelle. Das Aufbewahrungs- und Löschkonzept ist **offen** ([V1_STATUS.md](product/V1_STATUS.md):68); ein [Entwurf zu Aufbewahrung und Löschung](RETENTION_DELETION_DRAFT.md) wartet auf Entscheidung.

## Was die App Nutzern heute technisch bietet

- Löschung des Kontos mit allen Anwendungsdaten (umgesetzt; Datenbank- und Browsertest am 28.11.2026 in CI bestanden).
- Änderung von Profil und den meisten Einträgen; die E-Mail-Adresse ist nicht änderbar.
- Keine Funktion für Auskunft oder Datenexport.
- KI-Freigabe nur je Anfrage; keine dauerhafte Einwilligung gespeichert.
- Keine Datenschutzhinweise und kein Impressum in der App. Vorhanden ist nur der Link zur OpenAI-Datennutzung vor dem Senden einer KI-Frage.

## Offen vor dem Onlinebetrieb

1. Cloud-Region und Supabase-Projekt (O07).
2. App-Hosting (geplant Vercel): Konto, Region, Protokolle.
3. E-Mail-Zustellung: Anbieter, Absenderdomain, Limits.
4. OpenAI: ob die KI in der Beta aktiv ist, Vertrag, Region und Aufbewahrung beim Provider.
5. Aufbewahrungs- und Löschkonzept einschließlich `removed_at`-Zeilen, Snapshot-Kopien, Sicherungen und Protokollen.
6. Monitoring und Beta-Messung (O08), jeweils als möglicher weiterer Empfänger.
7. Auskunft, Datenexport und Änderung der E-Mail-Adresse.
8. Datenschutzhinweise für die App aus den Punkten 1–7 ableiten.
9. Cookie-Attribute in der Zielumgebung prüfen.

## Prüfstand

Code- und Dokumentenlesung am 28.11.2026 auf Commit `efe66bb`. Keine laufende Datenbank, kein Docker, keine Netzwerkaufrufe, keine echten Provider. Aussagen zu Bibliotheksstandards stammen aus `@supabase/ssr` 0.12.7, `@supabase/auth-js` 2.116.0 und `next-themes` 0.4.6 in `node_modules`. Die Angaben zu Supabase-internen Auth-Tabellen sind außer `auth.sessions` ([RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md):12) nicht aus dem Repository belegt. Nichts davon ist gemessen. Datenbankabhängige Tests (Integration, Auth-E2E, Restore-Proben) laufen nur in CI; für diesen Branch bestanden sie am 28.11.2026 auf `df5eb83` ([46178051296](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46178051296)).
