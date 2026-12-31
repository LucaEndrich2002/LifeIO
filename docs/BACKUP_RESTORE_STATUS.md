# LifeOS – Lokale Wiederherstellungsprobe

Stand: 28.10.2026. Ein begrenzter Nachweis für die logische Wiederherstellung der V1-Anwendungsdatenbank. Keine vollständige Betriebs-, Auth- oder Cloud-Backup-Abnahme.

Ergänzung 31.10.: Der gemeinsame Snapshot prüft jetzt zusätzlich Schema-/Relations-/Funktionseigentümer und vollständige ACLs. Die Zielvorbereitung erhält das leere Public-Schema mit seinen initdb-Standardrechten; nur der doppelte Schema-CREATE-Eintrag wird aus der Restore-Liste ausgenommen, alle ACLs bleiben aktiv. Die Auth-Zielprobe hat den vorher fehlenden PUBLIC-USAGE-Nachweis aufgedeckt. Details und abschließende Prüfung: [AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md).

## Ablauf und Nachweis

`pnpm test:restore` führt `scripts/test-restore.mjs` aus. Das Skript legt einen neuen, eindeutig bezeichneten PostgreSQL-Container an, wendet alle Repository-Migrationen an und erfasst deren Version, Namen und SQL in einer Migrationshistorie. Ausschließlich fiktive Kontoreferenzen und Daten werden erzeugt. Die fachlichen Datensätze entstehen mit der Rolle `authenticated` über die vorhandenen Profilrechte und Datenbankfunktionen.

Alle 15 Anwendungstabellen enthalten Daten für zwei Eigentümer, darunter Geldbeträge in Cent, Sparraten und Einzahlungen, Aufgaben einschließlich entfernter Datensätze, Termine, Verknüpfungen, Rückblicke und Hinweise. Der KI-Anfragezähler wird nur als Datenbankfunktion angesprochen; es gibt keine Providerverbindung.

Ergänzung 01.12.2026: Seit `20261201090000_money_removals.sql` (Befund B4) sind es 16 Anwendungstabellen. Jedes fiktive Konto legt dazu eine Ausgabe an und löscht sie wieder, sodass `money_removals` je Konto eine gesperrte ID enthält; `tests/recovery/verify-access.sql` prüft auch dort die Eigentümer-Isolation. Die Probe läuft nur in CI; für diesen Stand bestand sie in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) mit 16 befüllten Anwendungstabellen.

Anschließend erstellt `pg_dump` ein komprimiertes logisches Archiv der Schemas `public`, `auth` und `supabase_migrations`. Eine zweite Datenbank aus `template0` erhält das Archiv mit `pg_restore --exit-on-error --single-transaction`. Vorher wird ausdrücklich geprüft, dass die relevanten Schemas dort keine Tabellen enthalten. Quelle und Ziel liegen im selben ausschließlich für diesen Lauf angelegten Cluster.

Verglichen werden:

- sämtliche Zeilen der Tabellen in den drei Schemas, einschließlich Zeitstempeln, Revisionen, entfernten Datensätzen und der Migrationshistorie;
- die vorhandene gemeinsame Katalogabfrage für Rollen, RLS, Tabellen-/Spaltenrechte, Policies sowie Funktionsrechte und Ausführungsmodi;
- Definitionen von Funktionen, Constraints, Indizes und Triggern;
- tatsächlich ausgeführte Zugriffe: eigene Daten in allen Anwendungstabellen, kein fremder oder entfernter Aufgabenbestand, abgewiesene fremde Schreibaufrufe und anonyme Lese-/Schreibzugriffe, kein Zugriff auf Auth-Kontodaten sowie ein erfolgreicher eigener Aufgabenabschluss. Die Kontrollschreibvorgänge werden zurückgerollt, danach werden die Daten nochmals verglichen.

PostgreSQL kann `BETWEEN` beim Export und erneuten Einlesen als anders geklammerten, gleichwertigen `AND`-Ausdruck darstellen. Der Schema-Vergleich lässt CHECK-Definitionen deshalb durch PostgreSQL erneut einlesen und vergleichen: vorübergehende Zusatzconstraints in einer anschließend zurückgerollten Transaktion. Es werden keine SQL-Klammern oder Bedingungen entfernt. Eine lokal absichtlich veränderte Monatsgrenze wird weiterhin als Unterschied erkannt.

Grundlage für Archivformat, Rollenabgrenzung und Fehlerabbruch sind die PostgreSQL-17-Dokumentationen zu [pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html) und [pg_restore](https://www.postgresql.org/docs/17/app-pgrestore.html). Der neue Ablauf verwendet diese Programme direkt; er ist kein Nachweis für einen ungeprüften Standarddump der Supabase CLI.

## Isolation und Ausführung

Voraussetzung sind Node/pnpm, ein lokaler Docker-Endpunkt und das bereits geladene Image `public.ecr.aws/supabase/postgres:17.6.1.167`. CI lädt dieses festgelegte Image ausdrücklich; das Prüfsystem selbst lädt nichts nach. Lokal ist es mit der derzeitigen Supabase-Umgebung vorhanden. Es sind keine `.env.local`, API-Schlüssel oder Cloud-Konten erforderlich.

```powershell
pnpm test:restore
```

Docker muss im Suchpfad liegen. Das Skript akzeptiert keine Zieladresse, Datei oder weiteren Argumente. Es verwendet ausschließlich die ID seines neu angelegten Containers. Der Docker-Endpunkt wird vorab als lokal geprüft und für den gesamten Lauf festgehalten. Netzwerkzugang und veröffentlichte Ports fehlen; es werden keine Hostdaten eingehängt. Der Container erhält maximal 768 MiB RAM, sein Datenverzeichnis liegt in einem privaten, auf 512 MiB begrenzten RAM-Dateisystem. Auch das Archiv bleibt ausschließlich im Testcontainer.

Unterprozesse, Datenbankabfragen und Startversuche sind zeitlich begrenzt. Rohdaten, SQL-Fehlerausgaben und Zugangsdaten werden nicht protokolliert. Erfolg und reguläre Fehlerpfade entfernen ausschließlich den per ID und eigener Kennzeichnung geprüften Container samt seinen anonymen Volumes. SIGINT/SIGTERM lösen ebenfalls eine Bereinigung aus. Ein harter Prozess-/Hostabbruch kann Ressourcen zurücklassen; in diesem Fall nur den ausdrücklich als `lifeos-restore-…` bezeichneten und mit `io.lifeos.restore-rehearsal` gekennzeichneten Testcontainer untersuchen. Keine pauschale Docker-Bereinigung verwenden.

Die vorhandene lokale Datenbank und deren Volumes werden vom Prüfsystem weder angesprochen noch zurückgesetzt. Die gemeinsame Katalog-SQL wird direkt auf Quelle und Ziel dieser Probe ausgeführt; der bestehende, fest auf `supabase_db_lifeos` gerichtete Integrationstest-Leser wird nicht wiederverwendet.

## Prüfstand

Die lokale Probe besteht. Zusätzlich wurden drei nur für die lokale Prüfung erzeugte Skriptkopien nach dem Restore absichtlich verändert: ein Geldbetrag, eine zusätzliche SELECT-Freigabe für `anon` und die Monatsgrenze eines CHECK-Constraints. Jeder Lauf wurde mit passender Fehlerkategorie abgewiesen und bereinigt. Danach waren keine gekennzeichneten Testcontainer mehr vorhanden; die bestehende Supabase-Datenbank lief weiter. Diese zusätzlichen Gegenproben waren keine dauerhaft mitlaufenden CI-Testfälle; seit 01.12.2026 laufen sie dauerhaft mit (Ergänzung am Ende, in CI 46940808856 am 02.12.2026 bestanden).

Lint, Typecheck, 196 Unit-Tests, Produktionsbuild, Formatprüfung und 16 öffentliche Browserfälle bestanden lokal. Auf Commit `761a202` bestanden außerdem beide vollständigen GitHub-Läufe: [Push](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40689643861) und [Pull Request](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40689648373), einschließlich 132 Datenbanktests, neuer Restore-Probe, aller 124 privaten Browserfälle und Home-Testpaket. [PR #29](https://github.com/LucaEndrich2002/LifeIO/pull/29) ist offen und zur Prüfung bereit; kein Merge oder Deployment.

## Verbleibende Grenzen

- Beide Datenbanken teilen die vom Image bereitgestellten Clusterrollen. Globale Rollen und Rollenpasswörter werden hier nicht gesichert und in einem neuen Cluster wiederhergestellt. Die Rechtevergleiche belegen die Rechte der zurückgespielten Anwendungsobjekte innerhalb dieser Rollenbasis. Seit 31.10.2026 schließt `pnpm test:auth:restore` die prüfbare Seite: Restore in einen unabhängigen Cluster mit frischer Rollenbasis und Vergleich von Fähigkeiten und Mitgliedschaften der Rollen ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md)). Die Migrationen legen keine Rollen an. Globale Rollen in Supabase Cloud sind seit 01.12.2026 an den Anbieter delegiert ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md), Abschnitt „Auth nach einem Restore“).
- Die Auth-Kontoreferenzen sind synthetische Datenbankzeilen ohne nutzbares Passwort. Das Image liefert seine Auth-Basisstruktur; ein laufender Auth-Dienst und dessen zusätzliche Migrationen werden nicht gestartet. Registrierung, Anmeldung, Token-/Schlüsselwechsel und Wiederanlauf eines vollständigen Supabase-Projekts sind damit nicht geprüft.
- Die Migrationshistorie wird aus den Repository-Dateien in der bestehenden dreispaltigen Struktur aufgebaut. Geprüft ist deren Wiederherstellung, nicht der Supabase-CLI-Migrationsablauf oder ein Upgrade mit bereits vorhandenen Anwendungsdaten.
- Speicherobjekte, andere verwaltete Schemas, Cluster-/Datenbankeinstellungen, externe Dienste, verschlüsselte Vault-Inhalte und produktive Secrets gehören nicht zum Archivumfang. V1 verwendet derzeit keine Storage-Objekte. Storage, Realtime und der Neustart eines vollständigen Projekts sind seit 01.12.2026 an den Anbieter-Restore und die spätere Staging-Erprobung delegiert ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md), Abschnitt „Auth nach einem Restore“).
- Keine Aussage über automatische Sicherungsintervalle, externe Aufbewahrung, Verschlüsselung, Aufbewahrungsdauer, Verlustfenster, Wiederanlaufzeit, reale Cloud-Standardrechte oder die Eignung einer konkreten Produktionssicherung. Diese Entscheidungen und Proben bleiben vor der Beta erforderlich.

Ein ergänzender [begrenzter Migrationsnachweis](MIGRATION_EXISTING_DATA_STATUS.md) prüft inzwischen drei bereits vorher angelegte fiktive Konten. Die beiden Proben teilen ihre isolierte Containerumgebung; das erweitert nicht den Sicherungsumfang dieser Restore-Probe. Die Wiederherstellung in einen unabhängigen Cluster mit frischer Rollenbasis, mit Anmeldung über den Auth-Dienst und Zugriff über die Data API prüft seit 31.10.2026 `pnpm test:auth:restore` ([AUTH_RECOVERY_ACCEPTANCE.md](AUTH_RECOVERY_ACCEPTANCE.md)), in CI bei jedem Lauf. Offen bleiben der Restore beim Anbieter ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md)) und die Grenzen oben. Hosting-, Datenschutz- und Kostenentscheidungen sowie echte KI-Tests werden durch diese Probe nicht vorweggenommen.

## Ergänzung 01.12.2026: Schreibwege, Kontolöschung und Gegenproben

Branch `claude/v1-haertung-20261201`. Geschrieben und in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) bestanden; lokal fehlt Docker. Keine neue Funktion, Tabelle oder Migration: Inventar 16 Tabellen und 29 Funktionen und die Freigabeliste in `tests/integration/security-posture.test.ts` bleiben gleich.

- `tests/recovery/verify-writes.sql` läuft zuerst als Kontrolle auf der Quelle (Phase „source write paths“), damit falsche Testargumente vor dem Restore auffallen, danach auf dem Ziel (Phase „restored write paths and account deletion“). Alles läuft in einer Transaktion, die zurückgerollt wird; der anschließende Zeilenvergleich belegt das.
- Konto 1: Hinweisprüfung, dann Aufgabe bearbeiten (Revision 1, neuer Titel) und entfernen. Die wiederhergestellten Trigger müssen die Zielverknüpfung entfernen und den Aufgabenhinweis löschen. Dazu Einzahlung, Meilenstein, Wochenrückblick für eine weitere Woche, neuer Hinweis für diesen Rückblick, Hinweis als gelesen markieren und Home-Ziele lesen; jeder Schritt muss eine sichtbare Wirkung haben.
- Ein neues drittes Konto richtet sich vollständig ein; der wiederhergestellte Trigger `initialize_goal_rates` muss seine Sparrate anlegen.
- `delete_own_account()`: ohne frische Passwortanmeldung abgewiesen (`insufficient_privilege` mit genau der Meldung `Recent password sign-in required`), mit ihr bleibt von Konto 1 keine Zeile in allen 16 Tabellen. Konto 2 sieht weiter eigene Zeilen in allen 16 Tabellen, `auth.users` enthält genau Konto 2 und 3. Das füllt die Lücke, dass `tests/integration/account-deletion.test.ts` vor der Löschung nur fünf Tabellen befüllt.
- Phase „comparison sensitivity“ am Ende: Das Ziel wird absichtlich dreimal verändert (ein Einkommen +1 Cent, `grant select on public.tasks to anon`, Monatsgrenze von `budgets_month_check` auf `2100-11-01`). Jeder Vergleichsteil (Zeilen; Katalog und Eigentümer/ACLs; Schema) muss sich gegenüber dem Stand direkt davor ändern. Die Meldungen nennen nur den Teil, keine Inhalte. Damit sind die drei einmaligen Gegenproben aus „Prüfstand“ dauerhaft. Lokal bestanden: `tests/tooling/recovery-snapshot.test.mjs` (6 Fälle) mit simuliertem Snapshot.
- Grenzen: Belegt sind Datenbank- und RPC-Ebene, nicht die Oberfläche. Die Oberflächen für Einzahlungen, Meilensteine, Home und Wochenrückblick prüfen die Auth-E2E-Tests gegen denselben Migrationsstand. Das reine Image hat kein `auth.jwt()`; GoTrue legt es an. Die Probe legt GoTrues Definition mit Eigentümer `supabase_auth_admin` vor den Migrationen an, damit der Dump sie ins Ziel trägt. Der erste CI-Lauf (46932211669) scheiterte in dieser Phase; laut Code-Analyse am fehlenden `auth.jwt()` (42883 erwartet; der Lauf zeigte nur die Phase). Nach dem Fix `496bf7c` bestand die Probe in CI 46940808856 (02.12.2026). Auch der Kontrolllauf auf der Quelle bestand; die Löschung aus `auth.users` funktioniert im reinen Image.

## Ergänzung 31.12.2026: wiederholte Kontolöschungen

Commit `d9414c7`. Geschrieben und in CI [52895556081](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52895556081) (31.12.2026) bestanden; lokal fehlt Docker. Keine neue Funktion, Tabelle oder Migration.

- Zwei neue Phasen in `scripts/test-restore.mjs`: „source repeated account deletions“ als Kontrolle auf der Quelle und „restored repeated account deletions“ am Restore-Ziel. Beide führen `tests/recovery/repeat-account-deletions.sql` als Rolle `postgres` aus; das Skript endet mit `rollback`.
- Das Skript bekommt die Liste der Konten, die bleiben, hier nur das fiktive Konto 2, und löscht jedes andere Konto. Danach muss genau ein Konto übrig sein, außerhalb der Liste darf in den 16 Anwendungstabellen keine Zeile stehen, und die Zeilenzahlen von Konto 2 müssen gleich bleiben.
- Zwei Gegenläufe je Datenbank: Eine leere Liste und eine Liste mit einem `null`-Eintrag müssen mit SQLSTATE 22023 abbrechen.
- Grenzen: Eine unvollständige Liste erkennt das Skript nicht; es löscht dann jedes Konto, das darin fehlt. Maßgeblich bleibt deshalb der Ablauf von Hand im [Produktionsentwurf](PRODUCTION_RECOVERY_DRAFT.md#kontolöschungen-nach-dem-sicherungszeitpunkt-wiederholen), den kein Test ausführt. Nicht geprüft sind Supabase Cloud und die zusätzlichen Tabellen eines laufenden Auth-Dienstes.
