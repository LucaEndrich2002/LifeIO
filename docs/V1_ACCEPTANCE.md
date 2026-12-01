# LifeOS – Funktionale V1-Abnahme: Anforderungen und Tests

Stand: 28.11.2026. Codestand: Branch `claude/v1-restarbeiten-20261128`, Testcode wie in Commit `9fbecb7`; spätere Commits bis `df5eb83` ergänzen den Fall zur Wiederherstellungs-Session, ändern Testhelfer und die Funktionszahl der Restore-Probe. Der Branch liegt seit dem 28.11.2026 auf GitHub. Der spätere Commit `c1fbdd8` ergänzt nur einen Audit-Schritt in `.github/workflows/ci.yml`. Der Branch liegt auf `claude/security-deps-20261127` (`fb35c8c`). Dieser enthält `codex/claude-handoff-20261127` und den Redesign-Stand bis `ce28cd9`. Der Redesign-Tip `97fb8b7` ist eine parallele Fassung von `baefa8d` mit älteren Abhängigkeiten.

Dieses Dokument ordnet die Anforderungen R01–R14, die Journeys J01–J05, die Abnahmebeispiele aus PRD §5 und die Qualitätsanforderungen aus PRD §6 den automatisierten Tests zu. Maßstab ist der Abschnitt „Funktionale V1-Abnahme“ in [PRD.md](product/PRD.md) (Zeilen 252–257). Es ist eine Zuordnung, keine erteilte Abnahme. Formal gilt sie erst für den integrierten Stand auf `main` mit vollständigem CI-Lauf; `main` enthält bisher nur den ersten Commit.

## Prüfstand

- Lokal am 28.11.2026 auf `c1fbdd8` (Testcode identisch mit `9fbecb7`): `pnpm test` bestanden, 51 Dateien, 279 Unit- und Komponententests. Lint, Typprüfung, Formatprüfung, Build und die öffentlichen Browserfälle (`tests/e2e`) brauchen keine Datenbank und laufen ebenfalls lokal.
- Integrationstests (`tests/integration`), private Browserfälle (`tests/auth-e2e`) sowie Restore- und Migrationsproben (`scripts/`) brauchen Docker. Docker ist lokal nicht verfügbar. Diese Tests liefen zuletzt am 28.11.2026 in CI, und zwar auf den Elternbranches: [Redesign 46114974648](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974648), [Security 46114974630](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974630), [Codex-Handoff 46153299329](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46153299329). Alle Schritte bestanden. Vorfahren dieses Branches sind davon nur der Security-Lauf auf `baefa8d` und der Codex-Handoff-Lauf auf `8000444`; der Redesign-Lauf prüfte die parallele Fassung `97fb8b7`.
- Für diesen Branch bestanden alle DB-abhängigen Tests am 28.11.2026 in CI auf `df5eb83` ([46178051296](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46178051296)). Die beiden Läufe davor scheiterten an Testfehlern (Zeilenzählung im Testhelfer `ownedRows`, Funktionszahl der Restore-Probe), nicht an der App. Der Branch ändert Anwendungscode (u. a. `src/server/auth-actions.ts`, `src/features/profile/profile-form.tsx`, `profile-screen.tsx`) und fügt die Migration `20261128090000_account_deletion.sql` hinzu. Die Elternläufe belegen nur den Elternstand. Neu oder geändert und damit erstmals in diesem Lauf geprüft:
  - `tests/auth-e2e/account.spec.ts:262` „users delete their account and all data after confirming their password“ (neu)
  - `tests/auth-e2e/account.spec.ts:310` „a pre-registration of someone else's address does not keep access“ (neu)
  - `tests/auth-e2e/account.spec.ts:80` (Bestätigung fragt jetzt das Passwort ab) und `:149` (eine Statuszeile nach dem Passwortwechsel), beide geändert
  - `tests/auth-e2e/layout-widths.spec.ts:26` „private pages fit tablet, sidebar and wide desktop widths“ (neu)
  - `tests/integration/account-deletion.test.ts:27`, `:33` und `:49` (neu)
  - `tests/integration/security-posture.test.ts:35`: Liste der freigegebenen RPCs um `delete_own_account()` ergänzt
- Die neuen Unit-Tests dieses Branches sind im lokalen Lauf enthalten. Die neuen öffentlichen Browserfälle `tests/e2e/shell.spec.ts:107` und `:115` laufen lokal ohne Datenbank.
- Alle Browserfälle laufen in zwei Chromium-Projekten: Desktop Chrome mit 1280 × 720 px und Pixel 7 mit 375 × 812 px (`playwright.config.ts:15–21`, `playwright.auth.config.ts:21–27`). Ausnahme: `shell.spec.ts:115` und `layout-widths.spec.ts:26` laufen nur im Desktopprojekt und setzen 768, 1024 und 1440 px selbst. Firefox und Safari werden nicht geprüft.

**Bewertung:** abgedeckt = jedes Kriterium hat mindestens einen automatisierten Test. Teilweise = mindestens ein Kriterium fehlt, die Lücke steht dabei. Nicht abgedeckt = kein automatisierter Test.

**Prüfarten:** U = Unit/Komponente (`src/**/*.test.ts(x)`, lokal), I = Integration gegen lokale Supabase (nur CI), E = privater Browserfall (nur CI), P = öffentlicher Browserfall (lokal), S = Skriptprobe in CI (`scripts/`, nur CI).

## Übersicht

| Punkt | Bewertung       | Lücke                                                                                        |
| ----- | --------------- | -------------------------------------------------------------------------------------------- |
| R01   | teilweise       | Rückmeldung bei ungültiger Registrierungseingabe nicht im Browser geprüft; Tokenablauf offen |
| R02   | abgedeckt       | –                                                                                            |
| R03   | abgedeckt       | 3.050,00 EUR nur indirekt über den verfügbaren Betrag geprüft                                |
| R04   | abgedeckt       | –                                                                                            |
| R05   | abgedeckt       | Regel für historische Korrekturen (O02) ist eine offene Produktentscheidung                  |
| R06   | abgedeckt       | §5-Beispiel „Verfügbar 1.050,00 EUR“ ohne Test mit exakten Zahlen                            |
| R07   | abgedeckt       | –                                                                                            |
| R08   | abgedeckt       | –                                                                                            |
| R09   | abgedeckt       | –                                                                                            |
| R10   | abgedeckt       | –                                                                                            |
| R11   | teilweise       | Verständlichkeitstest J05 offen; Ladezustände ungetestet                                     |
| R12   | teilweise       | echte Modellantworten nicht geprüft (auf Nutzerwunsch ausgesetzt)                            |
| R13   | abgedeckt       | –                                                                                            |
| R14   | abgedeckt       | –                                                                                            |
| J01   | abgedeckt       | in zwei Teiltests, kein durchgehender Lauf                                                   |
| J02   | abgedeckt       | –                                                                                            |
| J03   | abgedeckt       | –                                                                                            |
| J04   | abgedeckt       | –                                                                                            |
| J05   | nicht abgedeckt | manuelle Prüfung mit fünf Personen, nicht durchgeführt                                       |
| §5    | teilweise       | 5 von 6 Beispielen mit exakten Zahlen; Beispiel 1 fehlt                                      |
| §6    | teilweise       | Bedienbarkeit, Darstellung, Secrets/Logs und Beta-Punkte nur teilweise automatisiert         |

## Abnahmebeispiele aus PRD §5

PRD.md:221–228. Geprüft wurde, ob ein Test genau die Eingaben des Beispiels verwendet und genau das Ergebnis erwartet.

| Beispiel                                                                   | Test mit exakten Zahlen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Bewertung                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| 1. Einkommen 3.000, Fixkosten 1.200, Ausgaben 450, Sparbeitrag 300 → 1.050 | Keiner. Die Formel prüft U `src/domain/transactions.test.ts:51` „subtracts fixed, variable and planned savings exactly once, keeping negative results“ mit 3.000 − 900 − 10,99 − 500 = 1.589,01. I `tests/integration/money.test.ts:98` prüft 3.050 − 900 − 450 − 500 = 1.200,00.                                                                                                                                                                                                                            | nicht abgedeckt (Formel geprüft, Beispielzahlen nicht)     |
| 2. Budget 500, Ausgaben 450 → Rest 50, Nutzung 90 %                        | U `src/domain/plans.test.ts:51` „derives 90 percent and 50 EUR remaining from 500 EUR and 450 EUR“. I `tests/integration/plans.test.ts:121` (30 × 15,00 EUR über zwei Seiten). E `tests/auth-e2e/plans.spec.ts:98` erwartet „90 % genutzt“ und „50,00 € verbleibend“.                                                                                                                                                                                                                                        | abgedeckt                                                  |
| 3. Budget 500, Ausgaben 550 → Rest −50, Nutzung 110 %                      | U `src/domain/ai-read-tools.test.ts:132` „keeps missing budgets, negative remainders and precise warning thresholds distinct“: Budget 50000, Ausgaben 55000 Cent → `remaining_minor` „-5000“, `percent_rounded` „110“; die Funktion nutzt `budgetStatus` (`src/domain/ai-read-tools.ts:97`). Direkt prüft `src/domain/plans.test.ts:51` 550,01 EUR → −50,01 EUR, 110 %. Browser (`plans.spec.ts:98`, Text „−50,00 € verbleibend“) und Integration (`plans.test.ts:121`, `remaining` = −5000) nutzen 400/450. | abgedeckt (exakt nur über die KI-Faktenfunktion)           |
| 4. Ausgaben 0,10 und 0,20 → 0,30                                           | U `src/domain/money.test.ts:64` „sums exactly, preserves negative balances and detects unsafe arithmetic“: `sumMinor([10, 20])` = 30.                                                                                                                                                                                                                                                                                                                                                                        | abgedeckt (nur Unit, nicht über Datenbank oder Oberfläche) |
| 5. Ziel 10.000, Stand 3.500, Beitrag 500 → 35 %, 13 Beiträge               | U `src/domain/goals.test.ts:59` „shows actual progress and keeps oversaving visible beyond a full progress bar“ (35); U `src/domain/goal-forecast.test.ts:15` „meets J04 with 13 future contributions and an explicit next contribution“. E `tests/auth-e2e/goals.spec.ts:116` erwartet „35 % erreicht“; `goals.spec.ts:220` erwartet „Noch offen: 6.500,00 €“ und „Noch 13 geplante Beiträge.“.                                                                                                             | abgedeckt                                                  |
| 6. Unerreichtes Ziel, Beitrag 0 → keine Zeitprognose                       | U `src/domain/goal-forecast.test.ts:48` „does not invent a date without positive rates“ (Rate 0 → `unplanned`). E `tests/auth-e2e/goals.spec.ts:220`: nach Rate 0 „noch kein Erreichungsdatum berechenbar“, kein „Voraussichtlich“.                                                                                                                                                                                                                                                                          | abgedeckt                                                  |

Zusätzlich das Beispiel aus R03 (PRD.md:88): 2.800 + 200 = 3.000 prüfen U `src/domain/money.test.ts:64` (`sumMinor([280000, 20000])` = 300000) und I `tests/integration/money.test.ts:98` (`totals.income` = 300000). Nach der Änderung auf 250 erwartet der Integrationstest nur den verfügbaren Betrag 1.200,00 EUR (3.050 − 900 − 450 − 500). E `tests/auth-e2e/money.spec.ts:74` gibt 200 ein, ändert auf 250 und erwartet nach dem Verschieben der Ausgabe 1.650,00 EUR (3.050 − 900 − 500). Die Summe 3.050,00 EUR ist damit eindeutig bestimmt, wird aber nicht direkt abgefragt.

## Journeys J01–J05

PRD.md:46–52.

**J01 – Account und Onboarding: abgedeckt, in zwei Teiltests.**

- E `tests/auth-e2e/account.spec.ts:80` „registration, email confirmation, profile persistence and logout“: Registrierung in der Oberfläche, Code aus dem lokalen Postfach, Profil speichern, Neuladen, Abmelden, erneute Anmeldung.
- E `tests/auth-e2e/onboarding.spec.ts:82` „financial setup persists, allows corrections and finishes with real plan values“: Einkommen, zwei Fixkosten, Sparziel und Aufgaben in der Oberfläche, Neuladen, Korrektur, Abschluss auf `/account/home`, Neuladen. Danach genau ein Einkommen, zwei Fixkosten und ein Ziel in der Datenbank.
- E `onboarding.spec.ts:243` „explicit omissions resume and finish without invented financial records“, `:299` „invalid amounts and stale saves preserve editable input without partial writes“, `:23` „task validation and stale tabs preserve drafts; an explicit skip removes only the saved draft“.
- Lücke: Kein Test läuft durchgehend von der Registrierung bis zum Dashboard. Die Onboarding-Tests starten mit einem bestätigten Konto aus der Admin-Schnittstelle (`tests/supabase/fixtures.ts:40`). Die Naht ist der Profilschritt auf `/account`, den beide Teile durchlaufen.

**J02 – Einkommen und Fixkosten: abgedeckt.**

- E `tests/auth-e2e/money.spec.ts:74` „monthly income and variable expenses can be created, corrected, moved and confirmed for deletion“: Money öffnen, Einkommen anlegen und ändern, Neuladen, Monat über „Monat auswählen“ wechseln.
- E `tests/auth-e2e/plans.spec.ts:22` „fixed costs preserve earlier amounts and include a confirmed final month“: Fixkosten anlegen, neue Fassung ab einem späteren Monat, Monatsrechnung 1.350,00 EUR.
- I `tests/integration/money.test.ts:154` „moves records across months and never generates recurring duplicates“; I `tests/integration/plans.test.ts:101` „creates once despite retries and rejects conflicting concurrent versions“.

**J03 – Budget erstellen: abgedeckt.**

- E `tests/auth-e2e/plans.spec.ts:98` „a monthly budget tracks 90 percent, overspending and confirmed removal without deleting expenses“: Budget 500 EUR in der Oberfläche, „90 % genutzt“, „50,00 € verbleibend“, Monatsrechnung bleibt 950,00 EUR.
- Die Ausgabe von 450 EUR legt dieser Test per RPC an, nicht über das Formular. Das Formular für Ausgaben prüft `money.spec.ts:74`.

**J04 – Sparziel verfolgen: abgedeckt.**

- E `tests/auth-e2e/onboarding.spec.ts:82` gibt 10.000 / 3.500 / 500 EUR in der Oberfläche ein und erwartet einen Fortschrittsbalken mit dem Wert 35.
- E `tests/auth-e2e/goals.spec.ts:116` „real deposits can exceed the target and are cancelled only after confirmation“ und `:220` „forecast explains future contributions, flags deadlines and follows saved pauses and restarts“ erwarten 35 % und 13 Beiträge.
- E `goals.spec.ts:29` „empty goals can be filled and edited while Money preserves the earlier savings rate“ legt ein Ziel über `/account/goals/new` an.

**J05 – Monat verstehen: nicht abgedeckt.** Manuelle Prüfung mit fünf Personen, bisher nicht durchgeführt. Das Testpaket beschreibt [HOME_COMPREHENSION_TEST.md](HOME_COMPREHENSION_TEST.md); CI erzeugt es mit `pnpm test:home:prepare` (`tests/home-study/prepare.spec.ts`). Ein erfolgreicher Vorbereitungslauf ist kein Testergebnis. Die lokalen Aufnahmen unter `.cache/home-study/` zeigen noch das alte Design. Das CI-Artefakt `home-study-kit` aus Lauf 46114974648 zeigt bereits das neue Design; es wird voraussichtlich bis 05.12.2026 aufbewahrt (HOME_COMPREHENSION_TEST.md).

## Anforderungen R01–R14

### R01 – Benutzerkonto: teilweise

- Registrierung und Anmeldung: E `tests/auth-e2e/account.spec.ts:80` (siehe J01). S `pnpm test:auth:source` registriert zwei Konten über GoTrue, weist unbestätigte Konten und falsche Passwörter ab ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md)).
- Eingabeprüfung: U `src/domain/auth.test.ts:18` „rejects passwords outside the supported length“, `:33` „rejects malformed verification codes“. E `account.spec.ts:149` „password recovery requires a valid one-time code“ erwartet eine Fehlermeldung bei falschem Code und beim alten Passwort.
- Ohne Sitzung keine Daten: E `account.spec.ts:204` „anonymous and forged-session requests cannot read private data“. I `tests/integration/profiles.test.ts:81` „rejects anonymous reads and writes and has no user-accessible delete operation“. Weitere Fälle für anonyme Anfragen u. a. in `money.test.ts:238`, `goals.test.ts:192`, `tasks.test.ts:175`, `calendar.test.ts:97`, `notifications.test.ts:255`.
- Abmeldung und Sitzung: E `tests/auth-e2e/session-boundaries.spec.ts:56` „logout blocks a captured profile action and a form left open in another tab“; E `account.spec.ts:37` „a stale session is refreshed without losing the signed-in account“; I `profiles.test.ts:146` „does not allow access after a local sign-out“. Dieser Fall zeigt nur, dass supabase-js nach `signOut` ohne Sitzung anfragt, nicht dass ein kopiertes Zugriffstoken abgelehnt wird. S `pnpm test:auth:restore` weist nach lokaler Abmeldung beide Refresh-Tokens ab ([RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md)).
- Seit 01.12.2026 geschrieben, nur in CI, noch nicht ausgeführt: E `session-boundaries.spec.ts:133` „an expired access token or a revoked refresh session in the cookie leads to login, not to private data“; I `tests/integration/session-tokens.test.ts:69` (neu signierte Kopie vor Ablauf, positive Kontrolle), `:80` „rejects an expired access token at Auth and the Data API“, `:100` (kopiertes Zugriffstoken nach lokaler Abmeldung: Auth lehnt ab, Data API liest bis zum Ablauf, dokumentierte Grenze), `:120` (Refresh-Rotation), `:135` (Wiederverwendung eines abgelösten Refresh-Tokens); S `pnpm test:auth:restore` mit hartem Schlüsselwechsel (`scripts/recovery-key-rotation.mjs`).
- Nutzer A gegen Nutzer B: E `tests/auth-e2e/action-ownership.spec.ts:15` „a direct task action rejects foreign, absent and forged identity before allowing its owner“; I `profiles.test.ts:41` „does not disclose another user's profile even by exact ID“, `:49` „prevents foreign inserts, updates, upserts and ownership changes“; I `tests/integration/security-posture.test.ts:75` (fünf Katalogprüfungen, siehe §6).
- Neu auf diesem Branch, in CI am 28.11.2026 bestanden: E `account.spec.ts:262` (Kontolöschung), E `account.spec.ts:310` (Vorab-Registrierung), I `tests/integration/account-deletion.test.ts:27` „is not available without a session“, `:33` „refuses a session that did not just sign in with the password“ und `:49` „removes the caller's auth user and every owned row, nothing else“. Dazu U `src/server/auth-actions.test.ts:39` „sets the password entered at confirmation, so a pre-registration cannot keep its own“ und `src/domain/auth.test.ts:50` „deletes an account only with the current password and explicit consent“.
- Lücke: Kein Browser- oder Komponententest prüft die angezeigte Meldung bei ungültiger Registrierung, etwa einem zu kurzen Passwort. Abgelaufene Access-Tokens und Schlüsselwechsel sind seit 01.12.2026 als Tests geschrieben (oben), aber bis zum ersten CI-Lauf nicht belegt. Schlüsselwechsel in Supabase Cloud bleibt offen (RECOVERY_SESSION_STATUS.md).

### R02 – Profil und Onboarding: abgedeckt

- E `tests/auth-e2e/onboarding.spec.ts:82`, `:243`, `:299`, `:23` (siehe J01).
- I `tests/integration/onboarding.test.ts:57` „persists exact amounts once, updates draft months and resumes with explicit status“, `:111` „requires every decision before completion and seals the initial records atomically“, `:238` „rejects malformed direct inputs and rolls back every row on partial failure“, `:327` „removes previous draft data only on an explicit skip and requires a profile“.
- I `tests/integration/onboarding-tasks.test.ts:47` „saves and corrects stable rows, then makes those same tasks editable in Plan“, `:243` „serializes competing saves without duplicate tasks or losing the winning draft“.
- U `src/domain/money.test.ts:74` „uses the profile timezone across year and month boundaries“, `:87` „requires an explicit saved or skipped decision, without inventing entries“; U `src/domain/profile.test.ts:39` „rejects a different currency and drops client-supplied ownership“; U `src/domain/onboarding.test.ts:35` „requires one to three tasks or an explicit skip“.

### R03 – Einkommen: abgedeckt

- U `src/domain/money.test.ts:19` „parses %s by place value“, `:28` „rejects ambiguous or out-of-range input %s“ (u. a. „-1“, „1,001“), `:43` „enforces positive entries and allows zero only for goal progress/contributions“, `:64` (Summe).
- I `tests/integration/money.test.ts:98` „adds, edits and removes income and expenses without double-counting fixed costs or savings“, `:154` (Monatswechsel), `:194` „makes duplicate creates idempotent and rejects competing updates or stale deletes“, `:238` „blocks foreign IDs, arbitrary direct writes, anonymous RPCs and editing fixed costs“, `:298` „validates direct API inputs and requires completed onboarding“.
- E `tests/auth-e2e/money.spec.ts:74`, `:162` „validation and concurrent edit conflicts keep input, while foreign IDs remain private“.
- Hinweis: Das Beispiel 3.050,00 EUR ist nur indirekt geprüft (siehe §5).

### R04 – Manuelle Ausgaben und Kategorien: abgedeckt

- U `src/domain/transactions.test.ts:36` „validates categories and positive decimal amounts“, `:10`/`:14` (gültige und ungültige Kalendertage), `:25` „chooses the day in the profile zone across DST and year boundaries“.
- I `tests/integration/money.test.ts:98`, `:154` (Datumswechsel über die Monatsgrenze), `:238`, `:298`; I `tests/integration/plans.test.ts:121` (Budgetanzeige folgt Kategorien und Monatswechsel).
- Zuordnung erzeugt keine weitere Ausgabe: I `tests/integration/goal-budget-links.test.ts:28` „links both goal kinds without changing endpoints or any financial totals“.
- E `tests/auth-e2e/money.spec.ts:74` (Ausgabe 10,99 EUR, Kategorie, Verschieben in den Oktober, bestätigtes Löschen).

### R05 – Monatliche Fixkosten: abgedeckt

- U `src/domain/plans.test.ts:10` „accepts an inclusive one-month period and rejects reversed or invalid boundaries“, `:31` „advances calendar months across years without using a time zone“.
- I `tests/integration/plans.test.ts:67` „versions onboarding fixed costs across year boundaries and includes the final month exactly once“, `:101`; I `tests/integration/money.test.ts:154` (keine wiederkehrenden Duplikate), `:238` (Fixkosten nicht als Ausgabe bearbeitbar).
- E `tests/auth-e2e/plans.spec.ts:22`, `:204` „conflicting fixed-cost forms retain input and foreign plans remain private“.
- Hinweis: Geprüft ist die Arbeitsannahme aus [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md). Die Regel für historische Korrekturen (O02) ist nicht entschieden und deshalb nicht prüfbar.

### R06 – Monatsbudget und finanzielle Übersicht: abgedeckt

- U `src/domain/plans.test.ts:38` „requires a named positive monthly limit“, `:51` (90 %, Restbetrag, negativer Rest), `:69` „never rounds large monetary inputs or percent products through floating point“; U `src/domain/transactions.test.ts:51` (Formel aus §5).
- I `tests/integration/plans.test.ts:121` „derives full budget usage across pages, categories, overspending and month moves without an extra deduction“.
- Money und Home gleich: I `tests/integration/home.test.ts:32` „composes the same Money data with complete day counts, exclusive event boundaries and owner isolation“; E `tests/auth-e2e/home.spec.ts:17` erwartet 800,00 EUR auf Home und in Money.
- Unvollständige Grundlage: E `tests/auth-e2e/money.spec.ts:74` und `home.spec.ts:17` erwarten „Noch unvollständig“.
- E `tests/auth-e2e/plans.spec.ts:98`: Budgetänderung lässt die Monatsrechnung bei 950,00 EUR.
- Hinweis: §5-Beispiel 1 fehlt mit exakten Zahlen.

### R07 – Ziele und Fortschritt: abgedeckt

- U `src/domain/goals.test.ts:18` „distinguishes an opening balance from a positive target and allows pausing planned savings“, `:59` (35 %, 125 % bei vollem Balken).
- U `src/domain/goal-forecast.test.ts:15` (13 Beiträge), `:26` „rounds up at a single missing cent without decimal monetary arithmetic“, `:34` „does not invent a past achievement date at balance %i“ (erreicht → 0 Beiträge), `:48` (keine Rate), `:98` „does not catch up missed contributions and responds only to a changed actual balance“, `:130` „compares exact deadlines, including dates in the projection month and overdue goals“.
- U `src/domain/milestones.test.ts:19` „does not invent progress for an empty list and rounds equal-weight milestones“; U `src/domain/personal-goals.test.ts:10`.
- I `tests/integration/goals.test.ts:122` „counts real contributions once, keeps cancellations in history and never deducts deposits again in Money“, `:192`; I `tests/integration/milestones.test.ts:47`; I `tests/integration/personal-goals.test.ts:40` „stores no money, rejects financial mutations and leaves the entire Money snapshot unchanged“.
- E `tests/auth-e2e/goals.spec.ts:29`, `:116` (105 % bei Balkenwert 100), `:220` (Prognose nach dem Zieldatum, Pause und Neustart), `:341`; E `tests/auth-e2e/milestones.spec.ts:42`; E `tests/auth-e2e/personal-goals.spec.ts:42` „personal goals need no money and keep edited deadlines and milestone progress“.

### R08 – Aufgaben: abgedeckt

- U `src/domain/tasks.test.ts:14`, `:68` „uses Monday to Sunday across year, leap-year and DST boundaries“, `:80` „derives today from the profile zone including midnight and DST“, `:89` „marks only open tasks strictly before today overdue“.
- I `tests/integration/tasks.test.ts:22` „persists edits, completion, reopening and confirmed-path removal without changing finances“, `:175`, `:241`, `:287` „filters day and Monday-based week across New Year and keeps undated tasks findable“, `:311`.
- E `tests/auth-e2e/tasks.spec.ts:24` „tasks support keyboard creation, editing, completion, reopening and confirmed deletion“, `:133`, `:203` „task views retain filters, paginate completely and use the profile zone for today“.

### R09 – Einfache Kalenderereignisse: abgedeckt

- U `src/domain/calendar.test.ts:23`, `:52` „rejects gaps and requires an explicit choice for repeated times“, `:104` „uses 23 and 25 hour days and resolves midnight transitions“, `:118` „includes spanning events on each day and excludes end-at-midnight and skipped days“, `:140`.
- I `tests/integration/calendar.test.ts:23`, `:97` „enforces ownership, direct-write denial, anonymous denial and completed onboarding“, `:173`, `:237` „uses half-open overlaps over midnight, New Year and daylight-saving days“, `:277`.
- E `tests/auth-e2e/calendar.spec.ts:23`, `:122`, `:177`, `:232` „calendar counts distinct events across pages and displays days in the profile zone“.

### R10 – Verknüpfungen zwischen Modulen: abgedeckt

- U `src/domain/goal-budget-links.test.ts:17`; U `src/domain/goal-plan-links.test.ts:20`.
- I `tests/integration/goal-budget-links.test.ts:28`, `:61` „serializes duplicate requests and rejects competing duplicate pairs“, `:87` „unlinks without deleting endpoints and prevents old requests from undoing a later relink“, `:109` „blocks foreign endpoints, forged owners, direct and anonymous writes, and invalid operations“, `:173` „cascades link cleanup when deleting a budget, even when link creation races with deletion“.
- I `tests/integration/goal-plan-links.test.ts:30` „links %s to both goal kinds without modifying endpoints or progress“, `:102`, `:144` „rejects foreign, anonymous, incomplete and malformed operations and cross-kind link IDs“, `:266` „removes links atomically when a %s is deleted, including competing creation“.
- E `tests/auth-e2e/goal-budget-links.spec.ts:38`, `:169`; E `tests/auth-e2e/goal-plan-links.spec.ts:28`, `:232`.
- Hinweis: Ziele selbst sind in V1 nicht löschbar; das Löschen von Endpunkten betrifft Budgets, Aufgaben und Termine.

### R11 – Home Dashboard: teilweise

- U `src/domain/home.test.ts:32` „uses one profile-zone day and month, while a month selection leaves today unchanged“, `:47`, `:61` „warns at the exact 90 percent boundary, not a rounded display percentage“, `:76`, `:116`.
- I `tests/integration/home.test.ts:32`, `:99`, `:142`, `:192`, `:236`; I `tests/integration/home-ai.test.ts:72` „keeps empty, unavailable and unauthorized states distinct without claiming zero-valued facts“.
- E `tests/auth-e2e/home.spec.ts:17` „home shows real day, money and goal data, explains attention and links to matching details“, `:129`, `:161` „empty and private home states never invent values or expose another account“; E `tests/auth-e2e/home-ai.spec.ts:17`, `:97`.
- Navigation: U `src/components/app-navigation.test.tsx:10` „exposes all five destinations as named links“; P `tests/e2e/shell.spec.ts:3` „all five areas are reachable and distinguish the preview from real data“.
- Fehler: U `src/app/error.test.tsx:6` „re-fetches the segment when the user retries“; U `src/server/ai/home-data.test.ts:53` „contains data failures inside the insight instead of leaking errors or breaking Home“.
- Lücke: J05 nicht durchgeführt. Ladezustände (`src/app/loading.tsx`, `src/app/account/loading.tsx`) prüft kein Test. Der KI-Bereich hängt an R12.

### R12 – Lesende KI und Insights: teilweise

- Freigegebene Tools: U `src/domain/ai-read-tools.test.ts:36` „allows exactly six read names and rejects writes, extra privileges, SQL and owner injection“; I `tests/integration/ai-read-tools.test.ts:30`, `:217` „denies omitted grants and forged requests before querying data, rechecks sessions and setup“, `:256` „returns generic errors on failed data access without logging raw data or treating failure as zero“.
- Datensparsamkeit und keine Änderungen: I `tests/integration/ai-answer.test.ts:58` „sends only the verified monthly facts and leaves financial records unchanged“; U `src/server/ai/provider.test.ts:125` „sends one bounded stateless request only to OpenAI with facts and no tools or identity“.
- Adversariale Inhalte: I `tests/integration/ai-plan.test.ts:200` „shares quota with monthly explanations and cannot expand read access through malicious titles“; I `tests/integration/ai-goal.test.ts:182` „treats saved names as local text and keeps prompts inside the question, with no extra reads“; U `provider.test.ts:155` „rejects refusal, incomplete, tool calls, invalid output and fabricated numbers“.
- Ausfall: E `tests/auth-e2e/ai.spec.ts:4` „AI shows actual month data, consent, unavailable provider and no overflow“; U `src/server/ai/home-data.test.ts:53`.
- Deterministische Hinweise ohne LLM: U `src/domain/home.test.ts:61`, `src/domain/notifications.test.ts:53`, `src/domain/weekly-review.test.ts:107`.
- Weitere Ansichten: E `ai-goal.spec.ts:16`, `ai-goals.spec.ts:18`, `ai-plan.spec.ts:18`, `home-ai.spec.ts:17`. CI sendet keine echten KI-Anfragen.
- Lücke: Echte Modellantworten wurden nicht auf Richtigkeit, Quellen und Verständlichkeit geprüft. Das ist auf Nutzerwunsch ausgesetzt ([V1_STATUS.md](product/V1_STATUS.md), Paket 1). Die Ausgabeprüfung weist nur Ziffern zurück, keine ausgeschriebenen Zahlen (`src/domain/ai-explanation.ts:11`).

### R13 – Weekly Review: abgedeckt

- U `src/domain/weekly-review.test.ts:65` „selects the last completed Monday–Sunday in the profile zone“, `:93` „does not invent comparisons when either week has no recorded expenses“, `:107`.
- I `tests/integration/weekly-review.test.ts:46` „aggregates all records across month boundaries and includes original Money totals“, `:126` „keeps a stable snapshot on repeated opens and duplicate creation, then visibly refreshes it“, `:182`, `:244` „handles DST week %s and preserves its original zone“, `:272`.
- E `tests/auth-e2e/weekly-review.spec.ts:21`, `:111`, `:146` „empty, unfinished and foreign weeks reveal no invented or foreign data“.
- Hinweis: Der Rückblick erzeugt in V1 keinen KI-Erklärungstext; das Kriterium dazu entfällt.

### R14 – Grundlegende Notifications: abgedeckt

- U `src/domain/notifications.test.ts:35`, `:53` „uses exact stored cents for the 90 percent boundary and rejects unsafe totals“, `:70` „links only typed application sources even with hostile stored text“.
- I `tests/integration/notifications.test.ts:32` „evaluates four sources explicitly, keeps original context and deduplicates concurrent checks“, `:78` „persists read/unread states, repeats idempotently and rejects stale opposing changes“, `:124`, `:255`.
- E `tests/auth-e2e/notifications.spec.ts:22` „explicit checks create own source links and preserve chosen read state on reload and repeated checks“, `:120`, `:181`, `:227`.

## Qualitätsanforderungen aus PRD §6

| Anforderung       | Tests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Bewertung                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nutzer-Isolation  | I `tests/integration/security-posture.test.ts:81` „API roles cannot bypass RLS, create objects or inherit another role“, `:100`, `:112` „anonymous access and direct writes are denied except reviewed profile columns“, `:148` „all policies restrict rows to the current owner without permissive alternatives“, `:171`. Je Modul ein Isolationsfall, z. B. `money.test.ts:238`, `plans.test.ts:200`, `goals.test.ts:192`, `tasks.test.ts:175`. E `action-ownership.spec.ts:15`.                                                                                              | abgedeckt                                                                                                                                                                                                                                                                                     |
| Validierung       | I je Modul ein Fall für direkte RPC-Eingaben, z. B. `money.test.ts:298`, `plans.test.ts:292`, `goals.test.ts:292`, `tasks.test.ts:241`, `calendar.test.ts:173`, `profiles.test.ts:92`. E veraltete Formulare behalten Eingaben, z. B. `money.spec.ts:162`, `tasks.spec.ts:133`.                                                                                                                                                                                                                                                                                                 | abgedeckt                                                                                                                                                                                                                                                                                     |
| Secrets und Logs  | U `src/server/ai/provider.test.ts:116` „requires private key and explicit model without exposing configuration“, `:191` „bounds body size, rejects network errors and does not retry or log content“. I `ai-read-tools.test.ts:256`, `ai-answer.test.ts:178`.                                                                                                                                                                                                                                                                                                                   | teilweise: Secret-Scan der Git-Historie vom 28.11.2026 nur als einmaliger manueller Lauf, kein automatisierter Test ([LOGS_SECRETS_LIMITS_STATUS.md](LOGS_SECRETS_LIMITS_STATUS.md)); keine produktive Secret-Verwaltung                                                                      |
| KI-Grenzen        | U `ai-read-tools.test.ts:36`; I `ai-read-tools.test.ts:217`. Schreibende KI-Aktionen sind nicht Teil von V1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | abgedeckt (lesende V1)                                                                                                                                                                                                                                                                        |
| Bedienbarkeit     | P `shell.spec.ts:85` „keyboard users can skip the navigation“, `dashboard.spec.ts:57`. E Tastaturabläufe in `tasks.spec.ts:24`, `calendar.spec.ts:23`, `goals.spec.ts:220`. E `aria-invalid` an Feldern, z. B. `plans.spec.ts:98`, `goals.spec.ts:29`. U Kontraste in `src/app/globals.test.ts:32`.                                                                                                                                                                                                                                                                             | teilweise: kein automatischer Barrierefreiheits-Scanner, kein Screenreader-Test; Fokusring nur als Kontrast-Token geprüft (`globals.test.ts:32`, `--ring`), nicht im Browser                                                                                                                  |
| Darstellung       | Alle übrigen Browserfälle bei 375 px und 1280 px; viele prüfen `scrollWidth <= innerWidth`. P `shell.spec.ts:58` „theme can be switched and survives a reload without horizontal overflow“, `:115` (768/1024/1440 px öffentlich). E `layout-widths.spec.ts:26` (768/1024/1440 px privat, in CI bestanden); 1440 px außerdem in `home.spec.ts:17`, `calendar.spec.ts:23`, `goal-plan-links.spec.ts:28`. U `error.test.tsx:6`, `global-error.test.tsx:6`, `not-found.test.tsx:6`. Leere Zustände in `home.spec.ts:161`, `notifications.spec.ts:227`, `weekly-review.spec.ts:146`. | teilweise: Ladezustände ungetestet; dunkles Design: Token-Kontraste (`globals.test.ts:32`), Überlaufprüfung und Screenshots ohne Bildvergleich; nur Überlauf, nicht abgeschnittene Elemente allgemein                                                                                         |
| Zeit              | U `tasks.test.ts:68`, `calendar.test.ts:104`, `transactions.test.ts:25`, `money.test.ts:74`, `weekly-review.test.ts:65`, `goal-forecast.test.ts:118`, `home.test.ts:47`. I `tasks.test.ts:287` und `:311`, `calendar.test.ts:237`, `weekly-review.test.ts:244`, `plans.test.ts:67`.                                                                                                                                                                                                                                                                                             | abgedeckt                                                                                                                                                                                                                                                                                     |
| Änderungsqualität | CI-Workflow `Quality` (`.github/workflows/ci.yml`): Abhängigkeitsprüfung (`pnpm audit --prod --audit-level high`, `ci.yml:35`, seit `c1fbdd8`), Format, Lint, Typprüfung, Unit-, Werkzeug-, Browser- und Integrationstests, Build, Restore- und Migrationsproben, Home-Testpaket.                                                                                                                                                                                                                                                                                               | abgedeckt als Verfahren; für diesen Branch noch kein Lauf                                                                                                                                                                                                                                     |
| Beta              | S `pnpm test:restore`, `test:migrations`, `test:migrations:cli`, `test:auth:source`, `test:auth:restore`, `test:recovery:browser`, `test:recovery:money`. KI-Tageslimit: I `ai-answer.test.ts:157` „enforces the daily cap and resets on a UTC date change while preserving cooldown“. Kontolöschung: I `account-deletion.test.ts:49` (in CI bestanden).                                                                                                                                                                                                                        | teilweise: Datenflüsse, Aufbewahrung, allgemeine Anfragegrenzen und produktive Sicherung nicht automatisiert geprüft; Entwürfe in [DATA_FLOWS.md](DATA_FLOWS.md), [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) und [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md) |

## Stand der funktionalen V1-Abnahme nach PRD §7

- J01–J04 sind mit wiederholbaren, fiktiven Testdaten automatisiert. Jeder private Browserfall legt eigene fiktive Konten an und entfernt sie danach. Für diesen Branch fehlt der CI-Lauf, für `main` die Integration.
- §5-Beispiele: fünf von sechs mit exakten Zahlen. Beispiel 1 (verfügbar 1.050,00 EUR) fehlt. Das R03-Beispiel 3.050,00 EUR ist nur indirekt geprüft.
- J05: offen, siehe oben.
- Negativtests für fremde Daten: vorhanden (§6 Nutzer-Isolation, R01). Eine statische Sicherheitsprüfung vom 28.11.2026 ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md)) fand keinen kritischen Befund. Von zwei mittleren Befunden ist die Vorab-Registrierung (B1) mit `9fbecb7` behoben (in CI bestanden). Offen sind der mittlere Befund B2 (alle Auth-Aufrufe laufen über die Server-IP, die Supabase-Limits pro IP gelten damit für alle Nutzer gemeinsam) und ein niedriger Befund (B5). B3 (Passwortänderung ohne aktuelles Passwort, Cookie-Attribute) und B4 (gelöschte Geldeinträge kamen durch ein wiederholtes Anlegen zurück) sind seit 01.12.2026 im Code behoben; die Nachweise in CI (Auth-E2E bzw. Datenbanktests) stehen aus. B6 ist als Restrisiko angenommen. Die Gesamt-Sicherheitsabnahme ist ein eigener offener Punkt in [V1_STATUS.md](product/V1_STATUS.md).
- Beta mit 10–30 Personen: nicht begonnen.

## Offene Schritte für diese Zuordnung

1. Testfall für §5-Beispiel 1 ergänzen, z. B. in `src/domain/transactions.test.ts`: `availableMinor` mit 300000 / 120000 / 45000 / 30000 Cent ergibt 105000.
2. In `tests/integration/money.test.ts:98` nach der Änderung auf 250 EUR zusätzlich `totals.income` = 305000 erwarten.
3. Optional §5-Beispiel 3 auch in der Budgetanzeige mit 500/550 EUR prüfen; `plans.spec.ts:98` nutzt 400/450.
4. Meldung bei ungültiger Registrierung im Browser prüfen; Ladezustände prüfen.
5. Branch nach Zustimmung pushen und den CI-Lauf abwarten; erst dann gelten die DB-abhängigen Tests, einschließlich der oben genannten neuen, für diesen Codestand als bestanden.
6. Nach Integration in `main` diese Zuordnung auf dem integrierten Stand wiederholen.
7. J05 mit fünf Personen durchführen; R12 nach Entscheidung über die KI in der Beta abnehmen oder ausdrücklich ausnehmen.
