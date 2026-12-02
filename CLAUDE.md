# LifeOS – Einstieg für Claude Code

Regeln: [AGENTS.md](AGENTS.md). Produkt: [README](README.md), [PRD](docs/product/PRD.md), [Roadmap](docs/product/ROADMAP.md), offener V1-Umfang [V1_STATUS.md](docs/product/V1_STATUS.md). Setup und Befehle: [DEVELOPMENT.md](docs/DEVELOPMENT.md). Architektur: [SYSTEM.md](docs/architecture/SYSTEM.md). Betrieb/Restore-Übergabe: [CLAUDE_HANDOFF.md](docs/CLAUDE_HANDOFF.md), [AUTONOMOUS_PROGRESS.md](docs/AUTONOMOUS_PROGRESS.md). Git-Stand vor dem Weiterarbeiten prüfen.

## Stand (01.12.2026)

Branch-Stapel über PR #45 (`codex/recovery-task-completion`), seit dem 01.12.2026 als PRs #46–#49; `main` enthält nur den ersten Commit, #1–#49 sind offen:

| Branch                            | Inhalt                                                                                                                                                                                                 | GitHub / CI                                                                                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `codex/claude-handoff-20261127`   | 13 Codex-Commits nach #45 (`4109858`–`8000444`)                                                                                                                                                        | gepusht, [CI grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46153299329), [PR #46](https://github.com/LucaEndrich2002/LifeIO/pull/46)               |
| `claude/redesign-klarer-kompass`  | Redesign „Klarer Kompass“ bis `97fb8b7`; 404 mit eigener `main`-Landmark                                                                                                                               | gepusht, [CI grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974648), [PR #47](https://github.com/LucaEndrich2002/LifeIO/pull/47)               |
| `claude/security-deps-20261127`   | `next` 16.4.6, `zod` 4.6.7, `vite` 8.4.0, `vitest` 5.1.2; `baefa8d` = 404-Fix; Doku bis `fb35c8c`                                                                                                      | gepusht, [CI grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46117092839), [PR #48](https://github.com/LucaEndrich2002/LifeIO/pull/48)               |
| `claude/v1-restarbeiten-20261128` | Kontolöschung, Fix Vorab-Registrierung, globale Fehlerseite, `/_next/image` aus, Statuszeile, Breiten-Tests, CI-Job `audit`, Doku-Paket (Plan: `docs/superpowers/plans/2026-11-28-v1-restarbeiten.md`) | gepusht bis `e03e761`, [CI grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46932202029), [PR #49](https://github.com/LucaEndrich2002/LifeIO/pull/49) |
| `claude/v1-haertung-20261201`     | V1-Härtung: Statuszeile, Wiederherstellungscode, B3, B4, B5, Sitzungsnachweise, Restore-Lücken (Plan: `docs/superpowers/plans/2026-12-01-v1-haertung.md`)                                              | gepusht bis `fc9d5f1`, [CI rot](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46932211669) in der Restore-Probe; Fix lokal; kein PR                      |

- Seit 02.12.2026 enthält PR #49 auch `658c091`, `b7faf47`, `10ea107` und `e03e761` (Codex-Übernahme und FieldError). Darauf liegt `claude/v1-haertung-20261201`; dessen Commits nach `fc9d5f1` (`91c2c02`–`0f87641`: Doku-Verweise, Fehlerortung der isolierten Proben, `auth.jwt()` in der Restore-Probe) sind lokal und nicht gepusht.
- Lokal grün auf `claude/v1-haertung-20261201`: `format:check`, `lint`, `typecheck`, `test` (334), `test:tooling` (109), `build`, öffentliche E2E 19 (+1 nur Desktop).
- Erster CI-Lauf der Härtung ([46932211669](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46932211669), `fc9d5f1`): Unit, öffentliche E2E und Integrationstests (auch B4, B5 und Sitzungstokens) bestanden. Die Restore-Probe scheiterte in der Schreibprobe auf der Quelle: `delete_own_account()` ruft `auth.jwt()`, das im reinen Image fehlt (GoTrue legt es an). Fix `496bf7c` legt GoTrues Definition vor den Migrationen an; seit `5427040` nennen die isolierten Proben bei SQL-Fehlern Eingabezeile, SQLSTATE und PL/pgSQL-Zeile, nie Daten. Migrations- und Auth-Restore-Proben und Auth-E2E liefen noch nicht.
- CI auf `df5eb83` grün (alle 31 Schritte und `audit`): `tests/integration/account-deletion.test.ts` (die Funktion darf `auth.users` löschen, alle 15 Tabellen leer), Allowlist in `tests/integration/security-posture.test.ts`, Restore-, Migrations- und Auth-Restore-Proben, Auth-E2E mit Kontolöschung, Vorab-Registrierung, Statuszeile, Registrierung mit Passwort und `layout-widths.spec.ts`. Die zwei Läufe davor scheiterten an Testfehlern: `ownedRows` zählte über den Service-Schlüssel, jetzt über `psql` wie die übrigen Fixtures (`2cb9cba`); die Restore-Probe erwartete 28 statt 29 Funktionen (`df5eb83`).
- Sicherheitsprüfung (statisch, mit Gegenprüfung) und Code-Review: [SECURITY_REVIEW_STATUS.md](docs/SECURITY_REVIEW_STATUS.md). B1 behoben einschließlich Restrisiko Wiederherstellungscode (seit 01.12.); B3, B4 und B5 im Code behoben; die Integrationstests zu B4 und B5 bestanden in CI (46932211669). Die Auth-E2E-Nachweise für das B1-Restrisiko und B3 sowie die Proben stehen aus. B2 offen (Hosting), B6 angenommen. Secret-Scan der Historie: nichts committet; die ignorierte `.env.local` enthält einen echten OpenAI-Schlüssel ([LOGS_SECRETS_LIMITS_STATUS.md](docs/LOGS_SECRETS_LIMITS_STATUS.md)).
- Neue Doku: [DATA_FLOWS.md](docs/DATA_FLOWS.md), [RETENTION_DELETION_DRAFT.md](docs/RETENTION_DELETION_DRAFT.md) (Entwurf, Entscheidungen offen), [V1_ACCEPTANCE.md](docs/V1_ACCEPTANCE.md), [PRODUCTION_RECOVERY_DRAFT.md](docs/PRODUCTION_RECOVERY_DRAFT.md) (Entwurf, nicht erprobt). Die PR-Texte (außerhalb des Repos in `D:\Luca\PR-Texte`) wurden vor dem Eröffnen gegen die Branches geprüft und an sieben Stellen korrigiert.
- PR-CI am 01.12.2026 grün: #46 [46703799752](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46703799752), #47 [46704058356](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46704058356), #48 [46704270439](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46704270439), #49 [46704445052](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46704445052) mit `audit`.
- Codex: Die Automation `lifeos-selbst-ndig-weiterentwickeln` ist am 01.12.2026 auf Wunsch des Nutzers entfernt (Status `DELETED` in `~/.codex/sqlite/codex.db` und `codex-dev.db`, Sicherung in `D:\Luca\Backups\codex-20261201`); Codex arbeitet nicht mehr am Projekt. Ihre zwei letzten Commits sind übernommen: `658c091` (Doku-Abgleich der CI-Nachweise, vorher `ed303e1`) und `b7faf47` (Fehlermeldung am Bestätigungsfeld der Kontolöschung, vorher `8e971c9`).

## Entscheidungen

- Design A „Klarer Kompass“: Quelle [DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md), [MASTER.md](design-system/lifeos/MASTER.md), Spec `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md`. Funktionen, Routen, testrelevante Texte, IDs unverändert; bewusst geänderte sichtbare Texte stehen in DESIGN_SYSTEM.md.
- 404 rendert ohne Shell, aber mit eigener `main`: Die Root-`not-found` ersetzt bei `notFound()` auch das Konto-Layout; Tests prüfen 404-Seiten über `getByRole("main")`.
- Kontolöschung über `delete_own_account()` (`security definer`, keine Argumente, nur `auth.uid()`, verlangt Passwort-Anmeldung der letzten 5 Minuten über JWT-`amr`); kein Service-Role-Client in der App. Daten folgen den Cascades.
- E-Mail-Bestätigung (`confirmEmail`) und Wiederherstellungscode (`verifyRecovery`) setzen das eingegebene Passwort im selben Schritt, weil Supabase Auth bei erneuter Registrierung das Passwort der ersten, unbestätigten behält und ein Wiederherstellungscode ein unbestätigtes Konto ebenfalls bestätigt; bei Fehlschlag weiter auf `/account/password?notice=password-not-set`, nie abmelden. Cloud-Mailvorlagen nur mit `{{ .Token }}`, ohne `{{ .ConfirmationURL }}`.
- Passwortänderung verlangt das aktuelle Passwort (erneute Anmeldung wie bei der Kontolöschung), außer in den ersten 15 Minuten einer Session aus einem E-Mail-Code (JWT-`amr` `otp`, fail-closed). Sitzungscookies nur über `sessionCookieOptions` (`HttpOnly`, `Secure` bei HTTPS, höchstens 30 Tage, rollierend) in beiden `setAll`-Adaptern, weil `@supabase/ssr` `cookieOptions.maxAge` ignoriert.
- Gelöschte Einnahmen, einmalige Ausgaben und Budgets: Inhalt physisch gelöscht, die ID bleibt in `money_removals`; `mutate_money`/`mutate_budget` lehnen ein `create` mit gemerkter ID mit 40001 ab (B4, `20261201090000_money_removals.sql`). Neue Tabellen ändern Inventar (`security-posture.test.ts`, `ownedTables`, `scripts/test-restore.mjs`, `tests/recovery/*.sql`) und Typen.
- `/_next/image` abgeschaltet (`images.unoptimized`), Proxy nimmt nur `/_next/static` aus. Kein `viewportFit: "cover"` (Begründung in DESIGN_SYSTEM.md). Dependabot bewusst nicht aktiv; stattdessen CI-Job `audit`.
- Nur Claude arbeitet am Repo; die Codex-Automation ist entfernt (01.12.2026).
- Arbeitskopie `C:\Users\lucae\LifeIO` (NTFS). `D:\Luca\LifeIO` ist FAT32 mit defektem `node_modules`: nur per `git fetch` spiegeln. Keine neue Abhängigkeit ohne Rückfrage.

## Offene Punkte

- Vollständige Restliste (67 Punkte, mit Zuständigkeit): `D:\Luca\Restarbeiten-V1.md`; fortgeschrieben in [V1_STATUS.md](docs/product/V1_STATUS.md).
- Braucht den Nutzer: Push der lokalen Fix-Commits auf `claude/v1-haertung-20261201` freigeben, dann CI prüfen und PR für die Härtung eröffnen; Merges des Stapels #1–#49 und weitere Pushes (`gh` abgemeldet), Docker-Sicherungsziel und Reparatur, KI in der Beta ja/nein (+ OpenAI-Guthaben), Produktentscheidungen (O02, O07 Region/Empfänger, O08, Beta-Zugang, Browser, Funktionsgrenzen), Aufbewahrung, Hosting-Konten, Testpersonen.
- Offene Entscheidungen zu Sitzungs-Restrisiken: Das vorletzte Refresh-Token erhält ohne Zeitgrenze das aktive zurück; der JWKS-Cache im Proxy hält einen widerrufenen Schlüssel bis zu zehn Minuten ([SECURITY_REVIEW_STATUS.md](docs/SECURITY_REVIEW_STATUS.md), „Sitzungen, Tokenablauf und Signierschlüssel“).
- Cloud-Aufgaben vor der Freigabe (Mailvorlagen nur `{{ .Token }}`, „Secure password change“, Sitzungs- und Schlüsselwerte, Sitzungsende nach Restore, Kontolöschung): [V1_STATUS.md](docs/product/V1_STATUS.md), Zeile „Hosting“.
- Sichtprüfung der Konto-Seiten über CI-Screenshots (Artefakt `playwright-report`, 7 Tage); Safe-Area auf einem iPhone.

## Nächste Schritte (Reihenfolge)

1. Push der Fix-Commits auf `claude/v1-haertung-20261201` freigeben, CI abwarten, weitere Fehler aus CI beheben, dann PR für die Härtung mit Basis `claude/v1-restarbeiten-20261128` (Text: `D:\Luca\PR-Texte\pr-v1-haertung.md`) und die Doku mit den CI-Ergebnissen abgleichen.
2. Den Stapel #1–#49 und den Härtungs-PR in Reihenfolge integrieren (#46–#49 nach #45), danach `main` voll prüfen.
3. Nutzerentscheidungen aus „Offene Punkte“ einholen, dann Hosting und Beta laut V1_STATUS.md.

## Starten

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev          # http://127.0.0.1:3000, Vorschau ohne Datenbank
corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test
corepack pnpm build && corepack pnpm test:e2e   # Playwright braucht `pnpm` im PATH (Corepack-Shim)
```

`pnpm` selbst liegt nicht im PATH, Corepack löst 10.34.5 auf. `next dev` schreibt `next-env.d.ts` auf die Dev-Variante (`.next/dev/types`) um; eingecheckt bleibt die Build-Variante, vor Commits `git diff next-env.d.ts` prüfen. Kontobereich (`/account/*`) braucht lokale Supabase (`pnpm db:start`, Docker). Jede Aufgabe klein halten: Code verstehen, freigegebenen Umfang umsetzen, Checks laufen lassen, Diff prüfen, offene Punkte berichten.
