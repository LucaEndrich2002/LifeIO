# LifeOS – Aufbewahrung und Löschung (Entwurf)

Stand: 28.11.2026. **Für die Beta entschieden am 25.12.2026** ([OPEN_DECISIONS.md](OPEN_DECISIONS.md)); die Fristen aus Teil 2 gelten erst vor einem breiteren Start. Teil 1 beschreibt den heutigen Stand aus Migrationen und Code. Teil 2 macht Vorschläge mit Optionen. Teil 3 hält die Entscheidungen fest. Dieses Dokument ist keine Rechtsberatung. Eine rechtliche Prüfung ist vor der ersten Einladung vorgesehen (Entscheidung 7).

Teil 1 ist am 29.12.2026 auf den Stand von `main` gebracht. Bezug: [V1_STATUS.md](product/V1_STATUS.md), Zeile „Datenschutz und Löschung“, [PRD.md](product/PRD.md) Zeile 242, [NOTIFICATIONS_STATUS.md](NOTIFICATIONS_STATUS.md) Zeile 34, [CALENDAR_STATUS.md](CALENDAR_STATUS.md) Zeile 18, [BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md) Zeile 52.

**Prüfstand dieses Entwurfs:** Die Aussagen in Teil 1 stammen aus dem Lesen von SQL und Code. Für dieses Dokument lief keine Datenbank. Die Kontolöschung hat einen Integrationstest und einen Auth-Browsertest. Beide brauchen Docker. Docker ist lokal nicht verfügbar. Beide bestanden am 28.11.2026 in CI ([46178051296](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46178051296)). Die Kaskade ist damit am Schema und durch einen Testlauf auf dem lokalen Supabase-Stack belegt, seit dem 26.12.2026 auch in der Cloud-Testumgebung: in der Datenbank und über die Oberfläche ([DEPLOYMENT.md](DEPLOYMENT.md#testumgebung-vom-26122026)).

## Teil 1: Heute

### Kontolöschung

Seit Commit `c1196b4` können Nutzer ihr Konto selbst löschen.

- **Oberfläche:** Karte „Konto löschen“ auf `/account` (`src/features/profile/profile-screen.tsx`). Sie verlangt das aktuelle Passwort und eine Bestätigungs-Checkbox (`src/features/profile/delete-account-form.tsx`).
- **Server:** `deleteAccount` (`src/server/auth-actions.ts`) meldet den Nutzer mit dem Passwort erneut an. Erst danach ruft er `delete_own_account()` auf. Anschließend löscht er die lokalen Sitzungs-Cookies und leitet auf `/auth/login?notice=account-deleted` weiter.
- **Datenbank:** `delete_own_account()` (`supabase/migrations/20261128090000_account_deletion.sql`) ist eine `security definer`-Funktion ohne Argumente. Sie löscht nur die Zeile von `auth.uid()` in `auth.users`. Ausführen darf sie nur `authenticated`. Der Anwendungscode unter `src/` nutzt keinen Service-Role-Client; die Handoff-Regel schließt ihn für normale Nutzeroperationen aus (`docs/CLAUDE_HANDOFF.md:163`).
- **Kaskade:** `profiles` (`20260920160000_profiles.sql:9`) und `ai_request_limits` (`20261001190000_ai_request_limits.sql:3`) verweisen mit `on delete cascade` auf `auth.users`. Alle anderen Anwendungstabellen hängen direkt oder über zusammengesetzte Fremdschlüssel an `profiles`, `goals`, `tasks` usw., ebenfalls mit `on delete cascade`. Damit verschwinden auch Zeilen mit Löschmarkierung.
- **Zeitpunkt:** sofort. Es gibt keine Karenzzeit, keine Wiederherstellung und keine Bestätigungs-E-Mail.
- **Zusage in der Oberfläche:** „sofort und endgültig“ (`profile-screen.tsx`) und „Dein Konto und alle deine Daten wurden gelöscht.“ (`src/features/auth/auth-screen.tsx:83`). Für die App-Datenbank stimmt das. Für Sicherungen und externe Logs gilt es nicht (siehe unten).
- **Andere Geräte:** Die Sitzungen hängen am Auth-Nutzer. Ein bereits ausgestelltes Zugriffstoken bleibt formal bis zu 3600 s gültig (`supabase/config.toml:40`; in der Testumgebung am 26.12.2026 ebenso gemessen). Es findet dann keine Daten mehr. Ein neues Profil scheitert am Fremdschlüssel auf `auth.users`. Dieses Verhalten ist abgeleitet, nicht getestet.
- **Tests:** `tests/integration/account-deletion.test.ts` zählt nach der Löschung alle 16 Anwendungstabellen (`tests/supabase/fixtures.ts:57-74`) und prüft den Auth-Nutzer. Ein zweites Konto muss unverändert bleiben. `tests/auth-e2e/account.spec.ts` („users delete their account and all data after confirming their password“) prüft den Ablauf im Browser. Beide sind DB-abhängig und bestanden am 28.11.2026 in CI (siehe Prüfstand). Die Erweiterung um `money_removals` vom 01.12.2026 (Testkonto mit einer gelöschten Ausgabe) bestand in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026). Unit-Tests für Schema und Formular laufen lokal (`src/domain/auth.test.ts`, `src/features/profile/delete-account-form.test.tsx`).

### Datenkategorien in der App-Datenbank

| Daten                         | Tabelle                                                                                                                                                                                                 | Löschen im Alltag                                                                                                                                                                                                                                                                                                                                                 | Bei Kontolöschung                                                                                   | Frist heute                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------- |
| Anmeldung                     | `auth.users` (E-Mail, Passwort-Hash, Zeitstempel), Sitzungen, Refresh-Tokens                                                                                                                            | Passwort änderbar. Eine E-Mail-Änderung gibt es nicht.                                                                                                                                                                                                                                                                                                            | Auth-Nutzer gelöscht; Sitzungen und Refresh-Tokens laut Supabase-Schema per Kaskade, nicht getestet | keine; Codes gelten 3600 s        |
| Profil                        | `profiles` (Anzeigename, Zeitzone, Währung)                                                                                                                                                             | nur ändern                                                                                                                                                                                                                                                                                                                                                        | Kaskade                                                                                             | keine                             |
| Einrichtung                   | `onboarding`                                                                                                                                                                                            | nicht löschbar. Vor Abschluss löscht Überspringen oder Kürzen eines Schritts die Startwerte (Einnahme, Fixkosten, Ziel, Aufgaben) physisch, ohne Löschmarkierung (`20261011090000_onboarding_tasks.sql:66-136`).                                                                                                                                                  | Kaskade                                                                                             | keine                             |
| Einnahmen, einmalige Ausgaben | `incomes`, `expenses` (`recurrence = 'once'`)                                                                                                                                                           | physisch gelöscht (`20260921120000_money_transactions.sql:64`, `:80`). ID und Löschzeitpunkt bleiben ohne Inhalt in `money_removals` (siehe unten)                                                                                                                                                                                                                | Kaskade                                                                                             | keine                             |
| Fixkosten                     | `expenses` (`recurrence = 'monthly'`)                                                                                                                                                                   | seit dem 25.12.2026 entfernbar, bis der erste Monat vorbei ist: physisch gelöscht, eine ersetzte Fassung gilt wieder; ID und Löschzeitpunkt bleiben ohne Inhalt in `money_removals` (`20261225090000_fixed_cost_removal.sql:65-72`). Sonst nicht löschbar: „Beenden“ setzt `end_month`, eine Änderung legt einen Nachfolger an, die alte Zeile bleibt (`:73-82`). | Kaskade                                                                                             | keine                             |
| Monatsbudgets                 | `budgets`                                                                                                                                                                                               | physisch gelöscht (`mutate_budget`, zuletzt `20261201090000_money_removals.sql`), mit Kaskade auf Verknüpfungen und Hinweise. ID und Löschzeitpunkt bleiben ohne Inhalt in `money_removals`                                                                                                                                                                       | Kaskade                                                                                             | keine                             |
| Gesperrte Geld-IDs            | `money_removals` (Eigentümer, ID, Löschzeitpunkt)                                                                                                                                                       | nicht löschbar; schützt gelöschte Einnahmen, Ausgaben, Budgets und seit dem 25.12.2026 Fixkosten gegen ein verspätetes erneutes Anlegen (`20261201090000_money_removals.sql:8`, `20261225090000_fixed_cost_removal.sql:39-42`)                                                                                                                                    | Kaskade                                                                                             | keine                             |
| Ziele und Sparraten           | `goals`, `goal_rates`                                                                                                                                                                                   | Ziele nicht löschbar, nicht archivierbar (`mutate_goal`, `mutate_personal_goal`). Raten, die noch nicht begonnen haben, löscht eine Änderung der Sparrate physisch (seit 29.12.2026, `20261229180000_planned_rate_correction.sql`)                                                                                                                                | Kaskade                                                                                             | keine                             |
| Einzahlungen                  | `goal_contributions`                                                                                                                                                                                    | Storno setzt `cancelled_at`. Die Zeile bleibt und ist in der Liste sichtbar (`mutate_goal`, `read_goal`).                                                                                                                                                                                                                                                         | Kaskade                                                                                             | keine                             |
| Meilensteine                  | `goal_milestones`                                                                                                                                                                                       | Löschmarkierung `removed_at` (`20260927090000_goal_milestones.sql:60`)                                                                                                                                                                                                                                                                                            | Kaskade                                                                                             | keine                             |
| Aufgaben                      | `tasks`                                                                                                                                                                                                 | Löschmarkierung `removed_at`, Titel bleibt (`20260928120000_tasks.sql:63`)                                                                                                                                                                                                                                                                                        | Kaskade                                                                                             | keine                             |
| Termine                       | `calendar_events`                                                                                                                                                                                       | Löschmarkierung `removed_at`, Titel und Zeiten bleiben (`20260929090000_calendar_events.sql:55-56`)                                                                                                                                                                                                                                                               | Kaskade                                                                                             | keine                             |
| Verknüpfungen                 | `entity_links`                                                                                                                                                                                          | Löschmarkierung `removed_at` (`20260928090000_goal_budget_links.sql:55`, `20260930190000_goal_plan_links.sql:80`, `:117`)                                                                                                                                                                                                                                         | Kaskade                                                                                             | keine                             |
| Wochenrückblicke              | `weekly_reviews` (JSON-Snapshot mit Summen in Cent, Budgetname und -limit je Monat, bis zu sechs Zielen mit Name, Frist, Zielbetrag und Stand sowie bis zu drei Aufgaben-, Termin- und Fristzieltiteln) | nicht löschbar, nur aktualisierbar                                                                                                                                                                                                                                                                                                                                | Kaskade                                                                                             | keine                             |
| Hinweise                      | `notifications` (Kontext mit Bezeichnung, Datum, ggf. Beträgen)                                                                                                                                         | nicht löschbar. Entfernte Aufgaben löschen ihren Hinweis per Trigger (`20261012090000_notifications.sql:42-51`).                                                                                                                                                                                                                                                  | Kaskade                                                                                             | keine                             |
| KI-Zähler                     | `ai_request_limits` (UTC-Tag, Versuche, letzter Zeitpunkt)                                                                                                                                              | wird pro Tag überschrieben; keine Fragen, Antworten oder Finanzdaten                                                                                                                                                                                                                                                                                              | Kaskade (`auth.users`)                                                                              | eine Zeile je Konto, kein Verlauf |

Die Angabe „Codes gelten 3600 s“ stammt aus der lokalen `supabase/config.toml:54` (`otp_expiry`); in der Testumgebung ist die Gültigkeit nicht nachgesehen, im Beta-Projekt ist sie zu setzen ([DEPLOYMENT.md](DEPLOYMENT.md)).

### Weiche Löschmarkierungen

Aufgaben, Termine, Meilensteine und Verknüpfungen werden beim Entfernen nicht gelöscht. Die Zeile bleibt mit Titel und Zeitstempeln stehen, `removed_at` wird gesetzt. RLS blendet sie aus. Die App zeigt sie nirgends an.

- **Zweck:** Entfernte IDs schützen gegen verspätete Wiederholungen. Ein später eintreffendes „Anlegen“ mit derselben ID stellt den Datensatz nicht wieder her (`docs/architecture/DATA_MODEL.md:54`, `CALENDAR_STATUS.md:18`).
- **Folgen:** Entfernte Aufgaben und Termine markieren ihre Verknüpfungen in derselben Transaktion als entfernt (`20260930190000_goal_plan_links.sql:22-40`). Hinweise zu entfernten Aufgaben werden physisch gelöscht.
- **Kopien:** Ein gespeicherter Wochenrückblick kann Titel später entfernter Aufgaben und Termine sowie Name und Limit eines später gelöschten Budgets enthalten (`20261011130000_weekly_reviews.sql:76-82`, `:98`). Erst ein Aktualisieren ersetzt den Snapshot durch den aktuellen Stand. Hinweise zu Zielen und Budgets behalten den Namen zum Prüfzeitpunkt als Kopie.
- **Wiederherstellen:** Es gibt kein Rückgängig. Die Markierung dient nur dem Schutz gegen Wiederholungen.
- **Gegenstück Geldbuchungen:** Einnahmen, einmalige Ausgaben und Budgets werden physisch gelöscht. Die statische Sicherheitsprüfung vom 28.11.2026 führte dazu Befund B4 mit niedriger Schwere ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md)): Ein verspätetes „Anlegen“ mit derselben ID konnte eine gelöschte Buchung zurückbringen. Seit dem 01.12.2026 bleibt nur die ID mit Löschzeitpunkt in `money_removals`; ein späteres Anlegen mit ihr scheitert (`20261201090000_money_removals.sql`). Bezeichnung und Betrag bleiben gelöscht. Die gesperrten IDs verschwinden erst mit dem Konto; eine eigene Bereinigungsregel gibt es nicht.

### Außerhalb der App-Datenbank

| Ort                             | Heute                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Produktive Sicherungen          | Nicht eingerichtet; der kostenlose Tarif der Testumgebung hat keine. Entschieden für die Beta: täglich, sieben Tage Aufbewahrung, RPO 24 Stunden, RTO ein Arbeitstag ([OPEN_DECISIONS.md](OPEN_DECISIONS.md), 8). Die Restore-Probe arbeitet lokal mit fiktiven Daten.                                               |
| Gelöschtes Konto in Sicherungen | Jede Sicherung vor der Löschung enthält das Konto, bis sie abläuft. Ein Restore würde es zurückbringen. Ein Ablauf dagegen fehlt.                                                                                                                                                                                    |
| Eigene App-Logs                 | Keine ([LOGS_SECRETS_LIMITS_STATUS.md](LOGS_SECRETS_LIMITS_STATUS.md)).                                                                                                                                                                                                                                              |
| Supabase, Hosting, Mailversand  | Was Auth, Datenbank, Data API, Hosting (z. B. Vercel) und Mailversand protokollieren und wie lange, ist nicht vollständig geprüft ([LOGS_SECRETS_LIMITS_STATUS.md](LOGS_SECRETS_LIMITS_STATUS.md)). Laut Anbieter zeigt Vercel Hobby Fehlerprotokolle nur eine Stunde lang ([OPEN_DECISIONS.md](OPEN_DECISIONS.md)). |
| Auth-Protokoll im `auth`-Schema | Ob Einträge mit E-Mail-Adresse nach der Kontolöschung bleiben, ist nicht geprüft. Der Integrationstest zählt nur die 16 Anwendungstabellen und den Auth-Nutzer.                                                                                                                                                      |
| KI-Provider (optional)          | Nicht eingerichtet. Der Code sendet mit `store: false` (`src/server/ai/provider.ts:163`). Der Provider bewahrt trotzdem Daten zum Missbrauchsschutz auf (`docs/AI_MONTH_STATUS.md:33`). LifeOS kann dort nichts löschen.                                                                                             |
| CI-Artefakte                    | Nur fiktive Testdaten, 7 Tage Aufbewahrung (`.github/workflows/ci.yml:93`, `:106`, `:149`).                                                                                                                                                                                                                          |
| Home-Studie J05                 | Protokolle nur lokal. Den Löschzeitpunkt vereinbaren die Beteiligten vorab (`docs/HOME_COMPREHENSION_TEST.md:50`).                                                                                                                                                                                                   |
| Browser                         | Auth-Cookies werden bei Abmeldung und Kontolöschung lokal entfernt. Die Theme-Wahl (next-themes) bleibt im Browser.                                                                                                                                                                                                  |
| Lokale Entwicklung              | Docker-Volumes mit ausschließlich fiktiven Konten.                                                                                                                                                                                                                                                                   |

### Was heute fehlt

- Automatische Fristen und Bereinigungsjobs. Es gibt weder `pg_cron` noch eine Purge-Funktion in `supabase/`, `src/` oder `scripts/`.
- Auskunft und Datenexport (DSGVO Art. 15 und 20). Beides ist nicht umgesetzt; [DATA_FLOWS.md](DATA_FLOWS.md) führt es ebenfalls als offen.
- Einzelnes Löschen von Wochenrückblicken, Hinweisen und ganzen Zielen.
- Ein Weg für Löschanfragen außerhalb der App, etwa wenn sich jemand nicht mehr anmelden kann.
- Datenschutzhinweise in der App.

## Teil 2: Vorschlag

Jeder Abschnitt nennt Optionen und eine Empfehlung dieses Entwurfs. Die Empfehlung ist ein Ausgangspunkt für die Entscheidung, keine Festlegung.

### V1 – Weiche Löschmarkierungen bereinigen

- **A – wie heute:** Zeilen bleiben bis zur Kontolöschung. Kein Aufwand. Entfernte Titel bleiben unbegrenzt in Datenbank und Sicherungen.
- **B – physisch löschen nach N Tagen:** Eine Funktion löscht Zeilen mit `removed_at` älter als N Tage. Die Kaskade räumt zugehörige Verknüpfungen mit ab. Verspätete Wiederholungen kommen meist nach Sekunden bis Minuten. Ein offen gebliebener Tab kann ein Formular aber auch Stunden oder Tage später erneut senden. Ein N von 30 Tagen deckt das in aller Regel ab; das ist eine Annahme, keine Messung. Es lässt auch Raum für ein späteres Rückgängig innerhalb dieser Frist.
- **C – Inhalt sofort leeren, ID behalten:** Beim Entfernen wird der Titel durch einen festen Platzhalter ersetzt. Der CHECK verlangt 1–80 Zeichen, ein leerer Titel geht nicht. Der Schutz gegen Wiederholungen bleibt dauerhaft. Dafür müssen drei Mutationsfunktionen geändert werden (`mutate_task`, `mutate_calendar_event`, `mutate_goal_milestone`; `entity_links` hat keinen Titel), und ein Rückgängig ist ausgeschlossen.

Empfehlung: B mit N = 30 Tagen. Dieselbe Regel gilt für künftige Löschmarkierungen bei Geldbuchungen.

### V2 – Hinweise

- **A – wie heute:** unbegrenzt.
- **B – Frist:** gelesene Hinweise nach 90 Tagen löschen, ungelesene nach 365 Tagen.
- **C – Nutzer löscht selbst:** zusätzliche Aktion in `/account/notifications`.

Wichtig für B und C: Jede Quelle erzeugt höchstens einen Hinweis. Das sichern eindeutige Indizes, keine eigene Markierung (`20261012090000_notifications.sql:29-32`). Wird ein Hinweis gelöscht und die Quelle löst weiter aus, erzeugt das nächste „Hinweise prüfen“ ihn neu als ungelesen. Beispiele: eine weiterhin überfällige Aufgabe oder ein noch gespeicherter Wochenrückblick. Lösungen: nur löschen, wenn die Quelle nicht mehr auslöst, oder statt der Zeile nur den Kontext leeren.

Empfehlung: B, aber nur für Hinweise, deren Quelle nicht mehr auslöst. Hinweise zu Wochenrückblicken folgen dem Rückblick (Kaskade).

### V3 – Wochenrückblicke

- **A – wie heute:** unbegrenzt, nicht einzeln löschbar.
- **B – Frist:** automatisch nach 24 Monaten löschen.
- **C – einzeln löschen:** Aktion in `/account/review`, zusätzlich zu B oder ohne Frist.

Snapshots enthalten Summen in Cent, Ziel- und Budgetnamen und einzelne Titel. Das Löschen einer Aufgabe oder eines Budgets entfernt diese Angaben nicht aus älteren Snapshots.

Empfehlung: C und B mit 24 Monaten.

### V4 – Geldbuchungen, Fixkosten, Ziele, Einzahlungen

- Aktive Fachdaten erhalten keine automatische Frist. Nutzer erwarten sie, solange das Konto besteht. Sie verschwinden durch eigenes Löschen oder mit dem Konto.
- Fixkosten-Historie und stornierte Einzahlungen bleiben wie heute. Sie sind sichtbar und gehören zur Monatsrechnung.
- Ziele löschen oder archivieren ist eine Produktentscheidung. Die PRD verlangt es nicht (`docs/product/PRD.md:121-131`). Falls gewünscht: physisch löschen mit Kaskade auf Raten, Einzahlungen, Meilensteine, Verknüpfungen und Hinweise.

### V5 – Inaktive Konten und Beta-Ende

- **Inaktive Konten:** A keine Frist. B nach 24 Monaten ohne Anmeldung löschen, mit E-Mail-Warnung 30 Tage vorher. B braucht Mailversand und einen Job.
- **Beta-Ende:** Daten der Beta-Konten löschen, übernehmen oder die Nutzer wählen lassen. Das sollte vor dem Start der Beta feststehen und in den Datenschutzhinweisen stehen.

Empfehlung: inaktive Konten A für die Beta. Beta-Ende: Nutzer wählen lassen, ohne Antwort Löschung 30 Tage nach Ende.

### V6 – Kontolöschung ergänzen

- **Zeitpunkt:** sofort wie heute, oder eine Karenzzeit von 7 bis 14 Tagen mit Wiederherstellung. Empfehlung: sofort beibehalten. Es ist gebaut und passt zum Text der Oberfläche.
- **Hinweis auf Sicherungen:** Sobald V7 entschieden ist, den Text in `profile-screen.tsx` und `auth-screen.tsx` ergänzen, z. B. „Sicherungskopien werden nach spätestens X Tagen überschrieben.“
- **Anfragen außerhalb der App:** Kontaktweg festlegen. Erledigung durch einen dokumentierten Admin-Ablauf außerhalb des Normalbetriebs. Vorschlag: binnen 30 Tagen. Die DSGVO nennt für Antworten auf Betroffenenanfragen grundsätzlich einen Monat (Art. 12 Abs. 3). Die rechtliche Einordnung bleibt offen.
- **Nachweis erweitern:** Den Integrationstest um Auth-Sitzungen, Refresh-Tokens und Identitäten des gelöschten Nutzers ergänzen. Er läuft wie alle DB-Tests nur in CI.
- **Bestätigungs-E-Mail:** nicht empfohlen. Sie bräuchte die E-Mail-Adresse nach der Löschung.

### V7 – Sicherungen, abgestimmt auf RPO und RTO

| Option | Inhalt                                                                                               | Verlustfenster (RPO) | Bemerkung                                                                                                                                                                      |
| ------ | ---------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A      | Tägliche Sicherung des gewählten Supabase-Tarifs                                                     | bis 24 h             | Ob der gewählte Tarif tägliche Sicherungen enthält und wie lange sie aufbewahrt werden, ist hier nicht geprüft; vor der Entscheidung in der aktuellen Supabase-Doku nachlesen. |
| B      | A plus Point-in-Time-Recovery (Zusatzoption)                                                         | Minuten              | Zusatzkosten. Aufbewahrung je nach Option.                                                                                                                                     |
| C      | A plus eigene logische Sicherung (`pg_dump` wie in `scripts/test-restore.mjs`), verschlüsselt extern | bis 24 h             | Eigene Ablage, Schlüsselverwaltung und Restore-Probe nötig.                                                                                                                    |

Vorschlag für die Beta mit 10–30 Personen: A, RPO 24 h, RTO ein Arbeitstag, Aufbewahrung höchstens 30 Tage. Eine Löschung wirkt dann nach spätestens 30 Tagen auch in Sicherungen.

Regeln unabhängig von der Option:

- Einzelne Konten werden nicht aus Sicherungen entfernt. Sie laufen mit der Sicherung ab.
- Nach einem Restore werden Löschungen seit dem Sicherungszeitpunkt erneut ausgeführt. Dafür bietet sich eine Liste gelöschter Konto-IDs an (nur UUID, keine E-Mail), die so lange aufbewahrt wird wie die Sicherungen. Das ist selbst eine Speicherung und braucht eine Entscheidung. Alternative ohne dauerhafte Liste: vor dem Restore die Konto-IDs der laufenden Datenbank sichern und danach fehlende Konten löschen ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md)). Das geht nur, solange die laufende Datenbank lesbar ist.
- Der Restore-Ablauf in `docs/RECOVERY_RUNBOOK.md` wird um diesen Schritt ergänzt.

### V8 – Logs

- Nur technische Metadaten. Keine Tokens, Passwörter, Fragen, Finanzinhalte, Request-Bodies oder vollständigen URLs ([LOGS_SECRETS_LIMITS_STATUS.md](LOGS_SECRETS_LIMITS_STATUS.md)).
- Aufbewahrung je Anbieter feststellen und dokumentieren. Möglichst nicht länger als die Sicherungen, Vorschlag höchstens 30 Tage.
- Kein eigener Log-Export (Log-Drain) in der Beta.
- Prüfen, ob das Auth-Protokoll Einträge mit E-Mail-Adresse nach der Kontolöschung behält. Falls ja, eine Frist entscheiden.

### V9 – Auskunft und Datenexport (Art. 15 und 20)

- **A – manuell auf Anfrage:** Ein Admin exportiert die Daten eines Kontos. Für 10–30 Beta-Personen machbar. Braucht privilegierten Zugriff und einen dokumentierten Ablauf.
- **B – Export in der App:** „Meine Daten herunterladen“ als JSON aller 16 Tabellen, Geldbuchungen zusätzlich als CSV.

Hinweis zu B: Ein Export über die Nutzersitzung sieht wegen RLS keine Zeilen mit Löschmarkierung. Für eine vollständige Auskunft braucht es eine eng begrenzte Definer-Funktion, oder V1 bereinigt diese Zeilen ohnehin regelmäßig.

Empfehlung: A für die Beta, B vor einem breiteren Start.

### V10 – Ausführung der Jobs

V1, V2, V3 und V5 brauchen einen zeitgesteuerten Ablauf. Optionen:

- `pg_cron` in Supabase mit einer `security definer`-Funktion. Kein Schlüssel verlässt die Datenbank. Die Verfügbarkeit im gewählten Tarif ist zu prüfen.
- GitHub Actions mit Zeitplan oder Vercel Cron. Beide brauchen einen privilegierten Schlüssel außerhalb der Datenbank.

Empfehlung: `pg_cron`, falls verfügbar. Jede Bereinigungsfunktion bekommt einen Integrationstest. Der läuft nur in CI.

### V11 – Sonstiges

- CI-Artefakte: 7 Tage beibehalten. Erlaubt sind nur fiktive Daten.
- Home-Studie J05: Protokolle 30 Tage nach der Auswertung löschen, sofern die Beteiligten nichts anderes vereinbaren.
- Datenschutzhinweise: aus diesem Konzept, Region und Empfängern ableiten ([V1_STATUS.md](product/V1_STATUS.md), Zeile „Datenschutz und Löschung“).

## Teil 3: Entscheidungen für die Beta (25.12.2026)

Die Nummern verweisen auf [OPEN_DECISIONS.md](OPEN_DECISIONS.md).

- [x] Der Entwurf gilt als Grundlage; rechtliche Prüfung vor der ersten Einladung (7).
- [x] V1–V3, V10: keine automatischen Fristen und keine Bereinigungsjobs (12). Gelöschte Geldbuchungen sind seit B4 über `money_removals` gesperrt.
- [x] V4: Ziele löschen oder archivieren erst nach der Beta (21b).
- [x] V5: keine Frist für inaktive Konten (12); am Beta-Ende wählt jede Person, ohne Antwort Löschung nach 30 Tagen (13).
- [x] V6: Kontolöschung sofort; Anfragen außerhalb der App innerhalb von 30 Tagen (14).
- [x] V7: tägliche Sicherung von Supabase Pro, 7 Tage, RPO 24 Stunden, RTO ein Arbeitstag, keine externe Kopie (8). Löschungen nach einem Restore per ID-Abgleich (01.12.2026).
- [x] V8: keine Weiterleitung von Protokollen (12).
- [x] V9: Auskunft und Export von Hand (14).
- [x] V11: J05-Protokolle 30 Tage nach der Auswertung löschen (16).
- [x] Push von `claude/v1-restarbeiten-20261128` freigegeben (28.11.2026); Integrations- und Auth-Browsertests der Kontolöschung bestanden in CI.

Für die Beta sind keine Fristen zu programmieren. Offen bleiben die Sicherungsfrist im Text der Löschkarte, sobald Sicherungen laufen, und die geprüften Datenschutzhinweise.
