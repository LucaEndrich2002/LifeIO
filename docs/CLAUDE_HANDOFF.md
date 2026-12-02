# LifeOS – Übergabe an Claude

Stand: 27.11.2026, Europe/Berlin; Korrekturen zu Kalender-Restore und Branches am 28.11.2026. Repository auf diesem Rechner: **`C:\Users\lucae\LifeIO`**. Die Übergabe ist eine Bestandsaufnahme mit Einstiegspunkten; bei Arbeitsbeginn Git-Status und Voraussetzungen erneut prüfen. Ältere erfolgreiche Prüfungen gelten nur für den jeweils genannten Commit.

## Einstieg

Lies zuerst diese Datei, [AGENTS.md](../AGENTS.md), [AUTONOMOUS_PROGRESS.md](AUTONOMOUS_PROGRESS.md), [README](../README.md), [PRD](product/PRD.md) und [Roadmap](product/ROADMAP.md). Setup und Befehle stehen in [DEVELOPMENT.md](DEVELOPMENT.md), Modulgrenzen in [SYSTEM.md](architecture/SYSTEM.md).

Arbeite am freigegebenen V1-Umfang in kleinen überprüfbaren Inkrementen. Der priorisierte CSP-Schritt und seine bisherigen Nachfolger bis PR #45 sind bereits dokumentiert abgeschlossen bzw. prüfbereit. Sie müssen nicht erneut implementiert werden. Der Kalender-Restore-Nachweis (`pnpm test:recovery:money`) bestand am 28.11.2026 in CI ([46114974648](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974648), [46114974630](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974630)). Lokal fehlt er weiterhin, weil die Docker-Engine nicht erreichbar ist. Die lokal geprüften Inkremente sind seit dem 01.12.2026 gemeinsam als [PR #46](https://github.com/LucaEndrich2002/LifeIO/pull/46) veröffentlicht; offen ist vor allem die Integration des PR-Stapels #1–#49 (siehe [CLAUDE.md](../CLAUDE.md)).

Diese Übergabe änderte den damaligen Automationsauftrag `lifeos-selbst-ndig-weiterentwickeln` nicht und pausierte ihn nicht. Nachtrag 01.12.2026: Auf Wunsch des Nutzers ist die Automation entfernt; Codex arbeitet nicht mehr am Projekt (siehe [CLAUDE.md](../CLAUDE.md)). Vorhandene Codex-Commits nur nach Rückfrage übernehmen; fremde Änderungen erhalten.

## Aktueller Git- und Produktstand

- Dokumentationsbranch dieser Übergabe: `codex/claude-handoff-20261127`, angelegt auf `d1a8f5e`.
- Letzter geprüfter Codebranch: `codex/recovery-validated-cleanup-ids`, Commit **`d1a8f5e`**. Vor der Übergabe war der Arbeitsbaum sauber.
- GitHub-Repository: [LucaEndrich2002/LifeIO](https://github.com/LucaEndrich2002/LifeIO).
- Letzter veröffentlichter, hier dokumentierter Abschluss: [PR #45](https://github.com/LucaEndrich2002/LifeIO/pull/45), Kopf `0a6f121dbd52b5a82059b2334fe0335fcf45d397`. Beim letzten belegten Stand offen und prüfbereit; in dieser Übergabe wurde der Remote-Status nicht erneut abgefragt.
- PR #45 belegt Aufgabenabschluss/Wiederöffnen nach Restore. Beide CI-Läufe [43766027271](https://github.com/LucaEndrich2002/LifeIO/actions/runs/43766027271) und [43766021704](https://github.com/LucaEndrich2002/LifeIO/actions/runs/43766021704) bestanden am genannten Kopf alle 31 Schritte einschließlich 124 Auth-Browserfällen und der zusätzlichen Restore-Fälle.
- Die folgenden Commits waren bis zum 27.11.2026 nur lokal vorhanden. Seit dem 28.11.2026 liegen sie als Vorgeschichte der gepushten Branches `claude/redesign-klarer-kompass` und `claude/security-deps-20261127` auf GitHub (siehe [CLAUDE.md](../CLAUDE.md)). Zusätzlich liegen alle 13 Codex-Commits nach PR #45 seit dem 28.11.2026 auf dem eigenen Branch `codex/claude-handoff-20261127` auf GitHub; CI-Lauf [46153299329](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46153299329) grün. Seit dem 01.12.2026 ist der Branch als [PR #46](https://github.com/LucaEndrich2002/LifeIO/pull/46) gegen `codex/recovery-task-completion` offen. Die Einzelbranches der Tabelle existieren nur lokal.

| Reihenfolge | Commit               | Branch / Inhalt                                                                                                    |
| ----------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1           | `4109858`            | Abschlussnotizen zu PR #45                                                                                         |
| 2           | `2c21d84`            | `codex/recovery-calendar-edit`: Terminbearbeitung nach Restore; am 28.11.2026 in CI bestanden, lokal blockiert     |
| 3           | `f413b1f`            | `codex/recovery-preflight-diagnostics`: feste, geheimnisfreie Fehler für lokale Restore-Voraussetzungen            |
| 4           | `c4909a0`, `c42412c` | `codex/docker-recovery-plan`: datenerhaltender Reparaturplan und damaliger Kontingentstand                         |
| 5           | `f721959`, `7bc1bd7` | `codex/db-doctor-safe-errors`: Parserwerte zurückhalten; Browserzugangsblockade dokumentieren                      |
| 6           | `b04d92d`            | `codex/db-network-safety-tests`: zwölf simulierte Netzwerk-Sicherheitsfälle                                        |
| 7           | `522f0f6`            | `codex/recovery-cleanup-safety-tests`: zehn simulierte Bereinigungsfälle                                           |
| 8           | `d1a8f5e`            | `codex/recovery-validated-cleanup-ids`: IDs vor Übernahme als Bereinigungsziel validieren; zehn weitere Grenzfälle |

Die Branches bauen aufeinander auf. Vor einer Veröffentlichung Basis, Kopf, Abhängigkeiten und aktuellen Remote-Stand prüfen. Keine automatischen Main-Merges, kein Force-Push zur Vereinfachung der Übergabe.

## Was zuletzt geändert und tatsächlich geprüft wurde

In `scripts/isolated-database.mjs` wurde ein simulierter Fehler reproduziert: Ungültige Netzwerk-/Container-IDs waren vor der Validierung bereits im Bereinigungszustand gespeichert. Nach dem Abbruch konnten sie trotzdem an `inspect` und bei passender Kennzeichnung an `rm` weitergegeben werden. Die Eigentumsprüfung blieb aktiv; eine tatsächliche Löschung fremder Ressourcen wurde nicht nachgewiesen.

`d1a8f5e` übernimmt erst validierte vollständige IDs als Bereinigungsziele. Fehler nennen den selbst erzeugten Ressourcennamen, keine Rohantwort. `tests/tooling/recovery-cleanup.test.mjs` ergänzt zehn Fälle: leere Ausgabe, Name, verkürzte Hex-ID, optionsähnlicher Wert und mehrere IDs, jeweils für Netzwerk und Container. Vor der Korrektur scheiterten acht neue Fälle; danach bestehen alle 20 Bereinigungsfälle.

| Prüfung auf diesem Code    | Tatsächliches Ergebnis                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `pnpm lint`                | bestanden                                                                                    |
| `pnpm typecheck`           | bestanden                                                                                    |
| `pnpm test`                | 196 Tests bestanden                                                                          |
| `pnpm test:tooling`        | 72 Tests bestanden; Docker-Aufrufe in den Sicherheitsfällen simuliert                        |
| `pnpm build`               | bestanden; rund 5,8 GiB Reserve, temporäres `CIRCLE_NODE_TOTAL=3` anschließend zurückgesetzt |
| `pnpm format:check`        | bestanden                                                                                    |
| `pnpm test:recovery:money` | **Exit 1** bei `local Docker engine check`, vor Ressourcenanlage und Browserfällen           |
| Öffentliche E2E / neue CI  | für diesen Helferfix nicht erneut ausgeführt / kein neuer CI-Lauf                            |

Keine App-Flows, Abhängigkeiten, Migrationen oder Produktkonfiguration wurden im letzten Fix verändert. Historische öffentliche E2E-Erfolge und PR-45-CI sind kein Nachweis für den Kalender-Restore; dieser bestand erst am 28.11.2026 in CI. Ausführliche Grenzen stehen im [Wiederanlaufleitfaden](RECOVERY_RUNBOOK.md#validierte-bereinigungsziele-am-27112026).

## Offene Voraussetzungen und nächster Ablauf

### Docker und Datensicherung

Die Linux-Engine ist nicht erreichbar: Pipe `dockerDesktopLinuxEngine` fehlt. Die bisherige Diagnose fand fehlende Docker-Produktregistrierung und Docker-Datenträger unter dem Codex-App-Paket. Eine MSIX-Umleitung ist eine mögliche Erklärung, keine bewiesene Ursache und kein Nachweis verlorener Daten.

Die beiden Originaldateien wurden für diese Übergabe erneut ausschließlich über ihre Metadaten gefunden:

```text
C:\Users\lucae\AppData\Local\Packages\OpenAI.Codex_2p2nqsd0c76g0\LocalCache\Local\Docker\wsl\main\ext4.vhdx
100.663.296 Bytes

C:\Users\lucae\AppData\Local\Packages\OpenAI.Codex_2p2nqsd0c76g0\LocalCache\Local\Docker\wsl\disk\docker_data.vhdx
7.316.963.328 Bytes
```

Das sind vorhandene Docker-Datenträger, **keine bereits geprüften Sicherungskopien**. Ein Sicherungsziel mit mindestens 8 GiB freiem Platz wurde angefragt; eine Antwort steht aus. Es gibt noch kein erstelltes/verifiziertes Offline-Backup. Die geplante Installation benötigt zusätzlich die dokumentierte 20-GiB-Reserve. Freien Speicher vor jedem Schritt neu prüfen.

Vorgehen nach vorhandenem Sicherungsziel: Docker-/WSL-Stillstand und Pfade prüfen, beide Dateien in einen neuen Sicherungsordner kopieren, Originale erhalten, Größen und SHA-256 vergleichen. Ein Hashvergleich beweist keine Wiederherstellbarkeit. Erst danach den konkreten Installationseingriff vorbereiten und dessen Voraussetzungen prüfen. **Kein Docker-/Codex-App-Reset, kein Prune, kein WSL-Unregister und kein Registry-Reparaturversuch ohne abgesicherten Ablauf.** Insbesondere kann ein Reset des Codex-App-Pakets diese Docker-Daten betreffen. Details: [LOCAL_SUPABASE.md](LOCAL_SUPABASE.md#startblockade-und-datensicherung-am-20112026).

### GitHub-Zugang

`gh auth status` ist zuletzt abgemeldet. Die reguläre Anmeldung mit Nutzerbeteiligung ist offen. Eine automatische Sicherheitsprüfung hat zuvor das Auslesen von Zugangsdaten über `git credential fill` und ihre Weiterverwendung abgelehnt. Diese Ablehnung nicht wiederholen oder über Credential-Manager, Konfigurationsdateien oder andere Zugangsdatenquellen umgehen. Keine Tokens in Dateien oder Protokolle übernehmen.

Die Browser-/Computer-Use-Prüfung vom 24.11. scheiterte bereits bei der Initialisierung mit `failed to write kernel assets` / OS-Fehler 3. Keine Browsersitzung wurde dabei beobachtet; daraus folgt nicht, dass der Browser abgemeldet ist.

### Konkrete Fortsetzung

1. Aktuellen Git-Status, Regeln, Fortsetzungsstand und verfügbare Nutzungslimits prüfen. Bestehende Änderungen erhalten.
2. Regulären GitHub-Zugang und datenerhaltenden Docker-Wiederanlauf ermöglichen. Die offenen Nutzerantworten sind noch keine Freigabe oder Eingabe.
3. Den erhaltenen Kalendernachweis in `scripts/recovery-calendar-edit.mjs` über `pnpm test:recovery:money` lokal ausführen (in CI am 28.11.2026 bestanden). Er prüft ungültige Intervalle ohne Datenänderung, zwei Tastatur-Edits, Reload, Zeitzonenwechsel, exklusives Mitternachtsende und erhaltene Goal-Links für beide Konten auf Desktop/Mobil.
4. Erst bei tatsächlichen Ergebnissen den Nachweis aktualisieren. Die lokalen Inkremente sind seit dem 01.12.2026 als [PR #46](https://github.com/LucaEndrich2002/LifeIO/pull/46) veröffentlicht, darauf gestapelt #47–#49 und seit dem 02.12.2026 #50 (CI-Nachweise in [CLAUDE.md](../CLAUDE.md)). Fehlgeschlagene/nicht ausgeführte Browserfälle ausdrücklich so belassen, bis sie bestanden sind.
5. Danach den nächsten begrenzten V1-Sicherheits-/Betriebsschritt wählen. Technisch unabhängige Arbeiten sind auch vorher zulässig; keine späteren Produktphasen beginnen.

Weitere offene V1-Nachweise: Schlüsselwechsel in Supabase Cloud, externe Sicherung und ausführbare Löschabläufe. In CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) bestanden: Aufgabenbearbeitung/Löschung und weitere Money-/Plan-/Goals-/Home-Abläufe nach Restore auf Datenbankebene (seit 01.12.2026 als Test geschrieben; eine Browserreise nach Restore ist dafür nicht vorgesehen) und die Sitzungsnachweise (abgelaufene Tokens, Refresh-Wiederverwendung, harter Schlüsselwechsel; [RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md)). Home-Abnahme mit fünf Personen, Cloudregion, Aufbewahrung, Hosting/Kosten, Hauptbranch-Integration und Beta erfordern Entscheidungen bzw. reale Durchführung: [V1_STATUS.md](product/V1_STATUS.md).

## Speicherorte

Alle relativen Pfade beziehen sich auf **`C:\Users\lucae\LifeIO`**.

| Inhalt                                               | Speicherort                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Diese Übergabe                                       | `docs/CLAUDE_HANDOFF.md`                                                                                       |
| Einstieg für Claude / gemeinsame Regeln              | `CLAUDE.md`, `AGENTS.md`                                                                                       |
| Fortsetzungsstand bis 01.12.2026 (Archiv)            | `docs/AUTONOMOUS_PROGRESS.md`                                                                                  |
| Produktumfang, Roadmap, offene V1-Abnahmen           | `README.md`, `docs/product/PRD.md`, `docs/product/ROADMAP.md`, `docs/product/V1_STATUS.md`                     |
| Architektur und Datenmodell                          | `docs/architecture/`                                                                                           |
| Einrichtung, Docker-Reparatur und Restore            | `docs/DEVELOPMENT.md`, `docs/LOCAL_SUPABASE.md`, `docs/RECOVERY_RUNBOOK.md`                                    |
| CSP- und Plan-Restore-Nachweise                      | `docs/CONTENT_SECURITY_POLICY_STATUS.md`, `docs/RECOVERY_PLAN_LINKS_STATUS.md`                                 |
| App-Routen, Feature-UI, wiederverwendbare UI         | `src/app/`, `src/features/`, `src/components/`                                                                 |
| Reine Fachregeln / privilegierter Servercode         | `src/domain/`, `src/server/`                                                                                   |
| Datenbankschema/Migrationen und lokale Konfiguration | `supabase/migrations/`, `supabase/config.toml`                                                                 |
| Werkzeuge und Restore-Szenarien                      | `scripts/`; aktuell besonders `isolated-database.mjs`, `recovery-calendar-edit.mjs`, `test-recovery-money.mjs` |
| Tests und CI                                         | `tests/`, `tests/tooling/`, `playwright.config.ts`, `vitest.config.ts`, `.github/workflows/ci.yml`             |
| Lokale Konfiguration                                 | `.env.local` (ignoriert; Inhalte nicht in Übergaben/Git ausgeben); `.env.example` enthält Platzhalter          |
| Lokale Logs, Nachweise und PR-Entwürfe               | `.cache/` (ignoriert, nicht durch Git gesichert)                                                               |
| Portable Hilfsprogramme                              | `.tools/` (ignoriert); GitHub CLI: `.tools/gh/2.101.0/bin/gh.exe`                                              |
| Vollständige lokale Git-Historie und Branches        | `.git/`; nicht nur den GitHub-Stand als Sicherung betrachten                                                   |
| Tatsächliche lokale Docker-Daten                     | Die beiden oben ausgeschriebenen VHDX-Pfade außerhalb des Repositorys                                          |

Aktuelle Protokolle unter `.cache/`:

```text
recovery-validated-ids-red-20261127.log          Reproduktion: 8 fehlgeschlagen, 12 bestanden
recovery-validated-ids-green-20261127.log        20 gezielte Fälle bestanden
recovery-validated-ids-lint-20261127.log
recovery-validated-ids-typecheck-20261127.log
recovery-validated-ids-test-20261127.log
recovery-validated-ids-test-tooling-20261127.log
recovery-validated-ids-build-20261127.log
recovery-validated-ids-format-check-20261127.log
recovery-validated-ids-restore-20261127.log      tatsächlicher Lauf blockiert, Exit 1
```

Vorbereitete, noch unveröffentlichte PR-Texte liegen ebenfalls in `.cache/`:

```text
recovery-calendar-edit-pr.md
recovery-preflight-pr.md
docker-recovery-plan-pr.md
db-doctor-safe-errors-pr.md
db-network-safety-pr.md
recovery-cleanup-safety-pr.md
recovery-validated-cleanup-ids-pr.md
```

Ältere Nachweise: `.cache/recovery-calendar-edit-*-20261116.log`, `.cache/recovery-preflight-*-20261119.log`, `.cache/db-doctor-safe-errors-*-20261123.log`, `.cache/db-network-*-20261124.log`, `.cache/recovery-cleanup-*-20261125.log`. Die PR-45-CI-Metadaten liegen in `.cache/recovery-task-completion-ci-43766027271.json` und `.cache/recovery-task-completion-ci-43766021704.json`. Das sind historische Belege, keine neuen Läufe.

## Werkzeuge und lokale Befehle

PowerShell, Node.js 24.13.1, festgelegtes pnpm 10.34.5. Der normale `pnpm`-PATH lieferte zuletzt 11.25.0; für Repository-Befehle den vorhandenen Corepack-Aufruf nutzen. Keine Paket-/Lockfileänderung nur zum Angleichen der lokalen Shell.

```powershell
Set-Location 'C:\Users\lucae\LifeIO'
git -c safe.directory=C:/Users/lucae/LifeIO status --short --branch
git -c safe.directory=C:/Users/lucae/LifeIO log -5 --oneline
& 'C:\Program Files\corepack.cmd' pnpm --version
& '.\.tools\gh\2.101.0\bin\gh.exe' auth status
& 'C:\Users\lucae\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe' info --format '{{.OSType}}'
```

Pflichtprüfungen nach Codeänderungen: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`; bei Werkzeugänderungen `pnpm test:tooling`, bei betroffenen Nutzerabläufen passende E2E-/Restore-Prüfungen. Mit `& 'C:\Program Files\corepack.cmd' pnpm <Befehl>` ausführen. Der lokale Wrapper `.cache/recovery-calendar-tools/pnpm.cmd` steht für Unterprozesse bereit; bei Restore-Aufrufen zusätzlich den Docker-Bin-Ordner nur temporär in PATH aufnehmen und PATH danach wiederherstellen.

Builds nur mit mindestens 2 GiB freier Reserve und temporärem `CIRCLE_NODE_TOTAL=3`; vorherigen Wert im `finally` wiederherstellen. Docker Desktop liegt unter `C:\Users\lucae\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`. Keine weitere Installation oder Neuinstallation ist mit dieser Übergabe autorisiert.

## Bestehende Grenzen

- Nur freigegebener V1-Umfang. Next.js App Router, React, TypeScript strict, pnpm, Tailwind/shadcn, Supabase/PostgreSQL und Zod; modularer Monolith. Vor Next.js-Änderungen relevante lokale Guides in `node_modules/next/dist/docs/` lesen.
- Echte KI-/OpenAI-Live-Tests sind ausdrücklich ausgesetzt. Keine bezahlten Buchungen, Zusatzcredits/Resets, öffentlichen Deployments, automatischen Main-Merges oder Nachrichten an Dritte ohne eigene Freigabe.
- Secrets, Tokens und Rohdaten aus Finanzen nicht in Git, Logs oder Übergaben schreiben. Für normale Nutzeroperationen keinen Service-Role-Client verwenden.
- Kein Reset echter Daten und keine pauschale Bereinigung als Ersatz für Restore oder Reparatur. Nur verifizierte eigene temporäre Ressourcen gezielt entfernen.
- Vor umfangreicher Codex-Arbeit aktuelle Nutzungslimits prüfen; unter 10 % Rest in einem Fenster oder bei gesperrter regulärer Nutzung keinen umfangreichen neuen Schritt starten. Unbekannte Limits erlauben nur ein begrenztes Inkrement. Letzte Messung vor dem Codefix am 27.11.: 91 % kurz, 27 % Woche; das ist keine aktuelle Kontingentzusage.
- Unveränderte Blockaden nicht stündlich als neue Meldung oder neuer Nachweis darstellen. Sinnvolle Meilensteine, neue Fehler und konkret notwendige Entscheidungen mitteilen. Bei ausdrücklicher Pause stoppen; bei erschöpfter unabhängig ausführbarer V1-Arbeit verbleibende Entscheidungen einmal melden. Die Automation ist seit dem 01.12.2026 entfernt.
