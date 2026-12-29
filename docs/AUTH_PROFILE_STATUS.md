# Kontozugang und Profil – erstes Inkrement von Phase 3

Stand: 20.09.2026. Arbeitsbranch: `codex/auth-and-profile`, aufgebaut auf dem Dashboard-Branch. Der ursprüngliche Dashboard-Pull-Request bleibt davon getrennt.

## Verfügbar

Über „Mein Konto“ in der Dashboard-Vorschau gelangt man zum geschützten Profil oder zur Anmeldung. Unterstützt werden Registrierung mit E-Mail und Passwort, Bestätigung per sechsstelligen E-Mail-Code, erneuter Codeversand, Anmeldung, Abmeldung der aktuellen Sitzung sowie Passwortwiederherstellung per einmaligem Code. Passwörter haben 12–72 Zeichen (bis 27.12.2026 versprach das Formular 128; Supabase Auth nimmt höchstens 72 Bytes an, Umlaute zählen doppelt); E-Mail-Codes gelten gemäß lokaler Auth-Konfiguration eine Stunde.

Das Profil speichert Anzeigename, explizite IANA-Zeitzone und EUR. Erlaubt sind die Zonen der festen Liste `src/domain/time-zones.ts`; App und Datenbank prüfen seit 01.12.2026 dieselbe Liste. Deutsch, Montag als Wochenbeginn und Europe/Berlin als änderbare Voreinstellung sind die im Task vorgeschlagenen Arbeitsannahmen. Es wurde keine abweichende Nutzervorgabe übermittelt. Ein erneutes Speichern aktualisiert denselben Datensatz. Der Kontobereich verwendet eigene Lade-/Fehlerzustände und erklärt die tatsächliche Speicherung; die öffentliche Dashboard-Vorschau bleibt klar als fiktiv gekennzeichnet.

Dieser Bericht beschreibt den ersten Auth-/Profil-Stand. Das Folgeinkrement ergänzt inzwischen Einkommen, Fixkosten, Sparziel und den finanziellen Abschlussstatus: [FINANCIAL_ONBOARDING_STATUS.md](FINANCIAL_ONBOARDING_STATUS.md). Optionale Aufgaben bleiben offen; Phase 3 ist nicht insgesamt abgeschlossen. Es werden keine fiktiven Finanzwerte in ein neues Konto übernommen.

## Lokal ausprobieren

1. Supabase starten: `pnpm db:start`.
2. Anwendung starten: `pnpm dev`, dann `http://127.0.0.1:3000/auth/signup` öffnen.
3. Mit einer eigenen Entwicklungsadresse registrieren. Das lokale [Testpostfach](http://127.0.0.1:54324) fängt alle Mails ab; es erfolgt kein externer E-Mail-Versand.
4. Den Code aus dem Testpostfach unter „E-Mail bestätigen“ eingeben und das Profil speichern.
5. Abmelden, erneut anmelden und unter `/account` den erhaltenen Profilstand prüfen. „Passwort vergessen?“ verwendet ebenfalls das lokale Testpostfach.

Die Templates in `supabase/templates` enthalten bewusst Codes statt Links mit Sitzungstokens. Codes und Passwörter gehen im POST-Body an Server Actions, nicht in Query-Parameter. Ein separates Cloud-Projekt benötigt die entsprechenden Mailtemplates, produktiven Versand, Datenschutzregion und Schutzmaßnahmen vor öffentlichem Betrieb.

Nach einem Checkout zuerst `pnpm exec supabase migration up --local` ausführen. Änderungen an Auth-Konfiguration oder Mailtemplates benötigen einen Supabase-Stop/Start mit erhaltenen Volumes. Die Windows-Netzwerkregeln und der bekannte Docker-Desktop-Startfehler stehen in [LOCAL_SUPABASE.md](LOCAL_SUPABASE.md).

## Zugriffsschutz und Schema

- `src/proxy.ts` erneuert Sitzungen vor dem Rendern und übernimmt Auth-Cookies sowie Cache-Header in die Antwort. Konto- und Auth-Routen sind `private, no-store`; persönliche Inhalte landen nicht in statischen Seiten.
- Geschützte Seiten und jede Profilmutation verifizieren die Identität serverseitig über `getUser()`. Vom Browser übermittelte Eigentümer-IDs werden nicht übernommen. Server Actions verwenden zusätzlich den Origin-/Host-Abgleich von Next.js.
- Die erste Migration erzeugt `public.profiles` mit Primärschlüssel/Fremdschlüssel zu `auth.users`, Constraints, expliziten Grants und RLS. SELECT, INSERT und UPDATE sind auf den Eigentümer beschränkt; normale Nutzer erhalten kein DELETE und keine Schreibrechte auf Zeitstempel.
- Seit dem 25.12.2026 steht unter `/account` neben „Abmelden“ (nur diese Sitzung) der Knopf „Auf allen Geräten abmelden“ (`signOutAllDevices`, `scope: "global"`). Er beendet alle Sitzungen des Kontos, auch solche mit kopiertem Refresh-Token. Bei einer Störung (etwa 429, 5xx oder Netzwerkfehler) bleibt die eigene Sitzung bestehen und die Seite meldet den Fehler. Ist die eigene Sitzung bereits beendet oder lässt sie sich nicht mehr erneuern, kann die App nichts beenden: Der Knopf führt dann zur Anmeldung mit dem Hinweis, dass andere Geräte nicht abgemeldet wurden (`?notice=devices-not-signed-out`). Bereits ausgestellte Zugriffstokens lehnt die App ab; an der Data API gelten sie bis zu ihrem Ablauf, höchstens eine Stunde ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md)). Der Auth-E2E-Fall in `tests/auth-e2e/session-boundaries.spec.ts` läuft in CI.
- Das Löschen eines Auth-Kontos entfernt dessen Profil per ausdrücklich definierter Kaskade. Eine Konto-Löschfunktion war nicht Teil dieses Inkrements. Seit dem 28.11.2026 gibt es sie auf dem Branch `claude/v1-restarbeiten-20261128` (`c1196b4`): Karte „Konto löschen“ unter `/account`, Server Action `deleteAccount` mit erneuter Passwortprüfung und die Funktion `delete_own_account()` (`supabase/migrations/20261128090000_account_deletion.sql`, ergänzt in `db0838f`), die nur das eigene Auth-Konto löscht und dafür eine Passwortanmeldung der letzten fünf Minuten verlangt. Integrations- und Browsertests (`tests/integration/account-deletion.test.ts`, `tests/auth-e2e/account.spec.ts`) brauchen Docker; sie bestanden am 28.11.2026 in CI ([46178051296](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46178051296)).
- Datenbanktypen in `src/types/database.ts` wurden aus dem lokalen Schema generiert. Das Windows-Kommando benötigt beim vorhandenen Netzwerk `--network-id lifeos-local`.
- Der normale Anwendungscode verwendet ausschließlich den Publishable Key und die Sitzung des Nutzers. Privilegierte Schlüssel werden nur im lokalen Testprozess für Fixture-Erzeugung und gezielte Bereinigung verwendet; sämtliche Rechteprüfungen laufen mit Nutzer- bzw. anonymem Client.

## Validierung

| Prüfung                              | Ergebnis                                                          |
| ------------------------------------ | ----------------------------------------------------------------- |
| Lint, Typecheck und Produktionsbuild | Erfolgreich                                                       |
| `pnpm test`                          | 37 Unit-/Komponententests erfolgreich                             |
| `pnpm test:integration`              | 6 echte Datenbanktests erfolgreich                                |
| `pnpm test:auth`                     | 8 Browsertests erfolgreich, Desktop und 375-px-Mobilgerät         |
| `pnpm test:e2e --workers=1`          | 12 bestehende Vorschau-/Navigationstests erfolgreich              |
| Visuelle Prüfung                     | Desktop-Profil und mobile Anmeldung im dunklen Farbschema geprüft |

Die Integrationstests decken eigene und fremde Daten, direkte ID-Manipulation, Upsert, Eigentümerwechsel, anonyme Zugriffe, unzulässige Währung/Zeitzone/Namen, unveränderbare Zeitstempel und Zugriff nach Abmeldung ab. Die Auth-Browsertests prüfen Registrierung mit echtem lokalen Mailversand, Speicherung nach Neuladen, erneute Anmeldung, abgelehnte falsche Codes und alte Passwörter, gefälschte Sitzungscookies sowie tatsächliche Cookie-Erneuerung bei einer abgelaufenen Sitzung. Fixtures werden anschließend gezielt entfernt.

Die Tests benötigen eine laufende lokale Supabase-Instanz. `scripts/test-supabase.mjs` liest die CLI-Konfiguration nur im Speicher, weist entfernte Endpunkte ab und startet die jeweilige Testsuite. Der private Fixture-Schlüssel wird nicht an den App-Testserver weitergegeben. Auth-Traces bleiben ausgeschaltet, damit Passwörter, Codes und Cookies nicht in CI-Artefakten landen.

GitHub Actions startet Supabase mit demselben Schema, führt sowohl RLS- als auch Auth-Browsertests aus und stoppt die Testdatenbank abschließend. Die tatsächlichen Ergebnisse stehen bei den [Actions-Läufen](https://github.com/LucaEndrich2002/LifeIO/actions) und im Pull Request. Ohne erfolgreichen Lauf für dessen aktuellen Commit gilt die externe Prüfung nicht als abgeschlossen.

## Nächster begrenzter Schritt

Der hier ursprünglich vorgesehene finanzielle Einstieg ist im [Folgeinkrement](FINANCIAL_ONBOARDING_STATUS.md) umgesetzt. Vollständige Money-/Goals-Verwaltung, optionale Aufgaben, Cloud-Betrieb und Deployment bleiben eigene Aufgaben.
