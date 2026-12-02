# LifeOS – Sitzungsgrenzen

Stand: 28.10.2026. Begrenzter Nachweis der V1-Sicherheit; keine vollständige Authentifizierungs- oder Produktionsabnahme.

## Nachgewiesener Ablauf

`tests/auth-e2e/session-boundaries.spec.ts` prüft auf Desktop und Mobil die reale Profil-Server-Action im Produktionsbuild:

1. Ein angemeldeter Testnutzer speichert sein Profil. Der Test übernimmt die tatsächlich versendete Action-Kennung und den kodierten Request ausschließlich im Arbeitsspeicher, ohne Cookie-Header zu kopieren.
2. Derselbe direkte POST schreibt mit gültiger Sitzung nachweislich in die Datenbank. Diese positive Kontrolle verhindert einen falschen Sicherheitsnachweis durch eine ungültige Action-Kennung oder kaputte Kodierung.
3. Ein zweiter Tab hält ein bearbeitetes Formular offen. Nach ausdrücklicher Abmeldung im ersten Tab wird derselbe direkte POST mit dem aktuellen Cookie-Stand zur Anmeldung verwiesen. Der geschützte Profilstand bleibt erhalten.
4. Auch das Absenden des noch offenen Formulars führt zur Anmeldung und verändert das gespeicherte Profil nicht. Die Kontrolle liest über eine unabhängige gewöhnliche Nutzersitzung; kein Service-Role-Client wird für die geprüften Anwendungsoperationen verwendet.

Der installierte Next.js-Action-Handler übermittelt Fetch-Action-Weiterleitungen mit HTTP 200 und `x-action-redirect`. Der Test prüft deshalb diesen Weiterleitungsheader und die tatsächliche Datenbankwirkung. Die anfängliche Annahme HTTP 303 war für diese Fetch-Action falsch; die unveränderte Datenbank und der Login-Verweis wurden separat bestätigt.

## Direkte Aufgabenänderung und Eigentümer

`tests/auth-e2e/action-ownership.spec.ts` ergänzt auf Desktop und Mobil den direkten Abschluss einer bestehenden Aufgabe. Der Test übernimmt den echten POST aus dem Eigentümerformular, hält dessen erste Übertragung jedoch an, damit Aufgaben-ID und Revision für alle Wiederholungen aktuell bleiben.

- Ein anderer vollständig eingerichteter Nutzer sendet denselben POST. Er erhält eine generische Fehlermeldung ohne den privaten Aufgabentitel; weder die fremde noch seine eigene Kontrollaufgabe ändern sich.
- Ohne Sitzung und mit einem synthetisch gefälschten Sitzungscookie, das die Identität des Eigentümers behauptet, führt der POST zur Anmeldung. Beide Datenbankstände bleiben unverändert.
- Erst der abschließende identische POST mit der echten Eigentümersitzung setzt die Aufgabe auf erledigt und erhöht ihre Revision genau einmal. Dadurch beweist der Test, dass die vorigen Ablehnungen nicht allein an einer falschen Kodierung, ungültigen Action-Kennung oder veralteten Revision lagen.

Der gemeinsame Helfer `tests/server-actions.ts` bewahrt nur URL, kodierten Inhalt und ausdrücklich benötigte Protokollheader im Arbeitsspeicher auf. Cookies werden nicht kopiert; jeder Aufruf verwendet den aktuellen Sitzungsspeicher seines eigenen Browserkontexts. Der bestehende Profiltest nutzt denselben Helfer und wurde erneut auf beiden Ansichten geprüft. Für die Kontrolle der Datenbankstände werden ausschließlich die gewöhnlichen Sitzungen der jeweiligen Testnutzer verwendet.

Auf dem korrigierten Commit `4020790` bestanden beide vollständigen GitHub-Läufe: [Push](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40649975564) und [Pull Request](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40649981959). Nachgewiesen sind Lint, Typecheck, Formatprüfung, 196 Unit-Tests, Produktionsbuild, 132 Datenbanktests, 16 öffentliche und alle 124 privaten Browserfälle sowie das Home-Testpaket. [PR #28](https://github.com/LucaEndrich2002/LifeIO/pull/28) ist offen und zur Prüfung bereit. Keine Änderungen an Produktcode, Datenbankschema oder Abhängigkeiten.

Der erste Push-Lauf auf `360bfb1` bestand vollständig; im parallelen PR-Lauf scheiterte die neue Mobilprüfung bei unverändert geforderter Eigentümeraufgabe (123/124 bestanden). Der Test entfernte die Route bereits nach dem Request-Ereignis, das vor der Verarbeitung durch den Route-Handler auftreten kann. Damit konnte der ursprüngliche Eigentümer-POST noch durchgehen. Der korrigierte Ablauf wartet auf `requestfailed`, also den im Browser angekommenen Abbruch, bevor die Route entfernt und der fremde POST gesendet wird. Alle Ablehnungs- und Datenbankprüfungen bleiben unverändert. Nach dieser Korrektur bestanden lokal 20/20 gezielte Fälle (beide Abläufe auf beiden Ansichten, jeweils fünf Wiederholungen ohne Test-Retries) sowie erneut alle Pflichtprüfungen. Die oben verlinkten erfolgreichen vollständigen Nachläufe prüfen diese Korrektur; der frühere fehlgeschlagene Lauf wird nicht nachträglich als bestanden gezählt.

## Abgelaufenes Zugriffstoken und widerrufene Sitzung

Nachtrag 01.12.2026, Branch `claude/v1-haertung-20261201`. Der zweite Fall in `tests/auth-e2e/session-boundaries.spec.ts` läuft auf Desktop und Mobil nur in CI und bestand dort in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) auf beiden. Nach Anmeldung über die Oberfläche und dem Mitschnitt der Profil-Action schreibt der Test das Sitzungscookie in drei Stufen um:

1. Positive Kontrolle: Das Zugriffstoken ist eine Kopie des echten Tokens mit `exp` fünf Minuten in der Zukunft, neu signiert mit dem lokalen JWT-Secret. `/account` zeigt das Profil, die mitgeschnittene Action schreibt.
2. Dieselbe Kopie mit `exp` fünf Minuten in der Vergangenheit. `expires_at` im Cookie liegt in der Zukunft, damit `@supabase/auth-js` nicht vorher erneuert und der Server das Token selbst ablehnen muss. `/account` führt zur Anmeldung; die Action antwortet mit `x-action-redirect` auf `/auth/login`, das Profil bleibt unverändert.
3. Die echte Sitzung wird bei Auth lokal abgemeldet; das Cookie behält ihre Tokens und meldet sie als abgelaufen. Die App muss erneuern, die Erneuerung scheitert. Action und `/account` führen zur Anmeldung, das Profil bleibt unverändert, und die Sitzungscookies sind danach gelöscht (`@supabase/auth-js` 2.116.0 entfernt die Sitzung bei endgültig gescheiterter Erneuerung eines abgelaufenen Tokens; die gelöschten Cookies bestätigte CI 46940808856, 02.12.2026).

Der Fall belegt, dass die App einem korrekt signierten, aber abgelaufenen Token keine Daten gibt (CI 46940808856, 02.12.2026): `requireIdentity` fragt Auth über `getUser()`. API-seitige Fälle und die Grenzen kopierter Tokens: [RECOVERY_SESSION_STATUS.md](RECOVERY_SESSION_STATUS.md), Nachtrag 01.12.2026.

## Umfang und Grenzen

Das bestehende Verhalten benötigt für diesen Fall keine Produktänderung: `requireIdentity(true)` prüft die aktuelle Identität vor der Profiländerung. Abmeldung verwendet `scope: "local"`. Bestehende Browserprüfungen decken außerdem Sitzungserneuerung, erneuten Seitenzugriff nach Logout, Passwortwiederherstellung und gefälschte Sitzungscookies ab.

Diese Tests beweisen weder die sofortige Ungültigkeit zuvor kopierter Zugriffstokens noch die Abmeldung anderer Geräte. Ein kopiertes Zugriffstoken liest nach der Abmeldung an der Data API weiter bis zum Ablauf; das hält `tests/integration/session-tokens.test.ts` seit 01.12.2026 als dokumentierte Grenze fest. Die App prüft über `getUser()` bei Auth, und Auth lehnt dasselbe Token dann mit `session_not_found` ab. Die Tests decken Profilaktualisierung nach Abmeldung und Aufgabenabschluss mit fremder, fehlender oder gefälschter Identität ab, nicht alle Server Actions. Weitere Schreiboperationen und die konkrete Hosting-/Proxy-Konfiguration bleiben Gegenstand weiterer begrenzter Prüfungen. RLS-Integrationstests bleiben eigenständige Nachweise.

Lokal bestanden Lint, Typecheck, Formatprüfung, 196 Unit-Tests, Produktionsbuild, 16 öffentliche Browserprüfungen und beide neuen Desktop-/Mobilprüfungen. Auf Commit `3ce55dd` bestanden außerdem beide vollständigen GitHub-Läufe: [Push](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40640882027) und [Pull Request](https://github.com/LucaEndrich2002/LifeIO/actions/runs/40640912416), einschließlich Datenbankintegration, aller 122 privaten Browserprüfungen und Home-Testpaket. [PR #27](https://github.com/LucaEndrich2002/LifeIO/pull/27) ist zur Prüfung bereit; nicht gemergt. Keine echten KI-Aufrufe, produktiven Konten, neuen Abhängigkeiten oder Datenbankänderungen.
