# LifeOS – Entwurf: produktiver Wiederanlauf und Rückfall

Stand: 28.11.2026, Branch `claude/v1-restarbeiten-20261128`. **Entwurf, bis auf den App-Rückfall (30.12.2026, Testumgebung) nicht erprobt.** Es gibt noch keine Produktionsumgebung und kein Backupziel, seit dem 26.12.2026 aber eine Testumgebung nur für fiktive Daten ([DEVELOPMENT.md](DEVELOPMENT.md):156, [BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):54). Außer dem App-Rückfall wurde kein Schritt dieses Dokuments gegen Vercel oder Supabase Cloud ausgeführt, keiner gegen echte Daten. Grundlage sind der lokale [Wiederanlaufleitfaden](RECOVERY_RUNBOOK.md), die [logische Restore-Probe](BACKUP_RESTORE_STATUS.md), die [Auth-Wiederherstellung](AUTH_RECOVERY_ACCEPTANCE.md) und die bisherige Praxis in `supabase/migrations`. Keine Produktions- oder Beta-Freigabe.

Kennzeichnung:

- **[Konto]**: braucht ein Hosting-Konto bzw. Zugang zu Vercel oder Supabase Cloud.
- **[Entscheidung]**: Grundsatz festgelegt in [OPEN_DECISIONS.md](OPEN_DECISIONS.md) (25.12.2026). Freigaben im einzelnen Vorfall bleiben beim Projektinhaber.
- **[Anbieter prüfen]**: Anbieterverhalten nach allgemeiner Dokumentation. In diesem Repository nicht nachgewiesen. Vor Verwendung in der aktuellen Anbieterdokumentation und am eigenen Projekt prüfen.

## Ausgangslage

| Bereich       | Stand 28.11.2026                                                                                                                                                                                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting       | Vorgesehen: Vercel für die App, Supabase Cloud für Auth und Datenbank ([SYSTEM.md](architecture/SYSTEM.md):121). Nur die Testumgebung vom 26.12.2026 ([DEPLOYMENT.md](DEPLOYMENT.md#testumgebung-vom-26122026)); für die Produktion ist nichts eingerichtet. **[Konto]**                           |
| Codebasis     | Seit dem 25.12.2026 ist der gesamte Stand (PRs #1–#50) in `main` integriert. `main` ist der Produktionsstand (Entscheidung 17).                                                                                                                                                                    |
| Schema        | 22 Migrationen, zuletzt `20261229180000_planned_rate_correction.sql` (Stand 29.12.2026). Datenbanktests und Restore-Proben mit allen 22 bestanden in CI ([52618659625](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52618659625)).                                                       |
| Erprobt       | Mit fiktiven Daten in isolierten lokalen bzw. CI-Containern, siehe „Prüfungen“. In der Testumgebung der App-Rückfall, siehe [App-Rückfall](#app-rückfall).                                                                                                                                                                                                                |
| Nicht erprobt | App-Rückfall in einer Produktionsumgebung; Backup und Restore in einer Cloud-Umgebung; Wiederanlaufzeit; Verlustfenster; Restore aus einer externen Sicherung. Deploy, App-Rückfall und Auth-Einstellungen sind bisher nur in der [Testumgebung](DEPLOYMENT.md#testumgebung-vom-26122026) erprobt. |

## Wer entscheidet

LifeOS hat derzeit einen Betreiber: den Projektinhaber. Er ist allein zuständig (Entscheidung 6); Support- und Störungsablauf stehen als Entwurf in [BETA_OPERATIONS_DRAFT.md](BETA_OPERATIONS_DRAFT.md).

| Schritt                                             | Entscheidet                                                                    | Ausführung                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------- |
| Störung feststellen und einordnen (Fall A–E)        | Projektinhaber                                                                 | Agent darf lesen, einordnen und vorschlagen |
| App auf früheren Deploy zurücksetzen                | Projektinhaber                                                                 | Person mit Vercel-Zugang **[Konto]**        |
| Migration in Produktion anwenden, Vorwärtskorrektur | Projektinhaber, erst nach grünem CI-Lauf desselben Commits                     | Person mit Supabase-Zugang **[Konto]**      |
| Datenbank zurückspielen                             | Ausschließlich Projektinhaber, ausdrücklich je Vorfall                         | Person mit Supabase-Zugang **[Konto]**      |
| Nutzer informieren, Datenpanne melden               | Projektinhaber; Ablauf in [BETA_OPERATIONS_DRAFT.md](BETA_OPERATIONS_DRAFT.md) | Projektinhaber                              |

Agenten führen ohne ausdrückliche Freigabe keinen schreibenden Produktionsschritt aus: kein Restore, kein Reset, kein `supabase migration repair`, keine Löschung, kein Wechsel von Schlüsseln oder Secrets. Das erweitert die lokalen Regeln in [RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):34–38 (kein `migration repair`, keine Rückwärtsmigration, kein Reset echter Daten, keine manuelle Historienänderung) um Löschungen und den Wechsel von Schlüsseln oder Secrets.

## Schema-Kompatibilität (Expand/Contract)

Ein App-Rückfall ist nur sicher, wenn der alte Code mit dem vorhandenen Schema läuft ([RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):38). Beim App-Rückfall bleibt das Schema, wie es ist. Daraus folgen Regeln für jede Migration ab dem ersten produktiven Deploy:

1. **Zwischen zwei Deploys nur additiv (Expand).** Erlaubt sind neue Tabellen, neue Spalten mit Default oder ohne Pflicht, neue Funktionen, Indizes, Policies und Grants. Die zuletzt deployte App-Version muss danach unverändert weiterlaufen.
2. **Entfernen erst später (Contract).** Spalten, Tabellen, Funktionen, Parameter oder erlaubte CHECK-Werte, die die vorherige App-Version nutzt, frühestens im übernächsten Deploy entfernen. Voraussetzung: Kein Rückfallziel nutzt sie noch. Umbenennen zählt als Hinzufügen plus späteres Entfernen.
3. **Funktionssignaturen stabil halten.** Die App ruft Datenbankfunktionen per RPC auf, z. B. `read_money_month` in `src/server/money.ts:27`. Neue Parameter oder geänderte Bedeutung als neue Funktion mit eigenem Namen. Die alte Signatur bleibt bis zum Contract unverändert. Keine Überladung mit Default-Parametern, weil Aufrufe mit den alten Argumenten sonst mehrdeutig werden. JSON-Antworten dürfen neue Felder erhalten: Die Leseschemas verwenden `z.object` und verwerfen unbekannte Felder (`src/domain/transactions.ts:86`). Entfernte, umbenannte oder anders typisierte Felder brechen dagegen die Validierung der älteren App (`src/server/money.ts:33`, `src/server/calendar.ts:18`).
4. **Neue Pflichtregeln nur, wenn alte Schreibpfade sie erfüllen.** Neue Pflichtspalten, CHECK-Constraints oder Pflichtschritte in Funktionen brechen sonst die vorherige App. Beispiel aus der Historie: `20261011090000_onboarding_tasks.sql:7–9` und `:48` verlangen einen Aufgabenschritt vor dem Abschluss der Einrichtung. Eine App ohne diesen Schritt kann offene Einrichtungen gegen das neue Schema nicht mehr abschließen. Lokal war das unkritisch, weil App und Schema gemeinsam wechselten. In Produktion wäre ein Rückfall hinter diese Migration nur mit dieser Einschränkung möglich.
5. **Rechte gehören zur Migration.** Jede neue Tabelle braucht ausdrückliche Grants, aktivierte RLS und Policies ([SYSTEM.md](architecture/SYSTEM.md):76). Im Cloud-Projekt muss die automatische API-Freigabe neuer Tabellen wie lokal abgeschaltet sein (`supabase/config.toml:11`). **[Konto]**
6. **Historie nicht umschreiben.** Angewendete Migrationen bleiben unverändert. Fehler werden mit einer zusätzlichen, geprüften Vorwärtskorrektur behoben. Keine Rückwärtsmigration, kein `migration repair`, kein manuelles Setzen der Historie ([RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):34–37).
7. **Reihenfolge.** Beim Deploy zuerst die Migration, danach die App. Beim Rückfall zuerst die App; das Schema bleibt.
8. **Transaktionsgrenzen beachten.** Vier Migrationen setzen eigene `begin`/`commit`: `20261011090000_onboarding_tasks.sql:3`, `20261011130000_weekly_reviews.sql:1`, `20261012090000_notifications.sql:1`, `20261201120000_time_zone_allowlist.sql:5`. Die CLI-Probe prüft explizite Transaktionsgrenzen nicht ([RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):81). Nach einem Fehler deshalb den tatsächlichen Stand lesen und nicht aus der Fehlermeldung schließen.

Einordnung der ersten 21 Migrationen (Stand 25.12.2026): überwiegend additiv. Dazu kommen gelockerte Pflichtfelder (`drop not null`, z. B. `20260921120000_money_transactions.sql:2–5`), ersetzte CHECK-Constraints (`20260921120000_money_transactions.sql:6`, `20260930190000_goal_plan_links.sql:5`) und dreizehn `create or replace function` mit gleicher Signatur, davon viermal `read_money_month`, zuletzt in `20261225090000_fixed_cost_removal.sql`. Außerdem neue CHECK-Constraints auf bestehenden Tabellen (`20260921120000_money_transactions.sql:10`, `20260921150000_fixed_costs_and_budgets.sql:7`, `20260927120000_personal_goals.sql:7`, `20261011090000_onboarding_tasks.sql:7–9`), drei Datenänderungen (`20260926160000_savings_goals.sql:35`, `20261011090000_onboarding_tasks.sql:6`, `20261201120000_time_zone_allowlist.sql:102–115`) und der Pflichtschritt aus Regel 4. Die Kontolöschung ist rein additiv. Die 22. (`20261229180000_planned_rate_correction.sql`) ersetzt nur `mutate_goal` mit gleicher Signatur; ein älterer App-Stand läuft damit weiter. Diese Einordnung ist eine Leseprüfung, kein Test eines Rückfalls auf alte Commits. Für den ersten produktiven Deploy spielt die Historie keine Rolle; die Regeln gelten ab dann.

## App-Rückfall

Ziel: den letzten funktionierenden Produktionsstand wieder ausliefern, ohne die Datenbank anzufassen.

Voraussetzungen:

- Rückfallziel ist ein bekanntes, zuvor produktives Deployment mit grünem CI-Lauf seines Commits.
- Alle seitdem angewendeten Migrationen sind nach den obigen Regeln additiv. Sonst zuerst klären, welche Funktionen eingeschränkt wären (Regel 4), und bewusst entscheiden. **[Entscheidung]**

Ablauf **[Konto]**:

1. Zeitpunkt, aktuelles Deployment, Rückfallziel und letzte angewendete Migration notieren. Keine Finanzinhalte, Cookies, Schlüssel oder Verbindungsadressen mit Passwort übernehmen ([RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):7).
2. Früheres Produktions-Deployment wieder zur Produktion machen (bei Vercel „Instant Rollback“ bzw. erneutes Promoten). Welche früheren Deployments zurückholbar sind, hängt vom Tarif ab: Im kostenlosen Tarif ist es laut Vercel nur das unmittelbar vorige Produktions-Deployment, ab Pro jedes frühere. Nach einem Rückfall ordnet Vercel neue Deployments der Adresse nicht mehr von selbst zu, bis ein Deployment ausdrücklich befördert wird („Promote“).
3. Umgebungsvariablen beachten: `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` werden beim Build eingebunden ([SYSTEM.md](architecture/SYSTEM.md):80). Ein altes Deployment verwendet die Werte seines Builds. Wurden Supabase-Projekt oder Publishable Key seitdem gewechselt, ist ein neuer Build des alten Commits nötig. Ob serverseitige Variablen wie `OPENAI_API_KEY` beim Zurückholen neu gelesen werden, ist offen. **[Anbieter prüfen]**
4. Alternative ohne Anbieterfunktion: Revert-Commit auf dem Produktionsbranch, vollständige CI abwarten, neu deployen. Langsamer, aber in Git nachvollziehbar. Welcher Weg gilt, hängt von der Branch-Strategie ab. **[Entscheidung]**
5. Prüfen wie unter „Nach dem Eingriff in Produktion“.
6. Ursache auf einem Arbeitsbranch beheben. Wiederaufnahme nur über einen normalen PR mit grüner CI. Den neuen Build danach ausdrücklich befördern („Promote“): Von selbst geht er nach einem Rückfall nicht online. Zum Schluss an der öffentlichen Adresse prüfen, welcher Stand antwortet.

**Probe in der Testumgebung am 30.12.2026**, kostenloser Tarif, nur fiktive Daten: Rückfall vom siebten auf das sechste Deployment (`69b65db` → `5298de3`) und danach wieder vor, beides ohne neuen Build. Gemessen mit einer Anfrage je Sekunde an die Anmeldeseite.

- Zurück: Unter zehn Sekunden nach dem Auftrag antwortete zum ersten Mal das alte Deployment, rund fünf Sekunden lang abwechselnd mit dem neuen, danach nur noch das alte.
- Vor: ebenfalls unter zehn Sekunden, ohne Wechselphase.
- Keine der 238 Anfragen schlug fehl. Mit dem alten Stand gelangen die Anmeldung eines erfundenen Kontos und das Lesen von Home, Money, Aufgaben, Kalender, Zielen und Wochenrückblick, ohne Serverfehler und mit denselben Beträgen.
- Zweite Probe am selben Tag, der Ernstfall mit Korrektur: wieder auf das sechste Deployment zurück, dann einen neuen Commit (`1bf3458`) gebaut. Der Build war nach 23 Sekunden fertig, die Adresse blieb aber über eine Minute lang beim alten Stand, bis der neue Build ausdrücklich befördert wurde. Danach antwortete er innerhalb von rund 15 Sekunden. Auch hier schlug keine der 416 Anfragen fehl.
- Grenzen: Zwischen den Deployments lag keine Migration, und mit dem alten Stand wurde nur gelesen. Ein Rückfall über eine Migration hinweg, geänderte Umgebungsvariablen und ein Rückfall unter Last sind nicht geprobt.
- Die Abfrage möglicher Rückfallziele verweigerte der genutzte Zugang. Die Kennung des vorigen Deployments deshalb bei jedem Deploy notieren.

## Fehlgeschlagene Migration in Produktion

Gilt zusätzlich zu [RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):34–38.

1. Weitere Migrationen und Deploys anhalten. Die App bleibt auf dem bisherigen Stand.
2. Tatsächlichen Stand nur lesend prüfen: `supabase_migrations.schema_migrations` und die betroffenen Objekte. **[Konto]**
3. Fehler mit fiktiven Daten reproduzieren, lokal bzw. in CI (`pnpm test:migrations`, `pnpm test:migrations:cli`).
4. Vorwärtskorrektur als neue Migration, vollständiger CI-Lauf, Anwendung erst nach Freigabe. **[Entscheidung]**
5. Nur bei beschädigten Daten: „Datenbank zurückspielen“.

Migrationen in Produktion spielt der Projektinhaber von Hand ein, per Supabase-CLI mit verknüpftem Projekt und erst nach grüner CI desselben Commits (Entscheidung 17). Ein eigener CI-Job mit Secrets ist nicht vorgesehen. Der bestehende Workflow hat nur `contents: read`, keine Secrets und keine Deployments (`.github/workflows/ci.yml:8–9`). **[Entscheidung]** **[Konto]**

## Datenbank zurückspielen

Ein Restore ist der letzte Schritt. Er verwirft alle Änderungen nach dem Sicherungszeitpunkt, auch neue Registrierungen, Passwortwechsel und Kontolöschungen. Vor jedem Restore klären und festhalten: Umfang, Ziel (gleiches oder neues Projekt), Sicherungszeitpunkt und damit Verlustfenster, Auth- und Schlüsselzustand ([RECOVERY_RUNBOOK.md](RECOVERY_RUNBOOK.md):38). **[Entscheidung]**

| Option                                             | Zeitpunkt                                                         | Wirkung                                                                          | Auth                                                                                                                                                                                                                                                                                                                                                                                  | Im Repo erprobt                                                                                                                                                                                                                       | Voraussetzung                                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Anbieter-Backup (Supabase)                         | Sicherungszeitpunkt, typischerweise täglich **[Anbieter prüfen]** | Ersetzt die Projektdaten; Ausfallzeit während des Restores **[Anbieter prüfen]** | `auth`-Schema enthalten; Schlüssel und Konfiguration bleiben im selben Projekt **[Anbieter prüfen]**                                                                                                                                                                                                                                                                                  | Nein                                                                                                                                                                                                                                  | Passender Tarif **[Konto]** **[Entscheidung]**                                                |
| Point-in-Time-Recovery (Supabase-Erweiterung)      | Beliebig im Aufbewahrungsfenster **[Anbieter prüfen]**            | Wie Anbieter-Backup                                                              | Wie Anbieter-Backup                                                                                                                                                                                                                                                                                                                                                                   | Nein                                                                                                                                                                                                                                  | Zusatzkosten **[Entscheidung]**                                                               |
| Restore in ein neues Projekt, falls angeboten      | Wie oben                                                          | Bisherige Produktion bleibt bis zum Umschalten unberührt                         | Neuer Signierschlüssel: Zugriffstokens der Quelle scheitern (lokal belegt). Refresh-Tokens kommen mit dem `auth`-Schema zurück und erneuern ihre Sitzung (in der Restore-Probe mit eigenem Zielschlüssel beobachtet, CI 46940808856, 02.12.2026); deshalb nach jedem Restore alle Sitzungen beenden (Abschnitt „Sitzungen nach einem Restore beenden“). Auth-Konfiguration neu setzen | Nein; Schlüsselwechsel nur lokal belegt                                                                                                                                                                                               | Neuer App-Build mit neuen Variablen **[Konto]**                                               |
| Eigene logische Sicherung (`pg_dump`/`pg_restore`) | Zeitpunkt des Dumps                                               | Restore in eine leere Datenbank                                                  | Schemas `public`, `auth`, `supabase_migrations`; keine globalen Rollen                                                                                                                                                                                                                                                                                                                | Ja, mit fiktiven Daten in lokalen bzw. CI-Containern; mit 18 Migrationen am 28.11.2026 in CI bestanden. Stand vom 01.12.2026 (20 Migrationen, Schreibwege nach Restore): in CI 46940808856 (02.12.2026) bestanden (siehe „Prüfungen“) | Externe verschlüsselte Ablage, Zeitplan, privilegierter Zugang **[Konto]** **[Entscheidung]** |

Anbieterdokumentation zu Sicherungen und PITR: [Supabase Backups](https://supabase.com/docs/guides/platform/backups). Für diesen Entwurf nicht abgerufen; Tarifumfang, Aufbewahrung und Restore-Verhalten vor der Entscheidung dort nachlesen.

Die eigene logische Sicherung entspricht den Proben im Repository: `pg_dump --format=custom` der Schemas `public`, `auth` und `supabase_migrations`, eine leere Zieldatenbank aus `template0` mit erhaltenem Standard-Public-Schema, Ausschluss nur des doppelten `CREATE SCHEMA`-Eintrags und `pg_restore --exit-on-error --single-transaction` ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md):70). Danach werden Zeilen, Definitionen, RLS, Grants, Eigentümer und ACLs verglichen. Grenzen: Globale Rollen und Rollenpasswörter sind nicht enthalten ([BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):50); in Supabase Cloud verwaltet sie der Anbieter (Abschnitt „Auth nach einem Restore“). Der Ablauf ist kein Nachweis für einen Standarddump der Supabase-CLI (ebd.:26). Ob die Zielvorbereitung in einer verwalteten Cloud-Datenbank so möglich ist, ist offen. **[Anbieter prüfen]** Storage-Objekte nutzt V1 nicht (ebd.:53).

Für die Beta entschieden (8): tägliche Anbieter-Backups, kein PITR, keine eigene externe Kopie. Eine eigene logische Sicherung schützt vor einem breiteren Start zusätzlich gegen Kontoverlust oder Anbieterausfall, braucht aber Ablage, Schlüsselverwaltung und Zeitplan. **[Entscheidung]**

Die Daten eines einzelnen Kontos gezielt zurückzuholen, ist weder vorgesehen noch erprobt. Ohne eigene Probe nicht durchführen.

## Auth nach einem Restore

- **Passwörter und Bestätigungsstatus** liegen im `auth`-Schema und kommen mit zurück. Lokal belegt: Anmeldung mit den ursprünglichen Zugangsdaten nach Restore in einen unabhängigen Cluster, auch im Browser ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md):76, [RECOVERY_BROWSER_STATUS.md](RECOVERY_BROWSER_STATUS.md)).
- **Sitzungen und Refresh-Tokens** vom Sicherungszeitpunkt kommen ebenfalls zurück. Ohne weiteren Schritt erneuert ein Refresh-Token aus der Sicherung seine Sitzung (beobachtet in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856), 02.12.2026), auch wenn der Nutzer sie nach dem Sicherungszeitpunkt beendet hatte, etwa durch Abmeldung oder Passwortwechsel ([RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md):20). Entschieden am 01.12.2026: Nach jedem Restore werden alle Sitzungen beendet (Abschnitt „Sitzungen nach einem Restore beenden“). Ein Schlüsselwechsel beendet keine Sitzungen (Abschnitt „Signierschlüssel wechseln“).
- **Signierschlüssel** gehören zur Projektkonfiguration, nicht zum Dump. Im selben Projekt bleiben sie erhalten **[Anbieter prüfen]**. Bereits ausgegebene Zugriffstokens können dann bis zu ihrem Ablauf gültig bleiben, lokal 3600 Sekunden (`supabase/config.toml:40`, [RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md):22). In einem neuen Projekt gilt ein anderer Schlüssel. Lokal belegt: Zugriffstokens der Quelle scheitern dann an Auth und Data API ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md):76). Alte Refresh-Tokens erneuern ihre Sitzung dort weiter, bis die Sitzungen beendet sind (beobachtet in CI 46940808856, 02.12.2026).
- **Globale Rollen** sind nicht Teil der logischen Sicherung. Entschieden am 01.12.2026: In Supabase Cloud verwaltet der Anbieter die Standardrollen. LifeOS legt keine eigenen Rollen an; keine Migration enthält `create role`. `pnpm test:auth:restore` stellt in einen Cluster mit frischer Rollenbasis aus dem Image wieder her und vergleicht Fähigkeiten und Mitgliedschaften der Rollen mit der Quelle (`tests/recovery/cluster-roles.sql`). Rollenpasswörter werden bewusst nicht übernommen. Eigene Rollen behandelt die Supabase-Anleitung getrennt ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md):38). **[Anbieter prüfen]**
- **Storage, Realtime und Neustart des ganzen Projekts:** V1 nutzt weder Storage noch Realtime noch Edge Functions (`supabase/config.toml:68–78`). Entschieden am 01.12.2026: Diese Teile und der Neustart eines vollständigen Supabase-Projekts gehören zum Anbieter-Restore und zur späteren Staging-Erprobung (Abschnitt „Nächste Erprobung“). Ein Neustart der Datenbank ist in den lokalen Proben nicht prüfbar, weil ihre Daten in einem flüchtigen RAM-Dateisystem liegen ([BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):36). **[Anbieter prüfen]**
- **Auth-Konfiguration** liegt nicht in der Datenbank; `supabase/config.toml` gilt nur lokal (`:1`). Bei einem neuen Projekt alle Werte aus [DEPLOYMENT.md](DEPLOYMENT.md#4-auth-einstellen), Schritte 4 und 5, neu setzen und prüfen; die Data API aus Schritt 2 möglichst schon vor dem Restore, weil der Schalter nur auf danach angelegte Objekte wirkt. Zu den Auth-Werten gehören: Registrierung **aus** (Entscheidung 1; das Prüfskript meldet eine offene Registrierung nur als `HINWEIS`), anonyme Anmeldung und alle externen Anbieter aus, Höchstdauer je Sitzung 30 Tage (Entscheidung 10), Site-URL und Redirect-URLs (`:38–39`, lokal nur `127.0.0.1`), Refresh-Rotation und Reuse-Intervall (`:41–42`), Passwortlänge 12 (`:45`), E-Mail-Bestätigung (`:50`), sichere Passwortänderung (`:51`), OTP-Länge und -Gültigkeit (`:53–54`), deutsche Mailvorlagen (`:60–66`) und produktiver SMTP-Versand. **[Konto]** Aus Sicherheitsgründen, nicht nur wegen der Sprache: Die Vorlagen „Confirm signup“, „Reset password“ und „Magic link“ enthalten nur den Code `{{ .Token }}` und keinen Link `{{ .ConfirmationURL }}`. Ein Klick auf diesen Link bestätigt ein Konto ohne Schritt in der App; ein Passwort aus einer fremden Vorab-Registrierung bliebe dann gültig ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), B1).
- **Kontolöschungen nach dem Sicherungszeitpunkt** werden rückgängig gemacht: Das Konto und alle Daten, die `delete_own_account` per Kaskade entfernt hatte (`supabase/migrations/20261128090000_account_deletion.sql`), sind wieder da. LifeOS führt kein Löschprotokoll. Entschieden am 01.12.2026: Abgleich der Konto-IDs vor und nach dem Restore, ohne eigene Tabelle und ohne Migration (Abschnitt „Kontolöschungen nach dem Sicherungszeitpunkt wiederholen“). Dass `delete_own_account()` auf einem zurückgespielten Schema alle Zeilen des Kontos entfernt, prüft `pnpm test:restore` (in CI 46940808856 am 02.12.2026 bestanden). Wie lange Sicherungen gelöschte Konten enthalten dürfen, gehört weiter zum Aufbewahrungs- und Löschkonzept ([V1_STATUS.md](product/V1_STATUS.md), Zeile „Datenschutz und Löschung“). **[Entscheidung]**

## Signierschlüssel wechseln

Festgelegt am 01.12.2026; in Supabase Cloud nicht erprobt. **[Konto]**

Ein Schlüsselwechsel beendet keine Sitzung. Er macht nur Zugriffstokens ungültig, die mit dem entfernten Schlüssel signiert sind. Refresh-Tokens sind Datenbankzeilen ohne Signatur; mit ihnen holt sich jede Sitzung ein neues Zugriffstoken. Für einen harten HS256-Wechsel prüft das `pnpm test:auth:restore`; in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) bestanden ([RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md), Nachtrag 01.12.2026).

Im Cloud-Projekt als Signierschlüssel ECC P-256 (ES256) verwenden, wie die lokale Supabase CLI. Weitere Werte zum Bestätigen: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), Abschnitt „Sitzungen, Tokenablauf und Signierschlüssel“.

- **Geplanter Wechsel:**
  1. Neuen Schlüssel als Standby anlegen.
  2. Rotieren: Der neue Schlüssel signiert, der alte prüft weiter.
  3. Mindestens `jwt_expiry` plus 20 Minuten warten, also mindestens 80 Minuten. Bis dahin sind alle mit dem alten Schlüssel signierten Zugriffstokens abgelaufen, und die JWKS-Caches (Supabase-Edge und zehn Minuten in `@supabase/auth-js` im Proxy) kennen den neuen Schlüssel.
  4. Den alten Schlüssel widerrufen.
- **Verdacht auf ein Schlüsselleck:** Der aktive Schlüssel lässt sich nicht direkt widerrufen. Deshalb Schritte 1 und 2 sofort (Standby-Schlüssel anlegen und wechseln), dann Schritt 4 (alten Schlüssel widerrufen) ohne Wartezeit. Bis der Widerruf überall wirkt, kann ein Angreifer mit dem geleakten Schlüssel für jeden Nutzer Zugriffstokens ausstellen, die die Data API annimmt. Angemeldete Nutzer erhalten über ihre weiter gültigen Refresh-Tokens neue Zugriffstokens. Bis die Caches den Widerruf kennen, prüft der Proxy alte Tokens noch als gültig; die Autorisierung der App läuft über `getUser()` bei Auth und ist davon nicht betroffen.
- **Verdacht auf gestohlene Sitzungen:** Ein Schlüsselwechsel hilft nicht, weil Refresh-Tokens ihn überstehen. Die Sitzungen ausdrücklich beenden, wie nach einem Restore (Abschnitt „Sitzungen nach einem Restore beenden“); nur die Sitzungen einzelner Konten zu beenden, ist nicht erprobt. Kopierte Zugriffstokens lesen an der Data API danach noch bis zu ihrem Ablauf, höchstens `jwt_expiry`.

## Sitzungen nach einem Restore beenden

Entschieden am 01.12.2026; in Supabase Cloud nicht erprobt. **[Konto]**

Ein Restore bringt `auth.sessions` und `auth.refresh_tokens` vom Sicherungszeitpunkt zurück. Ohne weiteren Schritt leben damit auch Sitzungen wieder auf, die Nutzer nach der Sicherung beendet hatten, etwa durch Abmeldung oder Passwortwechsel. Deshalb werden nach jedem Restore alle Sitzungen beendet. Jeder Nutzer meldet sich danach einmal neu an.

1. Direkt nach dem Restore und vor dem Wiederöffnen der App `tests/recovery/end-restored-sessions.sql` als Rolle `postgres` ausführen, in Supabase Cloud im SQL-Editor. Das Skript löscht in einer Transaktion alle Zeilen aus `auth.refresh_tokens` und `auth.sessions`.
2. Prüfen: `select count(*) from auth.sessions;` und `select count(*) from auth.refresh_tokens;` ergeben beide 0.
3. Vor dem ersten Einsatz beim Anbieter bestätigen lassen, dass Supabase Cloud dieses direkte Löschen als `postgres` erlaubt und dass Auth danach normal weiterläuft. **[Anbieter prüfen]**

Grenze: Bereits ausgegebene Zugriffstokens bleiben an der Data API bis zu ihrem Ablauf gültig, höchstens `jwt_expiry` (lokal 3600 Sekunden, `supabase/config.toml:40`). Die App autorisiert über `getUser()` bei Auth und lehnt deshalb Tokens gelöschter Sitzungen ab ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md), Abschnitt „Sitzungen, Tokenablauf und Signierschlüssel“). Wer auch die Data API sofort sperren will, wechselt zusätzlich den Signierschlüssel wie bei einem Schlüsselleck (Abschnitt oben).

Nachweis, in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) bestanden: `pnpm test:auth:restore` führt den Schritt im unabhängigen Restore-Ziel aus, bevor sich jemand neu anmeldet (`scripts/recovery-restored-sessions.mjs`; dieselbe Phase läuft in `test:recovery:browser` und `test:recovery:money`). Vorher erneuert das Refresh-Token aus der Sicherung seine Sitzung und sieht über die Data API nur das eigene Profil. Danach müssen das Refresh-Token von Konto 2 aus der Sicherung und das eben erneuerte Token von Konto 1 mit HTTP 400 scheitern (`refresh_token_not_found` oder `session_not_found`), beide Tabellen sind leer, und neue Anmeldungen funktionieren. CI 46940808856 beobachtete genau das: Ein Refresh-Token aus der Sicherung erneuert seine Sitzung im Ziel, bis der Schritt alle Sitzungen beendet; danach scheitern beide geprüften Tokens, und keine Sitzung bleibt. Lokal bestanden: `tests/tooling/recovery-restored-sessions.test.mjs` prüft Reihenfolge, Rolle `postgres` und die Abbruchgründe mit einem simulierten Auth-Dienst.

## Kontolöschungen nach dem Sicherungszeitpunkt wiederholen

Entschieden am 01.12.2026; nicht erprobt, kein Test für den Löschschritt. **[Konto]**

Ein Restore holt Konten zurück, die nach dem Sicherungszeitpunkt gelöscht wurden. Ablauf über Konto-IDs, ohne eigene Tabelle und ohne Migration:

1. Vor dem Restore aus der laufenden Datenbank nur die Konto-IDs sichern: `select id from auth.users order by id;`. Keine E-Mail-Adressen oder Inhalte. Die Liste ist personenbezogen; sie nur bis zum Abschluss von Schritt 5 aufbewahren und dann löschen.
2. Restore ausführen und alle Sitzungen beenden (Abschnitt oben).
3. Die IDs der wiederhergestellten Datenbank lesen. Konten, deren ID in der gesicherten Liste fehlt, wurden nach dem Sicherungszeitpunkt gelöscht.
4. Genau diese Konten als `postgres` löschen: `delete from auth.users where id in (…)` mit der geprüften ID-Liste. Die Kaskade entfernt alle Anwendungsdaten wie bei `delete_own_account()`. **[Anbieter prüfen]**
5. Prüfen: Für jede dieser IDs gibt es keine Zeile mehr in `auth.users` und in den Anwendungstabellen. Nur Zeilenzahlen lesen, keine Inhalte.

Grenzen: Ohne lesbare laufende Datenbank geht das nicht. Konten, die erst nach dem Sicherungszeitpunkt angelegt wurden, fehlen nach dem Restore ganz; ihre Nutzer müssen sich neu registrieren. Dass die Kaskade auf einem zurückgespielten Schema vollständig ist, prüft `pnpm test:restore` mit `delete_own_account()` (`tests/recovery/verify-writes.sql`; in CI 46940808856 am 02.12.2026 bestanden). Den Löschschritt mit der ID-Liste selbst prüft kein Test.

## Reihenfolge im Störfall

1. **Festhalten:** Zeitpunkt, Deployment, Commit, letzte angewendete Migration, betroffene Funktion. Keine sensiblen Inhalte.
2. **Einordnen:**
   - A: App-Fehler ohne Schemaänderung → App-Rückfall.
   - B: App-Fehler nach additiver Migration → App-Rückfall, Schema bleibt.
   - C: Migration fehlgeschlagen → „Fehlgeschlagene Migration“; kein Restore als erster Schritt.
   - D: Daten beschädigt oder verloren → Schreibzugriffe begrenzen, dann Restore-Entscheidung.
   - E: Ausfall beim Anbieter → Anbieterstatus verfolgen, Nutzer informieren, kein Restore.
3. **Bei D Schreibzugriffe begrenzen.** LifeOS hat keinen Wartungsmodus. Im Notfall wird die ganze App gestoppt (Entscheidung 17); der genaue Schritt bei Vercel: **[Anbieter prüfen]**
4. **Bei D vorbereiten:** Konto-IDs sichern (Abschnitt „Kontolöschungen nach dem Sicherungszeitpunkt wiederholen“), Restore-Option und Zeitpunkt wählen, Freigabe einholen. **[Entscheidung]**
5. **Restore ausführen, sofort alle Sitzungen beenden und danach die Kontolöschungen wiederholen** (Abschnitte „Sitzungen nach einem Restore beenden“ und „Kontolöschungen nach dem Sicherungszeitpunkt wiederholen“). Die App bleibt gestoppt und wird frühestens für die Prüfung in Schritt 8 wieder geöffnet. **[Konto]**
6. **Migrationsstand abgleichen:** Die wiederhergestellte Historie muss zur deployten App passen. Ist sie älter, die fehlenden Migrationen nach Freigabe vorwärts anwenden oder die App auf einen passenden Stand zurücksetzen.
7. **Bei neuem Projekt:** Auth-Konfiguration setzen, Variablen in Vercel ändern, App neu bauen ([SYSTEM.md](architecture/SYSTEM.md):80). **[Konto]**
8. **Prüfen** wie unten.
9. **Nachbereiten:** Betroffene Nutzer über verlorene Änderungen informieren, Vorfall ohne sensible Inhalte dokumentieren, fehlende Probe ergänzen.

## Prüfungen

### Vor jedem produktiven Schritt (CI, fiktive Daten)

Der Commit, der deployt oder zurückgeholt wird, braucht einen grünen vollständigen Lauf von `.github/workflows/ci.yml`. Für Wiederanlauf und Rückfall relevant:

| Befehl                                            | ci.yml | Prüft                                                                                                                                   |
| ------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:integration`                           | :60    | RLS, Rechte, Eigentümergrenzen, Funktionskatalog                                                                                        |
| `pnpm test:restore`                               | :61–64 | Logische Sicherung und Restore aller Anwendungstabellen samt Rechten; Schreibwege und Kontolöschung am Ziel; Gegenproben des Vergleichs |
| `pnpm test:migrations`                            | :65–66 | Upgrade mit drei fiktiven Altkonten                                                                                                     |
| `pnpm test:migrations:cli`                        | :67–68 | Supabase-CLI-Ablauf mit kontrolliertem Fehler und erneutem Lauf                                                                         |
| `pnpm test:auth:source`, `pnpm test:auth:restore` | :69–77 | Auth-Restore in einen unabhängigen Cluster, Data API, Sitzungsende nach Restore, Neustart, Sitzungen, Schlüsselwechsel                  |
| `pnpm test:recovery:browser`                      | :78–81 | Anmeldung, Profil und Abmeldung im Browser am Restore-Ziel                                                                              |
| `pnpm test:recovery:money`                        | :82–83 | Money-, Budget-, Link-, Aufgaben- und Terminabläufe am Restore-Ziel                                                                     |
| `pnpm test:auth`                                  | :139   | Private Browserabläufe der regulären Testumgebung                                                                                       |

Die Restore-, Migrations- und Auth-Restore-Proben laufen gegen eigene, kurzlebige Container. `pnpm test:integration` und `pnpm test:auth` laufen gegen den lokalen Supabase-Stack, in CI frisch gestartet (`.github/workflows/ci.yml:58–59, 137–138`). Alle nehmen nur Loopback-Ziele an und lassen sich nicht auf Produktion richten (z. B. `tests/supabase/fixtures.ts:18–19`, `playwright.auth.config.ts:19`). Sie belegen das Verfahren mit fiktiven Daten, nicht den Zustand einer Produktionsdatenbank. Lokal fehlt derzeit Docker; die Datenbankproben laufen nur in CI. Für diesen Branch bestanden sie am 28.11.2026 in CI ([46178051296](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46178051296)). Die Ergänzungen vom 01.12.2026 auf `claude/v1-haertung-20261201` (Sitzungsende, Schreibwege und Kontolöschung nach Restore, Gegenproben, Schlüsselwechsel) bestanden in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026).

### Nach dem Eingriff in Produktion (manuell) **[Konto]**

Sobald die App wieder erreichbar ist, zuerst das Prüfskript ausführen: `pnpm check:deployment https://<Domain>` ([DEPLOYMENT.md](DEPLOYMENT.md#8-prüfskript-ausführen)). Nach einem Restore vorher Punkt 5 erledigen. Das Skript prüft lesend und ohne Anmeldung HTTPS, Header, CSP, die Umleitung des Kontobereichs, öffentliche Auth-Einstellungen und ob eine der 16 Tabellen ohne Anmeldung Zeilen liefert. Bei einem `FEHLER` die App wieder stoppen bzw. nicht freigeben; „lesbar, aber leer“ und den `HINWEIS` zur Registrierung selbst bewerten. Andere automatisierte Tests gegen eine Produktions-URL und einen Health-Endpunkt gibt es nicht. Danach mindestens von Hand:

1. Öffentliche Seiten der fünf Bereiche laden; `/auth/login` erscheint.
2. Antwortheader prüfen: CSP mit Nonce (`src/proxy.ts`), `X-Frame-Options: DENY` und `X-Content-Type-Options: nosniff` (`next.config.ts:12–13`), HTML mit `private, no-store` ([CONTENT_SECURITY_POLICY_STATUS.md](CONTENT_SECURITY_POLICY_STATUS.md):18). `/_next/image` antwortet ohne Parameter mit 404 aus der App (seit `9e90f8d`), bei Vercel mit 400 von der Plattform; `pnpm check:deployment` prüft beides.
3. Mit einem eigenen Prüfkonto ohne echte Finanzdaten anmelden. Profil, `/account/money`, `/account/plan` und Abmeldung prüfen; ein falsches Passwort wird abgewiesen. Ein solches Konto mit nur fiktiven Daten ist vorgesehen (Entscheidung 17).
4. Nur nach Restore: Migrationshistorie (`supabase_migrations.schema_migrations`) mit den Dateien des deployten Commits vergleichen. Rechte und RLS mit der Metadatenabfrage `tests/supabase/security-catalog.sql` lesen (nur Katalog, `begin read only`) und mit dem CI-Ergebnis desselben Commits vergleichen. Der vorhandene Leser ist auf Loopback beschränkt (`tests/supabase/security-catalog.ts:71`); ein Weg für die Cloud fehlt.
5. Nur nach Restore: Zeilenzahlen je Tabelle auf Plausibilität prüfen, ohne Inhalte auszugeben. Vor dem Wiederöffnen der App bestätigen, dass `auth.sessions` und `auth.refresh_tokens` leer sind. Wiederholte Kontolöschungen bestätigen.
6. Ergebnis mit Zeitpunkt und geprüftem Commit festhalten.

## Entscheidungen und Voraussetzungen

Sicherung, RPO und RTO: Entscheidung 8. Tarif und Region: 4 und 2. Produktionsbranch, Migrationen, Prüfkonto und Notfall-Stopp: 17. Zuständigkeit: 6 ([OPEN_DECISIONS.md](OPEN_DECISIONS.md)).

| Punkt                                                                 | Art                                                                                                                           | Quelle                                                                                                                 |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Hosting-Konten, Region und Tarif für Vercel und Supabase Cloud        | **[Konto]** **[Entscheidung]**                                                                                                | [V1_STATUS.md](product/V1_STATUS.md), Zeilen „Hosting“ und „Datenschutz und Löschung“                                  |
| Verlustfenster (RPO) und Wiederanlaufzeit (RTO)                       | **[Entscheidung]**                                                                                                            | [BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):54                                                                |
| Sicherungsintervall, PITR ja oder nein                                | **[Entscheidung]**                                                                                                            | ebd.                                                                                                                   |
| Aufbewahrungsdauer der Sicherungen, auch für gelöschte Konten         | **[Entscheidung]**                                                                                                            | [V1_STATUS.md](product/V1_STATUS.md), Zeile „Datenschutz und Löschung“                                                 |
| Eigene externe Sicherung: ob, wo, mit welcher Verschlüsselung         | **[Entscheidung]** **[Konto]**                                                                                                | [AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md):40, [BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):54 |
| Anwendungsweg für Migrationen in Produktion                           | **[Entscheidung]**                                                                                                            | `.github/workflows/ci.yml:8–9`                                                                                         |
| Produktionsbranch und Rückfallweg (Anbieter-Rückfall oder Revert)     | **[Entscheidung]**                                                                                                            | –                                                                                                                      |
| Wartungsmodus bzw. Schreibstopp                                       | **[Entscheidung]**                                                                                                            | –                                                                                                                      |
| Sitzungen nach Restore beenden                                        | Entschieden 01.12.2026: alle beenden; Test in CI 46940808856 (02.12.2026) bestanden, in Cloud ungeprüft **[Anbieter prüfen]** | Abschnitt „Sitzungen nach einem Restore beenden“                                                                       |
| Kontolöschungen nach Restore wiederholen                              | Entschieden 01.12.2026: Abgleich der Konto-IDs; ungeprüft **[Konto]**                                                         | Abschnitt „Kontolöschungen nach dem Sicherungszeitpunkt wiederholen“                                                   |
| Schlüsselwechsel in Supabase Cloud                                    | Ablauf festgelegt, in Cloud ungeprüft **[Konto]**                                                                             | Abschnitt „Signierschlüssel wechseln“                                                                                  |
| Globale Rollen an den Anbieter delegieren                             | Entschieden 01.12.2026: delegiert **[Anbieter prüfen]**                                                                       | Abschnitt „Auth nach einem Restore“, [BACKUP_RESTORE_STATUS.md](BACKUP_RESTORE_STATUS.md):50                           |
| Storage, Realtime, Neustart des ganzen Projekts                       | Entschieden 01.12.2026: an Anbieter und Staging delegiert                                                                     | Abschnitt „Auth nach einem Restore“                                                                                    |
| Prüfkonto in Produktion                                               | **[Entscheidung]**                                                                                                            | –                                                                                                                      |
| Zuständigkeit, Erreichbarkeit, Nutzerinformation, Meldeweg Datenpanne | **[Entscheidung]**                                                                                                            | [V1_STATUS.md](product/V1_STATUS.md), Zeile „Betrieb“                                                                  |

## Nächste Erprobung

Nach Einrichtung der Zielumgebung und vor der Beta, mit fiktiven Daten in einem eigenen Staging-Projekt, nie mit Produktionsdaten. Ein zweites Projekt verursacht eigene Kosten. **[Konto]** **[Entscheidung]**

1. Deploy, App-Rückfall auf das vorherige Deployment, neuer Build und dessen Beförderung. In der Testumgebung am 30.12.2026 bestanden, siehe [App-Rückfall](#app-rückfall); im Zielprojekt wiederholen.
2. Anbieter-Restore bzw. PITR des Staging-Projekts mit gemessener Dauer (RTO) und tatsächlichem Verlustfenster (RPO).
3. Anmeldung und Kernabläufe nach diesem Restore; Sitzungsende als `postgres` im SQL-Editor und Kontolöschungen per ID-Abgleich; Neustart des ganzen Projekts.
4. Falls beschlossen: eigene logische Sicherung in die externe Ablage und Restore daraus.
5. Ergebnisse hier nachtragen. Erst danach den Entwurfsstatus entfernen.
