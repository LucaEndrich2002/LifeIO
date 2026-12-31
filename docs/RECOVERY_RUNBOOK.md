# LifeOS – lokaler Wiederanlauf und Migrationsfehler

Stand: 29.10.2026. Arbeitsleitfaden für die lokale V1-Umgebung. Keine Produktionsfreigabe, kein Auftrag zum Zurücksetzen vorhandener Daten und kein vollständiger Supabase-/Auth-Restore-Nachweis.

## Bei einem Ausfall zuerst

1. Zeitpunkt, zuletzt funktionierenden Commit, betroffene Funktion und letzten Änderungsschritt notieren. Keine Finanzinhalte, Sitzungscookies, Schlüssel, Verbindungsadressen mit Passwort oder rohe CLI-Ausgaben in Tickets/Logs übernehmen. Unklare Datenfehler nicht mit weiteren Schreibversuchen überdecken.
2. Im richtigen Checkout `git status --short --branch` prüfen. Fremde Änderungen erhalten. Nicht automatisch auf einen früheren Commit wechseln, solange seine Kompatibilität mit dem vorhandenen Datenbankschema unbekannt ist.
3. `pnpm db:doctor --runtime` prüft die lokale Umgebung. Bei Docker-/Socketproblemen dem konkreten Befund in [LOCAL_SUPABASE.md](LOCAL_SUPABASE.md) folgen. Keine allgemeine Container-/Volume-Bereinigung verwenden.
4. Dienststillstand und fehlgeschlagene Migration unterscheiden. Die folgenden Abläufe haben unterschiedliche Voraussetzungen.

## Abbruch vor der isolierten Probe

Der gemeinsame Helfer für Restore-, Migrations- und Auth-Proben prüft zuerst den lokalen Docker-Kontext, die erreichbare Linux-Engine und das bereits vorhandene PostgreSQL-Image. Netzwerkfähige Proben prüfen zusätzlich die bisherige Mindestversion Docker 28. Seit 19.11.2026 benennen feste Fehlermeldungen den jeweiligen Schritt, ohne rohe Unterprozessausgaben, Endpunktwerte oder Zugangsdaten auszugeben. Ein Fehler beendet die Probe mit Exit 1 vor dem Anlegen von Netzwerken oder Containern. Entfernte Endpunkte bleiben ausgeschlossen, automatische Image-Downloads bleiben deaktiviert.

| Meldung/Schritt                       | Nächste Prüfung                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Docker context unavailable`          | CLI-Verfügbarkeit und lokalen Kontext prüfen; `pnpm db:doctor --runtime`.                                        |
| `A local Docker endpoint is required` | Lokalen Kontext auswählen. Der entfernte Daemon wurde nicht kontaktiert.                                         |
| `local Docker engine check`           | Lokales Backend starten bzw. dessen Installationsfehler beheben; Linux-Container verwenden.                      |
| `local PostgreSQL image check`        | Erreichbarkeit der Engine und das unten festgelegte PostgreSQL-Image prüfen. Kein automatischer Pull oder Reset. |
| `local Docker version check`          | Serverversion und die bestehende Mindestversion 28 für Netzwerkproben prüfen.                                    |

`pnpm test:tooling` prüft zwölf Fälle dieser Fehlergrenze ohne Docker oder Netzwerk: Kontextfehler, entfernte Ziele, Prozess-/Enginefehler, Containertyp, Image und Serverversion sowie die beiden Übergänge zur simulierten Ressourcenanlage. Fiktive Rohwerte dürfen nicht in Meldungen gelangen; ein Abbruch darf weder Folgeoperationen noch das Datenbankszenario ausführen oder Signalbehandlung zurücklassen. Diese Unterprozess-Attrappen ersetzen keine vollständige Restore-Probe. Der tatsächliche Lauf am 19.11.2026 stoppt weiterhin wegen der nicht verfügbaren Docker-Engine; keine restaurierten Browserabläufe abgenommen. Aktuelle Prüfergebnisse stehen in [AUTONOMOUS_PROGRESS.md](AUTONOMOUS_PROGRESS.md).

## Lokale Dienste wieder starten

Bei lediglich gestopptem Docker zuerst Docker Desktop starten. Anschließend im Repository `pnpm db:start` ausführen. Ein reguläres `pnpm db:stop` erhält die lokalen Volumes; keine Löschoption ergänzen. Die Startausgabe kann lokale Schlüssel enthalten und gehört nicht in geteilte Protokolle. Ein erfolgloser Start ist kein Grund für `db:reset`.

Danach die App mit der vorgesehenen lokalen Konfiguration starten und Erreichbarkeit sowie Anmeldung prüfen. Für automatisierte Prüfungen ausschließlich fiktive Konten verwenden. `pnpm test:integration` prüft unter anderem Eigentümergrenzen; `pnpm test:auth` prüft die privaten Browserabläufe. Diese Tests setzen einen passenden Migrationsstand voraus. Produktive Wiederanlaufzeit, Auth-Schlüsselwechsel und Wiederherstellung aus einem unabhängigen Backup sind dadurch nicht belegt.

## Eine Migration ist fehlgeschlagen

1. Weitere Migrationen und abhängige Änderungen anhalten. Tatsächlichen Datenbankstand und Migrationshistorie lesen; eine Fehlermeldung beweist nicht, dass jede vorherige Datei oder ein explizites `COMMIT` zurückgerollt wurde. Keine Historienzeile manuell entfernen oder als angewendet markieren, um einen Fehler zu überspringen.
2. Den auslösenden Code und den letzten funktionsfähigen Schema-/Datenstand festhalten. Vor Eingriffen in erhaltenswerte Daten ist eine geeignete Sicherung samt erprobter Wiederherstellung nötig. Die fiktive Probe unten erzeugt keine Sicherung der vorhandenen lokalen oder einer späteren produktiven Datenbank.
3. Fehler mit vergleichbaren fiktiven Daten auf einem Arbeitsbranch reproduzieren. Bereits erfolgreich angewendete historische Migrationen bleiben unverändert; ein fachlicher Fehler benötigt eine zusätzliche geprüfte Vorwärtskorrektur. Bei einer noch nicht angewendeten Datei erst verifizieren, ob Teiländerungen zurückblieben und ob sie in einer anderen Umgebung bereits erfolgreich lief.
4. Nach Korrektur alle vorgeschriebenen Prüfungen und die passende Migrationsprobe durchführen. Erhalt der Daten, Historie und Rechte prüfen. Erst dann auf das bestätigte Ziel anwenden. Keine automatische Reparatur über `migration repair`, keine automatische Rückwärtsmigration und kein Reset echter Daten.
5. Eine Rückkehr zum alten App-Commit ist nur möglich, wenn dieser zum vorhandenen Schema passt. Muss die Datenbank zurückgespielt werden, sind Umfang, Ziel, Datenverlustfenster und Auth-/Schlüsselzustand vorher ausdrücklich zu klären. Ohne diesen Nachweis bleibt der Wiederherstellungsschritt offen.

## Ausführbare Probe des CLI-Ablaufs

```sh
pnpm test:migrations:cli
```

Voraussetzungen: die im Lockfile installierte Supabase-CLI und lokaler Docker ab Version 28 mit dem bereits vorhandenen Image `public.ecr.aws/supabase/postgres:17.6.1.167`. Kein impliziter Download. Die Probe akzeptiert keine Argumente oder fremden Zieladressen und verwendet weder `--local` noch `--linked`. Die CLI erhält ausschließlich die Verbindung zu einem neu erzeugten Testcontainer; [offizielle CLI-Referenz](https://supabase.com/docs/reference/cli/supabase-migration-up).

Die CLI erstellt ihre eigene Migrationshistorie und wendet alle Repository-Migrationen in drei Abschnitten an: erste vier Dateien, Sparzielmigration, restlicher V1-Stand. Dazwischen entstehen die drei fiktiven Altkonten aus [MIGRATION_EXISTING_DATA_STATUS.md](MIGRATION_EXISTING_DATA_STATUS.md). Dieselben Daten-, Sparraten-, Einrichtungs- und Eigentümerprüfungen laufen nach beiden Upgradeabschnitten. Ein erneuter CLI-Lauf muss Daten und Historie unverändert lassen.

Anschließend wird nur im temporären Testprojekt eine zusätzliche Datei angelegt: Schema und Tabelle erzeugen, einen Datensatz einfügen, danach absichtlich durch null teilen. Die CLI muss fehlschlagen; Schema, neuer Historieneintrag und Datenänderungen dürfen nicht zurückbleiben. Nach Entfernen ausschließlich dieser absichtlichen Fehlerzeile muss derselbe Testversionsschritt genau einmal erfolgreich laufen. Ein weiterer Aufruf darf nichts duplizieren. Historische Repository-Dateien werden dabei nicht verändert.

### Isolation und Bereinigung

Die bisherigen SQL-/Restore-Proben behalten `--network=none`. Nur die CLI-Probe benötigt einen Hostzugang: eigener Docker-Bridge mit deaktivierter ausgehender Adressumschreibung und lokalem DNS-Ziel, ausschließlich `127.0.0.1` mit automatisch zugewiesenem Port, niemals der vorhandene Supabase-Port 54322. Vor jedem CLI-Aufruf werden laufender Container, Kennzeichnung, Netzwerkzugehörigkeit und Portbindung geprüft. Kein Hostverzeichnis wird eingebunden; Daten bleiben im privaten 512-MiB-tmpfs bei 768 MiB Containerlimit. Das Passwort ist pro Lauf zufällig und ausschließlich fiktiv.

Das temporäre CLI-Projekt enthält nur minimale Konfiguration und Migrationskopien, keine `.env` oder Projektverknüpfung. Der Unterprozess erhält nur ausgewählte Betriebssystemvariablen, keine geerbten Datenbank-/Provider-/CLI-Overrides. CLI-Ausgaben und Verbindungsargumente werden nicht protokolliert. Die lokal installierte CLI kann ihre eigenen Benutzereinstellungen bzw. Versionsprüfung verwenden; der Container-Bridge ist kein vollständig abgeschottetes Netzwerk. Die Probe benötigt die Hostverbindung zur Datenbank; auch der Hostprozess bleibt netzwerkfähig. Portveröffentlichung und ihre Grenzen: [Docker-Dokumentation](https://docs.docker.com/engine/network/port-publishing/).

Regulärer Erfolg/Fehler entfernt den eigenen Container samt anonymen Volumes, das eigene Netzwerk und den geprüften temporären Ordner. Bei hartem Prozessabbruch können Reste bleiben: ausschließlich den konkreten Namen `lifeos-migration-cli-…` und die Kennzeichnung `io.lifeos.migration-cli-rehearsal` prüfen. Erst nach Zuordnung diese Ressourcen gezielt entfernen; niemals `docker system prune` als Reparatur verwenden.

### Werkzeugnachweis der Bereinigungsgrenzen am 25.11.2026

Zehn Fälle in `pnpm test:tooling` prüfen den echten, unveränderten Helfer mit vollständig ersetzten Unterprozessen. Simulierte Netzwerk-/Containeranlage wird vor Datenbankbereitschaft und Szenarioausführung durch einen absichtlichen Anlage- oder Startfehler beendet. Die Probe prüft:

- Bestätigung der eigenen Kennzeichnung vor jeder Entfernung, genaue Container-/Netzwerk-ID und Entfernung des Containers vor seinem Netzwerk; keine zusätzlichen Befehle.
- Abbruch ohne weitere Entfernung bei geänderter oder nicht lesbarer Kennzeichnung sowie bei fehlgeschlagenem Entfernen. Fehler melden nur den eigenen Probenamen; fiktive Rohwerte aus Daemon-Antworten bleiben zurückgehalten.
- Bereinigung bei nur angelegtem Netzwerk und bei einem Container ohne Netzwerk. Beide folgen denselben Eigentumsgrenzen.
- Festgehaltenen lokalen Docker-Endpunkt, entfernte Kontext-/Host-Overrides, bestehende Unterprozessfristen, ausbleibende Szenarioausführung und Wiederherstellung der Signalhandler nach dem Fehler.

Alle Docker-Aufrufe einschließlich der Entfernung sind simuliert. Dies ist kein tatsächlicher Wiederanlauf-/Löschnachweis, keine Prüfung der zusätzlichen Auth-Dienste oder harter Prozessabbrüche und kein Ersatz für die weiterhin blockierte vollständige Restore-Probe. Es wurde keine vorhandene Ressource verändert. Gesamtprüfstand: [AUTONOMOUS_PROGRESS.md](AUTONOMOUS_PROGRESS.md).

### Validierte Bereinigungsziele am 27.11.2026

Ein simulierter Fehlerfall zeigte: Eine ungültige Antwort auf Netzwerk-/Containeranlage wurde vor ihrer ID-Prüfung im Bereinigungszustand gespeichert. Nach dem erwarteten Abbruch konnte `finally` den abgewiesenen Wert trotzdem an `inspect` und bei passender Kennzeichnung an `rm` übergeben. Die Eigentumsprüfung blieb aktiv; ein Zugriff auf fremde Ressourcen oder eine tatsächliche Löschung wurde nicht nachgewiesen.

Der Helfer übernimmt jetzt nur vollständig validierte, 64-stellige hexadezimale IDs in den Bereinigungszustand. Ungültige Netzwerkausgabe beendet den Ablauf ohne Containeranlage oder Bereinigungsaufrufe. Bei ungültiger Containerausgabe kann ausschließlich das zuvor validierte eigene Netzwerk nach Kennzeichnungsprüfung entfernt werden. Die Meldung nennt nur den selbst erzeugten Ressourcennamen für eine gezielte manuelle Prüfung, niemals die ungültige Antwort. Eine eventuell trotz fehlerhafter Ausgabe angelegte Ressource bleibt zur Prüfung erhalten; kein Rückgriff auf unvalidierte Namen oder allgemeine Bereinigung.

Zehn zusätzliche simulierte Fälle prüfen jeweils leere Ausgaben, Namen, verkürzte Hexwerte, optionsähnliche Werte und mehrere IDs für Netzwerk und Container. Vor der Korrektur schlugen acht neue Fälle fehl; die beiden Leerwertfälle und zehn bestehenden Bereinigungsfälle bestanden bereits. Nach der Korrektur bestehen alle 20 gezielten Fälle einschließlich vollständiger Befehlsfolge, unveränderter Eigentumsgrenzen, zurückgehaltener Rohwerte und entfernter Signalhandler. Alle Unterprozesse sind ersetzt. Dies belegt die Entscheidung des Helfers, keinen tatsächlichen Docker-/Restore-Erfolg. Pflichtprüfungen und Veröffentlichungsstand: [AUTONOMOUS_PROGRESS.md](AUTONOMOUS_PROGRESS.md).

### Grenzen und Prüfstand

Die Probe prüft den installierten CLI-Ablauf für diese Dateien und einen kontrollierten SQL-Fehler. Sie beweist keine allgemeine atomare Rücknahme mehrerer Dateien, kein Verhalten bei expliziten Transaktionsgrenzen, Stromausfall, Netzwerkabbruch oder gleichzeitigen Migrationen. Der Neustart eines vollständigen Supabase-Projekts, echte Auth-Anmeldung nach unabhängigem Restore, externe Sicherungsablage und produktiver Rückfall bleiben offen. KI-/OpenAI-Live-Tests bleiben ausgesetzt.

Lokal bestanden: neue CLI-Probe, bestehende SQL-Migrations- und Wiederherstellungsprobe, Lint, Typecheck, 196 Unit-Tests, 19 Werkzeugtests, Produktionsbuild und 16 öffentliche Browserfälle. Die endgültige Formatprüfung besteht. Keine Produktfunktion oder historische Migration geändert.

Zwei erste CLI-Probeläufe scheiterten vor Migrationen an einem zu kurzen Docker-Unterprozesslimit beim Bereitschaftstest. Der manuelle Bereitschaftstest war erfolgreich; das CLI-spezifische Unterprozesslimit wurde auf 15 Sekunden erhöht. Danach stoppte die Zielprüfung korrekt: ein internes Docker-Netz hatte trotz angefordertem Hostport keine tatsächliche Portbindung. Ein eigener Bridge mit deaktivierter ausgehender Adressumschreibung, lokalem DNS-Ziel und geprüfter Loopback-Bindung besteht. Diese früheren Versuche zählen nicht als bestanden; eigene Ressourcen wurden jeweils entfernt, die vorhandene Datenbank blieb gesund.

[PR #32](https://github.com/LucaEndrich2002/LifeIO/pull/32), Code `e3e266c5995463dadaaac2fee1f7a64ca65dc90d`: beide vollständigen GitHub-Läufe bestanden, [Push 40813904077](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40813904077) und [PR 40813908871](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40813908871). Enthalten: Lint, Format, Typecheck, Build, 196 Unit-, 19 Werkzeug-, 132 Integrations-, 16 öffentliche und 124 private Browserprüfungen, alle drei Datenbankproben und das Home-Testpaket. Der Push-Lauf benötigte beim Download einer GitHub Action einen automatischen Wiederholungsversuch und endete erfolgreich. Kein Main-Merge oder Deployment.

## Nach einem Restore

Ergänzung 01.12.2026. Gilt für jedes Zurückspielen einer Sicherung, lokal wie später in Produktion. Ausführlich: [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md), Abschnitte „Sitzungen nach einem Restore beenden“ und „Kontolöschungen nach dem Sicherungszeitpunkt wiederholen“.

1. Vor dem Restore nur die Konto-IDs der laufenden Datenbank sichern, sofern sie lesbar ist.
2. Direkt nach dem Restore und vor dem Wiederöffnen der App alle Sitzungen beenden: `tests/recovery/end-restored-sessions.sql` als Rolle `postgres` ausführen. Danach müssen `auth.sessions` und `auth.refresh_tokens` leer sein. Jeder Nutzer meldet sich neu an. Ob Supabase Cloud das direkte Löschen erlaubt, ist beim Anbieter zu bestätigen.
3. Konten löschen, deren ID in der gesicherten Liste fehlt; danach die Gesamtliste löschen.
4. Prüfen wie in [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md), Abschnitt „Nach dem Eingriff in Produktion“.

Schritt 2 prüft `pnpm test:auth:restore` im unabhängigen Restore-Ziel; dass `delete_own_account()` und die übrigen Schreibwege auf einem zurückgespielten Schema funktionieren, prüft `pnpm test:restore`. Beides bestand in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026). Ergänzung 31.12.2026: Schritt 3 hatte bis dahin keinen Test. Jetzt führt `pnpm test:restore` ihn mit `tests/recovery/repeat-account-deletions.sql` als Rolle `postgres` auf der Quelle und auf dem Restore-Ziel aus und rollt ihn zurück. Das Skript bekommt die gesicherte Liste aus Schritt 1, also die Konten, die bleiben, nicht die Liste der zu löschenden Konten. Die Probe läuft nur in CI. Mit einer Liste, die nur das fiktive Konto 2 enthält, bleibt genau dieses Konto; von Konto 1 bleibt keine Zeile in `auth.users` und in den 16 Anwendungstabellen, die Zeilenzahlen von Konto 2 bleiben gleich, und eine leere Liste oder eine mit einem leeren Eintrag lehnt das Skript ab. Bestanden in CI [52895556081](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52895556081) (31.12.2026). In Supabase Cloud ist der Schritt nicht erprobt.
