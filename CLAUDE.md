# LifeOS – Einstieg für Claude Code

Regeln: [AGENTS.md](AGENTS.md). Produkt: [README](README.md), [PRD](docs/product/PRD.md), [Roadmap](docs/product/ROADMAP.md), offener V1-Umfang [V1_STATUS.md](docs/product/V1_STATUS.md). Setup und Befehle: [DEVELOPMENT.md](docs/DEVELOPMENT.md). Architektur: [SYSTEM.md](docs/architecture/SYSTEM.md). Betrieb/Restore-Übergabe: [CLAUDE_HANDOFF.md](docs/CLAUDE_HANDOFF.md), [AUTONOMOUS_PROGRESS.md](docs/AUTONOMOUS_PROGRESS.md). Git-Stand vor dem Weiterarbeiten prüfen.

## Stand (25.12.2026)

- Der gesamte Stapel #1–#50 ist seit dem 25.12.2026 in `main` integriert (Fast-Forward auf `9d465fb`, [CI grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/51843019407)); alle PRs sind gemergt. Neue Arbeit: eigener Branch auf `main`, nach grüner CI per Fast-Forward integrieren.
- V1-Abschluss (Plan: `docs/superpowers/plans/2026-12-25-v1-abschluss.md`): „Auf allen Geräten abmelden“, Fixkosten im ersten Monat entfernen, Fokus und Ansage beim Lesestatus, Eingaben vor der Hydration bleiben erhalten, Tests auf Firefox und iPhone/WebKit, axe-Prüfung, `pnpm check:deployment` und [DEPLOYMENT.md](docs/DEPLOYMENT.md). [CI vollständig grün](https://github.com/LucaEndrich2002/LifeIO/actions/runs/51854259343) auf `a7a7637`, danach in `main` integriert.
- CI-Aufbau: Job `check` (alles außer Auth-Browsertests), `auth-browser` je Gerät (`desktop-auth`, `mobile-auth`, `iphone-auth`), `audit`. Playwright-Fehler stehen als Annotation am Lauf und sind ohne GitHub-Anmeldung lesbar.
- Sicherheit: [SECURITY_REVIEW_STATUS.md](docs/SECURITY_REVIEW_STATUS.md). B1, B3, B4 und B5 behoben, B2 offen (Hosting), B6 angenommen. Die ignorierte `.env.local` enthält einen echten OpenAI-Schlüssel: nie ausgeben ([LOGS_SECRETS_LIMITS_STATUS.md](docs/LOGS_SECRETS_LIMITS_STATUS.md)).
- Hosting: kostenlose Testumgebung seit 26.12.2026 (Supabase und Vercel, Frankfurt, nur fiktive Daten, KI aus). [Ergebnis und Abweichungen](docs/DEPLOYMENT.md#testumgebung-vom-26122026); dort kein `supabase db push`. Adresse und Kennungen nicht ins öffentliche Repository.
- Abnahme-Zuordnung: [V1_ACCEPTANCE.md](docs/V1_ACCEPTANCE.md). Datenflüsse: [DATA_FLOWS.md](docs/DATA_FLOWS.md). Entwürfe, nicht erprobt: [Beta-Betrieb](docs/BETA_OPERATIONS_DRAFT.md), [Datenschutzhinweis](docs/PRIVACY_NOTICE_DRAFT.md), [Aufbewahrung](docs/RETENTION_DELETION_DRAFT.md), [Wiederanlauf](docs/PRODUCTION_RECOVERY_DRAFT.md).

## Entscheidungen

- Design A „Klarer Kompass“: Quelle [DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md), [MASTER.md](design-system/lifeos/MASTER.md), Spec `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md`. Funktionen, Routen, testrelevante Texte, IDs unverändert; bewusst geänderte sichtbare Texte stehen in DESIGN_SYSTEM.md.
- 404 rendert ohne Shell, aber mit eigener `main`: Die Root-`not-found` ersetzt bei `notFound()` auch das Konto-Layout; Tests prüfen 404-Seiten über `getByRole("main")`.
- Kontolöschung über `delete_own_account()` (`security definer`, keine Argumente, nur `auth.uid()`, verlangt Passwort-Anmeldung der letzten 5 Minuten über JWT-`amr`); kein Service-Role-Client in der App. Daten folgen den Cascades.
- E-Mail-Bestätigung (`confirmEmail`) und Wiederherstellungscode (`verifyRecovery`) setzen das eingegebene Passwort im selben Schritt, weil Supabase Auth bei erneuter Registrierung das Passwort der ersten, unbestätigten behält und ein Wiederherstellungscode ein unbestätigtes Konto ebenfalls bestätigt; bei Fehlschlag weiter auf `/account/password?notice=password-not-set`, nie abmelden. Cloud-Mailvorlagen nur mit `{{ .Token }}`, ohne `{{ .ConfirmationURL }}`.
- Passwortänderung verlangt das aktuelle Passwort (erneute Anmeldung wie bei der Kontolöschung), außer in den ersten 15 Minuten einer Session aus einem E-Mail-Code (JWT-`amr` `otp`, fail-closed). Sitzungscookies nur über `sessionCookieOptions` (`HttpOnly`, `Secure` bei HTTPS, höchstens 30 Tage, rollierend) in beiden `setAll`-Adaptern, weil `@supabase/ssr` `cookieOptions.maxAge` ignoriert.
- Gelöschte Einnahmen, einmalige Ausgaben und Budgets: Inhalt physisch gelöscht, die ID bleibt in `money_removals`; `mutate_money`/`mutate_budget` lehnen ein `create` mit gemerkter ID mit 40001 ab (B4, `20261201090000_money_removals.sql`). Neue Tabellen ändern Inventar (`security-posture.test.ts`, `ownedTables`, `scripts/test-restore.mjs`, `tests/recovery/*.sql`) und Typen. Neue Funktionen ändern die Listen in `security-posture.test.ts` (`definerApi`, `invokerApi` oder die internen) und die Funktionszahl in `scripts/test-restore.mjs`.
- Formularfelder nur über `src/components/ui/field.tsx`/`control.tsx`: Sie melden vor der Hydration Eingegebenes als Änderung. Formulare mit mehreren Werten in einem State brauchen deshalb `setValues((current) => …)`. Formulare mit gespeicherten Daten brauchen `autoComplete="off"`, sonst gelten nach „Zurück“ alte Browserwerte als Eingabe und überschreiben neuere (Wächter: `src/features/form-restoration.test.ts`).
- Fixkosten sind nur entfernbar, bis ihr erster Monat vorbei ist (`20261225090000_fixed_cost_removal.sql`); „bekannt“ sind Fixkosten mit gespeichertem Eintrag oder, ab dem Startmonat der Einrichtung, durch die Angabe „Ich habe keine Fixkosten“ (`onboarding.no_fixed_costs_at`, `set_no_fixed_costs`, `20261231090000_no_fixed_costs.sql`). Sparraten: Begonnene Raten werden nie gelöscht, geplante ersetzt eine Änderung (`20261229180000_planned_rate_correction.sql`); die Rate des laufenden Monats nimmt bis zum Monatsende einen berichtigten Betrag an (`20261231180000_running_rate_correction.sql`, OPEN_DECISIONS 21h).
- Speichernde Formulare übergeben ihre Server Action an `useSaveAction` (`src/components/ui/use-save-action.ts`), nicht direkt an `useActionState`: Bleibt die Antwort aus (Funkloch, neue Version), meldet das Formular das und behält Eingaben und ID für die sichere Wiederholung, statt der Fehlerseite zu weichen. Der Server rendert weiter die reine Action, damit das Formular vor der Hydration absendbar bleibt. Anmelde-, Passwort-, Abmelde-, Lösch-, KI- und Hinweisformulare nutzen den Hook nicht. Eine Action hinter dem Hook wirft bei gestörtem Auth nicht, sondern gibt `sessionUnavailable` zurück (`formIdentity()`); geworfen, erschiene der Fall als „nicht bestätigt“.
- `/_next/image` abgeschaltet (`images.unoptimized`), Proxy nimmt nur `/_next/static` aus. Kein `viewportFit: "cover"` (Begründung in DESIGN_SYSTEM.md). Dependabot bewusst nicht aktiv; stattdessen CI-Job `audit` bei jedem Push und dieselben Schritte montags 04:23 UTC im Workflow „Dependency audit“ (`.github/workflows/audit.yml`; eigene Datei, weil die Concurrency-Gruppe von `ci.yml` sonst Push-Läufe abbräche; Action-Versionen in beiden Dateien gleich halten).
- Nur Claude arbeitet am Repo; die Codex-Automation ist entfernt (01.12.2026).
- Arbeitskopie `C:\Users\lucae\LifeIO` (NTFS). `D:\Luca\LifeIO` ist FAT32 mit defektem `node_modules`: nur per `git fetch` spiegeln. Keine neue Abhängigkeit ohne Rückfrage; einzige Ergänzung am 25.12.2026: `@axe-core/playwright` (nur Tests).

## Offene Punkte

- Entschieden am 25.12.2026 im Auftrag des Nutzers: alle 23 Punkte in [OPEN_DECISIONS.md](docs/OPEN_DECISIONS.md), u. a. nur Eingeladene, Frankfurt, KI in der Beta aus, keine Löschfristen, `main` ist der Produktionsstand. Zeile 21g („Ich habe keine Fixkosten“) kam am 31.12.2026 dazu: vom Nutzer bejaht, die Einzelheiten hat Claude festgelegt, einzeln bestätigt sind sie nicht. Zeile 21h (Sparrate im laufenden Monat berichtigen) hat Claude am selben Tag im Rahmen der Übertragung entschieden; bestätigt ist sie nicht.
- Braucht den Nutzer: Tarife bei Supabase und Vercel, Mailanbieter, Domain, GitHub-Verbindung in Vercel, Rechtsprüfung, fünf Testpersonen für J05 ([Anleitung](docs/HOME_COMPREHENSION_TEST.md)), Blick auf ein echtes iPhone (Safe-Area), Sicherungsziel und Reparatur für den lokalen Docker.
- Danach möglich: Mailversand mit Registrierung und Wiederherstellung per Code, dann das Beta-Projekt nach [DEPLOYMENT.md](docs/DEPLOYMENT.md). Restumfang: [V1_STATUS.md](docs/product/V1_STATUS.md).
- Ausgesetzt auf Nutzerwunsch: Abnahme echter KI-Antworten.

## Starten

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev          # http://127.0.0.1:3000, Vorschau ohne Datenbank
corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test
corepack pnpm build && corepack pnpm test:e2e   # Playwright braucht `pnpm` im PATH (Corepack-Shim)
```

`pnpm` selbst liegt nicht im PATH, Corepack löst 10.34.5 auf. `next dev` schreibt `next-env.d.ts` auf die Dev-Variante (`.next/dev/types`) um; eingecheckt bleibt die Build-Variante, vor Commits `git diff next-env.d.ts` prüfen. Kontobereich (`/account/*`) braucht lokale Supabase (`pnpm db:start`, Docker). Jede Aufgabe klein halten: Code verstehen, freigegebenen Umfang umsetzen, Checks laufen lassen, Diff prüfen, offene Punkte berichten.
