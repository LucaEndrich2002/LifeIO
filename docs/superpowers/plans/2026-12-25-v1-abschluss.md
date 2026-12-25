# V1-Abschluss ohne Nutzerzugang – Plan

> **Für ausführende Agenten:** Umsetzung Aufgabe für Aufgabe, test-first. Jede Aufgabe ändert nur ihre Dateien und committet nicht selbst.

**Ziel:** Alles schließen, was bis zur Beta noch ohne Konto, Testpersonen oder rechtliche Entscheidung möglich ist, und das Hosting so vorbereiten, dass nur noch Zugangsdaten und Entscheidungen fehlen.

**Grundlage:** `docs/product/V1_STATUS.md` (offene Arbeitspakete, Backlog), PRD §6 (Bedienbarkeit, Darstellung), Restliste des Projektinhabers (67 Punkte).

**Branch:** `claude/v1-abschluss-20261225` auf `main` (`9d465fb`, Stapel #1–#50 integriert).

## Globale Vorgaben

- Kleinste vollständige Änderung. Kein Service-Role-Client im App-Code. Deutsche Oberflächentexte. Testrelevante Texte, Rollen und IDs bleiben, außer die Aufgabe verlangt es.
- Keine neue Laufzeit-Abhängigkeit. Einzige neue Entwicklungsabhängigkeit: `@axe-core/playwright` (Task 3).
- Einzige Migration: `20261225090000_fixed_cost_removal.sql` (Task 7).
- Lokal prüfbar: `format:check`, `lint`, `typecheck`, `test`, `test:tooling`, `build`, `test:e2e`. Alles mit Datenbank läuft nur in CI, weil Docker lokal defekt ist.
- Keine Zugangsdaten, Schlüssel oder Finanzwerte in Ausgaben, Tests oder Doku. Rechtstexte bleiben als Entwurf mit Platzhaltern gekennzeichnet.

## Entscheidungen ohne Rückfrage

Der Nutzer hat am 25.12.2026 freigegeben, ohne Rückfragen weiterzuarbeiten. Festgelegt:

- **Alle Geräte abmelden** kommt in die Beta. Heute beendet nur ein Passwortwechsel fremde Sitzungen; der Knopf ist die direkte Gegenmaßnahme zum dokumentierten Restrisiko kopierter Refresh-Tokens. Die übrigen Funktionsgrenzen (Ziele löschen, Entnahmen, E-Mail ändern u. a.) bleiben offen für den Nutzer.
- **Browser:** Safari (WebKit) und Firefox werden in CI mitgeprüft, weil die Zielgruppe überwiegend auf Smartphones testet.
- **Lesestatus:** Der Fokus bleibt am Bedienelement, das Ergebnis steht in der einen Statuszeile der Seite.

## Aufgaben

### Task 1: Lesestatus umschalten ohne Fokusverlust

`src/features/notifications/*`, `tests/auth-e2e/notifications.spec.ts`. Nach „Als gelesen/ungelesen markieren“ bleibt der Fokus auf dem umgeschalteten Knopf desselben Hinweises. Verschwindet der Hinweis aus der Ansicht (Filter „Nur ungelesene“), geht der Fokus ohne Scrollen auf den benachbarten Hinweis, bei leerer Liste auf die Zählerzeile. Die Seite hat weiterhin höchstens ein `role="status"`; die jeweils letzte Meldung (Prüfung oder Umschalten) steht dort. Meldungen: „Hinweis als gelesen markiert.“ und „Hinweis als ungelesen markiert.“ Fehler bleiben als `alert` am Hinweis.

### Task 2: Auf allen Geräten abmelden

`src/server/auth-actions.ts`, `src/features/auth/sign-out-button.tsx`, `tests/auth-e2e/session-boundaries.spec.ts`. Zweiter Knopf „Auf allen Geräten abmelden“, `signOut({ scope: "global" })`, danach `/auth/login`. Auth-E2E: Eine zweite Sitzung desselben Kontos verliert den Zugriff.

### Task 3: Safari, Firefox und Barrierefreiheit in CI

`playwright.config.ts`, `playwright.auth.config.ts`, `tests/e2e/*`, `tests/auth-e2e/*`, `.github/workflows/ci.yml`. Öffentliche Fälle auf WebKit und Firefox; Auth-Fälle auf WebKit (iPhone) in einem eigenen parallelen Job. axe-Prüfung (WCAG 2.1 A/AA) der öffentlichen, der Auth- und der Kontoseiten, hell und dunkel.

### Task 4: Prüfskript für die Zielumgebung und Hosting-Anleitung

`scripts/check-deployment.mjs`, `tests/tooling/check-deployment.test.mjs`, `docs/DEPLOYMENT.md`. Das Skript prüft nur lesend und ohne geheime Schlüssel: HTTPS-Umleitung, HSTS, CSP mit frischer Nonce, Sicherheitsheader, Schutz von `/account`, `/_next/image`, die öffentlichen Supabase-Auth-Einstellungen, den Signierschlüssel und dass Tabellen ohne Anmeldung nichts liefern. Die Anleitung führt durch Supabase Cloud und Vercel.

### Task 5: Betriebs-, Beta- und Datenschutzentwürfe, Entscheidungsliste

`docs/BETA_OPERATIONS_DRAFT.md`, `docs/PRIVACY_NOTICE_DRAFT.md`, `docs/OPEN_DECISIONS.md`. Je offene Entscheidung eine Empfehlung mit Begründung und Folge.

### Task 7: Irrtümliche Fixkosten entfernen (nachträglich aufgenommen)

`mutate_fixed_cost` erhält die Operation `remove`, bis der erste Monat des Eintrags vorbei ist. Eine entfernte Änderung bringt die vorherige Fassung zurück; die ID bleibt in `money_removals` gesperrt. Ohne verbliebenen Eintrag gelten Fixkosten wieder als unbekannt. Grund: Nach der Einrichtung ließ sich ein Tippfehler im ersten Monat nie mehr korrigieren.

### Task 8: Eingaben vor dem Laden behalten (Fund aus Task 3)

Der iPhone-Lauf zeigte: Was jemand vor der Hydration tippt oder automatisch ausfüllen lässt, löschte React beim nächsten Tastendruck; „Anmelden“ blieb dann wirkungslos. `src/components/ui/control.tsx` meldet solche Werte einmal als Änderung, für alle Formulare.

### Task 6: Abschluss

Gesamtprüfung lokal und in CI, unabhängiges Review des Branches, Doku-Stand (`CLAUDE.md`, `V1_STATUS.md`, `V1_ACCEPTANCE.md`, `SECURITY_REVIEW_STATUS.md`), Integration nach `main`.

## Nicht in diesem Plan

Konten und Zahlungsdaten bei Supabase, Vercel, Mail- und Domainanbietern; Testpersonen; echte KI-Antworten; rechtliche Freigabe; Reparatur des lokalen Docker.
