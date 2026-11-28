# V1-Restarbeiten ohne Nutzerentscheidung – Plan

**Ziel:** Alle offenen V1-Punkte erledigen, die weder eine Produktentscheidung, ein Konto, echte Testpersonen noch Docker brauchen. Grundlage ist die geprüfte Restliste vom 28.11.2026 (67 Punkte).

**Branch:** `claude/v1-restarbeiten-20261128` auf `claude/security-deps-20261127`. Kein Push und kein Merge ohne Zustimmung, keine Dateien löschen, keine neue Abhängigkeit.

**Prüfung:** Lokal Lint, Typecheck, Unit- und Werkzeugtests, Formatprüfung, Build und öffentliche E2E. Was die Datenbank braucht (Integrationstests, Auth-E2E, Restore-Proben), läuft nur in CI und ist erst nach einem freigegebenen Push geprüft.

## Aufgaben

1. **Sicherheitsprüfung** der 15 Server-Action-Dateien und aller `security definer`-Funktionen: Validierung, Identitäts- und Eigentümerprüfung, Fehlerbehandlung. Ergebnis in `docs/SECURITY_REVIEW_STATUS.md`; bestätigte Befunde test-first beheben.
2. **Kleine Fixes, test-first:** `src/app/global-error.tsx`; `images: { unoptimized: true }`; doppelte Statuszeile auf `/account` nach Passwortwechsel und Profilspeichern.
3. **Überlauf-Tests** für 768, 1024 und 1440 px auf öffentlichen Seiten (lokal) und Kontoseiten (Auth-E2E, nur CI).
4. **Kontolöschung:** Oberfläche unter `/account`, Server Action mit Passwortbestätigung, Datenbankfunktion für das eigene Konto, Integrations- und Browsertest.
5. **Doku:** veraltete Stellen korrigieren; Liste der kosmetischen Redesign-Restpunkte nachtragen; Datenflüsse; Entwurf Aufbewahrung/Löschung; Funktionsabnahme R01–R14 → Tests; Abnahme Prompt-Injection-Grenzen; Entwurf produktiver Wiederanlauf/Rückfall; Secret-Scan der Git-Historie mit Bordmitteln.
6. **Sonstiges:** PR-Text für `codex/claude-handoff-20261127`; `.github/dependabot.yml` (wirkt erst auf `main`).
7. **Abschluss:** Gesamtprüfung, unabhängiges Code-Review, `CLAUDE.md`.

## Entscheidungen ohne Rückfrage (Rulings)

- `/_next/image` abschalten statt testen: `next/image` ist ungenutzt, die Abschaltung entfernt eine ungetestete Angriffsfläche. Kosten bei Irrtum: eine Zeile zurücknehmen.
- Safe-Area: kein `viewportFit: "cover"`. Ohne `cover` hält der Browser den unsicheren Bereich selbst frei; mit `cover` müssten Kopfzeile und Seitenränder ebenfalls Insets bekommen, was sich ohne Gerät nicht prüfen lässt. `.safe-bottom` bleibt für einen späteren `cover`-Einsatz. Kosten bei Irrtum: Navigation liegt auf dem iPhone unter dem Home-Indikator; Gerätetest bleibt offen.
- Kontolöschung über eine `security definer`-Funktion, die nur das Konto von `auth.uid()` löscht, statt über einen Service-Role-Client (Handoff-Regel: kein Service-Role-Client im Normalbetrieb). Daten verschwinden über die vorhandenen `on delete cascade`-Ketten.

## Nicht in diesem Plan

Produktentscheidungen (O02, O07, O08, Beta-Zugang, Browser, Funktionsgrenzen), Konten und Hosting, Home-Studie und Beta mit Personen, echte KI-Antworten, Docker-Reparatur, PRs und Merges, Sitzungs- und Restore-Nachweise, die nur mit Datenbank gebaut und geprüft werden können.
