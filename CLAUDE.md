# LifeOS – Einstieg für Claude Code

Regeln: [AGENTS.md](AGENTS.md). Produkt: [README](README.md), [PRD](docs/product/PRD.md), [Roadmap](docs/product/ROADMAP.md), offener V1-Umfang [V1_STATUS.md](docs/product/V1_STATUS.md). Setup und Befehle: [DEVELOPMENT.md](docs/DEVELOPMENT.md). Architektur: [SYSTEM.md](docs/architecture/SYSTEM.md). Betrieb/Restore-Übergabe: [CLAUDE_HANDOFF.md](docs/CLAUDE_HANDOFF.md), [AUTONOMOUS_PROGRESS.md](docs/AUTONOMOUS_PROGRESS.md). Git-Stand vor dem Weiterarbeiten prüfen.

## Stand (27.11.2026)

- Branch `claude/redesign-klarer-kompass` (auf `codex/claude-handoff-20261127`, Code-Basis `d1a8f5e`): komplettes Redesign „Klarer Kompass“ bis Commit `97fb8b7` (zuletzt: 404-Seite mit eigener `main`-Landmark). Tokens/Schriften (`src/app/globals.css`, `src/app/layout.tsx`), 15 Primitives in `src/components/ui/`, eine `AppShell` (preview/account/auth), alle Screens unter `src/features/*` migriert. Funktion, Texte, Rollen, IDs, Test-IDs und Routen unverändert.
- Branch `claude/security-deps-20261127` (auf dem Redesign-Branch): `761ed69` hebt `next` 16.3.5 → 16.4.6, `eslint-config-next` 16.4.6, `zod` 4.6.7 (transitiv `sharp` 0.35.5, `source-map-js` 1.2.4); `c11ccb3` hebt `vite` 8.4.0, `vitest` 5.1.2 (transitiv `undici` 7.30.2). `pnpm audit --prod` vorher 3 kritisch / 5 hoch / 11 mittel / 1 niedrig, danach keine Befunde. `pnpm audit` gesamt vorher zusätzlich 17 Dev-Befunde, danach ein mittlerer: `minimatch` 10.2.6 über `eslint-config-next` → `@typescript-eslint/typescript-estree` (nur Lint-Werkzeug, Fix nur upstream); `baefa8d` ist der 404-Fix (Cherry-pick von `97fb8b7`). Details: [LOGS_SECRETS_LIMITS_STATUS.md](docs/LOGS_SECRETS_LIMITS_STATUS.md).
- Lokal grün (beide Branches): `lint`, `typecheck`, `test` (266), `test:tooling`, `build`, `format:check`, öffentliche E2E 16/16 (1280 px und 375 px, hell/dunkel, CSP).
- CI (`Quality`, läuft bei jedem Push): erster Lauf am 28.11. scheiterte auf beiden Branches in Schritt 22 `pnpm test:recovery:money` (`scripts/recovery-budget-links.mjs:336`: fehlende `main`-Landmark der 404-Seite, Fix `97fb8b7`/`baefa8d`); nach dem Fix bestanden beide Läufe alle Schritte, darunter Restore-Proben, der Kalender-Restore-Nachweis (`pnpm test:recovery:money`) und die 124 Auth-E2E unter Next 16.4.6: [Redesign](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974648), [Security](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974630). Damit ist auch der Server-Action-Pfad in CI geprüft; nur `/_next/image` bleibt ungetestet.
- Beide Branches am 28.11.2026 mit Zustimmung des Nutzers nach `origin` gepusht, inklusive Vorgeschichte (die 13 älteren, bis dahin nur lokalen Codex-Commits aus der Tabelle in CLAUDE_HANDOFF.md). Nichts gemerged, keine PRs.

## Entscheidungen

- Design A „Klarer Kompass“ (aus drei Vorschlägen): Papierweiß `#F7F5F0`, Tinte `#1C2321`, Tiefgrün `#1F5C45`, Bedeutungsfarben success/warning/destructive mit Soft-Flächen, Radius 12 px, keine Schatten; Fraunces (Titel, Kennzahlen) + Inter über `next/font/google`, beim Build selbst gehostet. Quelle: [DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md), [MASTER.md](design-system/lifeos/MASTER.md), Spec `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md` (Anhang = Testvertrag), Plan `docs/superpowers/plans/2026-11-27-redesign-klarer-kompass.md`.
- Inhaltsbreiten: `max-w-6xl` Dashboards, `max-w-4xl` Listen, `max-w-2xl` Formulare. 404 rendert ohne Shell, aber mit eigener `main`-Landmark: Die Root-`not-found` ersetzt bei `notFound()` auch das Konto-Layout, eine zweite `main` entsteht nicht; Restore-Skripte und Auth-E2E prüfen 404-Seiten über `getByRole("main")` (CI-Befund 28.11.2026). Kontraste werden durch `src/app/globals.test.ts` geprüft.
- Arbeitskopie ist `C:\Users\lucae\LifeIO` (NTFS). `D:\Luca\LifeIO` ist eine FAT32-Kopie mit defektem `node_modules`: dort nicht installieren oder bauen, nur per `git fetch` spiegeln.
- Keine neue Abhängigkeit. Primitives statt Einzelklassen; keine Roh-Hexwerte, keine `[arbitrary]`-Werte außer in `globals.css`-Utilities.

## Offene Punkte

- Docker-Engine nicht erreichbar, `gh` abgemeldet, Backup-Ziel offen: Schritte 2–5 in CLAUDE_HANDOFF.md („Konkrete Fortsetzung“) unverändert.
- Übrige veraltete Pakete laut `pnpm outdated` (u. a. `lucide-react` 1.82, `@playwright/test` 1.65, `jsdom` 31, ESLint 10, TypeScript 7, Supabase CLI 3, `@types/node` 26) bewusst nicht angehoben; einziger offener Audit-Befund ist `minimatch` (Dev, siehe Stand). Playwright-Browser gehören zur installierten 1.63.
- Optional, nicht Teil des Branches: `images: { unoptimized: true }` in `next.config.ts`, da `next/image` ungenutzt ist und `/_next/image` sonst erreichbar und ungetestet bleibt.
- Home-Studie: Aufnahmen unter `.cache/home-study/` zeigen das alte Design; vor einer Durchführung `pnpm test:home:prepare` neu laufen lassen.
- 768/1024/1440 px am 27.11. manuell im Dev-Server ohne Überlauf geprüft, nicht automatisiert; visuelle Kontrolle der `/account/*`-Seiten offen.
- Kosmetische Restpunkte des Abschluss-Reviews (z. B. doppeltes `role=status` auf `/account` nach Passwortwechsel, war schon vorher so) sind in DESIGN_SYSTEM.md „Prüfstand“ gelistet.

## Nächste Schritte (Reihenfolge)

1. PRs für `claude/redesign-klarer-kompass` und `claude/security-deps-20261127` eröffnen (Nutzer-Freigabe nötig; `gh` abgemeldet).
2. Handoff-Schritte: Docker datenerhaltend reparieren, GitHub anmelden, lokale Codex-Inkremente als PRs (der Kalender-Restore-Nachweis lief am 28.11. in CI).
3. Danach nächster begrenzter V1-Sicherheits-/Betriebsschritt aus V1_STATUS.md; keine späteren Produktphasen.

## Starten

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev          # http://127.0.0.1:3000, Vorschau ohne Datenbank
corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test
corepack pnpm build && corepack pnpm test:e2e   # Playwright braucht `pnpm` im PATH (Corepack-Shim)
```

`pnpm` selbst liegt nicht im PATH, Corepack löst 10.34.5 auf. `next dev` schreibt `next-env.d.ts` auf die Dev-Variante (`.next/dev/types`) um; eingecheckt bleibt die Build-Variante, vor Commits `git diff next-env.d.ts` prüfen. Kontobereich (`/account/*`) braucht lokale Supabase (`pnpm db:start`, Docker). Jede Aufgabe klein halten: Code verstehen, freigegebenen Umfang umsetzen, Checks laufen lassen, Diff prüfen, offene Punkte berichten.
