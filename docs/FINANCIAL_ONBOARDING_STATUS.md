# Finanzielle Einrichtung – zweites Inkrement von Phase 3

Ergänzung vom 11.10.2026: Der Einstieg enthält inzwischen auch optionale erste Aufgaben mit fünf Schritten bis zur Übersicht. [ONBOARDING_TASKS_STATUS.md](ONBOARDING_TASKS_STATUS.md) dokumentiert die Ergänzung von R02/J01; der folgende Bericht beschreibt das ursprüngliche Finanz-Inkrement.

Ergänzung vom 31.12.2026: Schritt 2 hat eine dritte Auswahl, „Ich habe keine Fixkosten“, und die Auslassentscheidung dort heißt „Fixkosten später erfassen“. Auswahlen, Texte und Übersicht stehen unten im Abschnitt „Schritt 2 seit dem 31.12.2026“, die neuen Tests unter „Lokal verwenden und prüfen“.

Stand: 20.09.2026. Task-Branch: `codex/financial-onboarding`, aufbauend auf `codex/auth-and-profile`.

Dieser Bericht beschreibt den abgeschlossenen Einrichtungs-Task. Das Folgeinkrement [MONEY_TRANSACTIONS_STATUS.md](MONEY_TRANSACTIONS_STATUS.md) ergänzt inzwischen die laufende Pflege von Einnahmen und variablen Ausgaben. Nach Abschluss führt `/account/overview` zu Home im Startmonat; eine separate, veraltete Startrechnung wird nicht weitergeführt.

## Umfang und Abnahme

Nach dem gespeicherten Profil führt „Weiter zur finanziellen Einrichtung“ zu Einkommen, monatlichen Fixkosten, einem ersten Sparziel und einer Abschlussübersicht. Jeder Finanzbereich kann ausdrücklich ausgelassen werden. Gespeicherte Schritte lassen sich vor dem Abschluss erneut öffnen, korrigieren und nach einer Unterbrechung fortsetzen. Der Abschluss führt zu einer persönlichen Startübersicht aus echten eigenen Angaben. Die öffentliche Vorschau bleibt als fiktiv gekennzeichnet.

Abnahmekriterien dieses Tasks:

- Erfasstes Einkommen, bis zu 20 Fixkosten und ein Sparziel bleiben nach Neuladen erhalten; wiederholtes Speichern aktualisiert bestehende Positionen.
- Jeder Bereich verlangt entweder gültige Angaben oder eine ausdrückliche Auslassentscheidung. Eine Auslassentscheidung entfernt zuvor gespeicherte Angaben dieses Einrichtungsschritts, mit entsprechendem Hinweis im Formular.
- Ungültige Beträge, unvollständige Abschlüsse und veraltete Formularstände werden abgewiesen. Eingaben bleiben zur Korrektur sichtbar. Ein Fehler innerhalb eines Schritts rollt dessen gesamte Datenbanktransaktion zurück.
- Nur vollständige Entscheidungen erlauben den Abschluss. Wiederholter Abschluss ist idempotent; abgeschlossene Startdaten können nicht über den Einrichtungsablauf überschrieben werden.
- Alle Datensätze sind privat; anonyme und fremde Zugriffe sowie direkte Schreibversuche werden geprüft. Desktop und Mobil sind mit Tastatur, Lade-, Fehler- und Leerzuständen nutzbar.

Die optionalen Aufgaben aus R02/J01 bleiben dem Plan-Inkrement vorbehalten. Es wird kein Aufgaben-Schritt als erledigt gespeichert. Die vollständige Phase 3 beziehungsweise sämtliche Kriterien aus J01 werden deshalb nicht pauschal als abgeschlossen bezeichnet. Dieser Task implementiert ausschließlich den beauftragten finanziellen Einstieg. Die spätere Money-/Goals-Verwaltung verwendet dieselben Tabellen.

## Konkretisierte Arbeitsannahmen

Der vorgeschlagene Umfang wurde zur Rückmeldung gestellt; bis zur Umsetzung lag keine abweichende Vorgabe vor. Dies sind dokumentierte Arbeitsannahmen, keine behauptete ausdrückliche Bestätigung einzelner Produktregeln.

- Ein gesamtes monatliches Nettoeinkommen für einen wählbaren Startmonat; keine automatische Fortschreibung in spätere Monate. Mehrere Einkommensquellen folgen mit Money.
- Monatliche Fixkosten ab demselben Startmonat, höchstens 20 Positionen. Sie sind Planung und erzeugen keine zusätzlichen Ausgabenbuchungen. Ein Monatswechsel während der Einrichtung verschiebt alle initialen Positionen gemeinsam.
- Korrekturen sind vor Abschluss erlaubt. Danach bleiben die Startdaten in diesem Inkrement lesbar. Historische Änderungen, Gültigkeitsende und Folgemonate werden mit Money Core konkretisiert; O02 wird nicht durch unbemerkte rückwirkende Änderungen vorweggenommen.
- Ein Sparziel mit Name, Zielbetrag, tatsächlich angegebenem Sparstand und geplanter monatlicher Sparrate. Sparstand und Rate dürfen null sein; ein Sparstand oberhalb des Ziels bleibt sichtbar. Eine Rate erzeugt keine Einzahlung. Deadline und Projektion nach O03 gehören zum späteren Goals-Inkrement.
- EUR, Dezimaltext mit Komma oder Punkt und höchstens zwei Nachkommastellen, keine Tausendertrennzeichen. Jeder Betrag ist auf 99.999.999.999 Cent begrenzt (999.999.999,99 EUR). Einkommen, Fixkosten und Zielbetrag müssen positiv sein. Negative Planergebnisse bleiben negativ.
- Geld wird durch Stellenwerte in ganzzahlige Cent umgewandelt, als begrenztes PostgreSQL `bigint` gespeichert und als sicherer JavaScript-Integer transportiert. Aggregationen prüfen den sicheren Integer-Bereich. Keine Dezimal-Float-Arithmetik für Geld.
- Monate sind reine Kalenderdaten mit Tag 1, zwischen Januar 2000 und Dezember 2100. Der anfängliche Vorschlag folgt der Profilzeitzone. Gespeicherte Monatszuordnungen ändern sich nicht durch einen späteren Zeitzonenwechsel.

Der Planwert lautet Einkommen − monatliche Fixkosten − geplante Sparrate. Variable Ausgaben fehlen noch; die Oberfläche nennt dies ausdrücklich. Fehlendes Einkommen oder fehlende Fixkosten erzeugen „Noch unvollständig“, keinen scheinbar gültigen Nullbetrag. Die Startübersicht ist weder ein Kontostand noch ein bereits vollständiges Money-Dashboard.

## Schritt 2 seit dem 31.12.2026

Der Schritt „Fixkosten“ hat drei Auswahlen statt zwei. So entschieden in [OPEN_DECISIONS.md](OPEN_DECISIONS.md), 21g.

- „Fixkosten erfassen“ ist unverändert: 1 bis 20 Positionen, Schrittstatus `saved`.
- „Ich habe keine Fixkosten“ ist neu (Entscheidung `none`). Der Schritt wird als `saved` ohne Positionen gespeichert, und `onboarding.no_fixed_costs_at` hält den Zeitpunkt der Angabe fest. Der Planwert rechnet ab dem Startmonat mit 0 € Fixkosten.
- „Fixkosten später erfassen“ ist die bisherige Auslassentscheidung mit Schrittstatus `skipped`. Sie hieß vorher „Keine Fixkosten angeben“ und war von der neuen Auswahl nicht zu unterscheiden. Der Planwert bleibt unvollständig.

Die beiden letzten entfernen bereits gespeicherte Fixkosten dieses Schritts. Wer danach „Fixkosten erfassen“ oder „Fixkosten später erfassen“ speichert, nimmt die Angabe wieder zurück. Ändert sich der Startmonat im Entwurf, gilt die Angabe ab dem neuen Monat. Wer den Schritt erneut öffnet, findet die Angabe ausgewählt.

| Stelle                                                                                | Text                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Beschreibung des Schritts                                                             | Miete, Verträge oder andere regelmäßige Kosten: Erfasse bis zu 20 monatliche Positionen. Hast du keine, wähle „Ich habe keine Fixkosten“. Du kannst den Schritt auch vorerst auslassen.                |
| Hinweis bei „Ich habe keine Fixkosten“                                                | Dein Planwert rechnet ab deinem Startmonat mit 0 € Fixkosten. Bereits in diesem Schritt gespeicherte Fixkosten werden beim Fortfahren entfernt. Später kannst du in Money jederzeit Fixkosten anlegen. |
| Hinweis bei „Fixkosten später erfassen“                                               | Dein Planwert bleibt unvollständig, bis du Fixkosten erfasst oder angibst, dass du keine hast. Bereits in diesem Schritt gespeicherte Fixkosten werden beim Fortfahren entfernt.                       |
| Meldung bei „Fixkosten erfassen“ ohne Positionen                                      | Bitte erfasse mindestens eine Fixkostenposition oder wähle oben „Ich habe keine Fixkosten“ oder „Fixkosten später erfassen“.                                                                           |
| Karte „Deine Fixkosten“ in der Abschlussübersicht, hier mit Startmonat September 2026 | Du hast angegeben, dass du keine Fixkosten hast. Dein Planwert rechnet ab September 2026 mit 0 € Fixkosten.                                                                                            |

Die Abschlussübersicht zeigt mit der Angabe 0,00 € bei „Monatliche Fixkosten“ und, wenn auch ein Einkommen angegeben ist, einen Planwert statt „Noch unvollständig“. Nach dem Abschluss lässt sich die Angabe unter „Fixkosten verwalten“ machen und zurücknehmen. Regeln, Migration und Grenzen stehen in [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md).

## Datenbank und Sicherheit

Die Migration `20260921090000_financial_onboarding.sql` ergänzt `incomes`, `expenses`, `goals` sowie `onboarding` für Schrittstatus, Startmonat, Revision und Abschlusszeitpunkt. Finanzbeträge stehen ausschließlich in den Fachtabellen, nicht zusätzlich in einem JSON-Entwurf. Stabile IDs und eindeutige `(user_id, onboarding_slot)`-Schlüssel verhindern doppelte initiale Einträge. Die Slots und ihre Beschränkungen werden mit der späteren vollständigen Verwaltung erweitert; es wird keine zweite Datenbasis aufgebaut.

Alle Tabellen haben RLS und ausschließlich Eigentümer-SELECT. Direkte INSERT/UPDATE/DELETE-Rechte sind entzogen. Ein bewusst eng begrenztes `save_onboarding_step`-RPC führt die Änderungen atomar aus. Es verwendet `SECURITY DEFINER` mit leerem `search_path`, vollständig qualifizierten Tabellen und ausschließlich `auth.uid()` als Eigentümer. Es akzeptiert keine Eigentümer- oder Datensatz-ID, validiert direkte API-Eingaben erneut und ist nur für `authenticated` ausführbar. Seine erhöhten Datenbankrechte dienen dazu, direkte Manipulation von Abschlussstatus und Fachdatensätzen auszuschließen; die Anwendung verwendet weiterhin nur den öffentlichen Schlüssel und die Nutzersitzung. Siehe [Supabase: Function security and privileges](https://supabase.com/docs/guides/database/functions#security-definer-vs-invoker).

Die Funktion sperrt den Nutzerstatus während des Speicherns und vergleicht die erwartete Revision. Bei konkurrierenden Formularen wird eine Anfrage abgewiesen, statt einen neueren Stand zu überschreiben. Normale Nutzer erhalten keine Rechte auf interne Validatorfunktionen. Die Entfernung eines Auth-Kontos löscht über dessen Profil die zugehörigen initialen Finanzdaten ausdrücklich per Kaskade; eine Konto-Löschoberfläche ist weiterhin nicht implementiert.

Server Actions prüfen zusätzlich die Identität mit `getUser()` und validieren Eingaben mit Zod. Fehlermeldungen enthalten keine Datenbankdetails oder Finanzwerte. Alle neuen Routen liegen unter dem bestehenden privaten, nicht cachebaren `/account`-Bereich. Kein Service-Role-Client wird für normale Anfragen verwendet.

## Lokal verwenden und prüfen

1. Lokale Supabase starten und `pnpm exec supabase migration up --local` ausführen.
2. App starten, unter `/auth/signup` registrieren und den Code aus dem lokalen Testpostfach auf Port 54324 bestätigen.
3. Unter `/account` das Profil speichern und die finanzielle Einrichtung öffnen.
4. Schritte erfassen oder ausdrücklich auslassen, Angaben prüfen und abschließen. `/account/onboarding` setzt einen offenen Ablauf fort oder führt zur fertigen Übersicht unter `/account/overview`.

Die bestehenden Qualitätsbefehle bleiben unverändert: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`, `pnpm test:integration`, `pnpm test:auth`, `pnpm test:e2e`. CI führt dieselben Datenbank- und Browserprüfungen gegen eine temporäre lokale Supabase aus. Finanzielle Browser-Fixtures sind ausschließlich fiktiv und werden wie die Auth-Fixtures gezielt entfernt; Traces bleiben ausgeschaltet.

Die Tests decken Stellenwertkonvertierung, Betragsgrenzen, Null und negative Ergebnisse, Monats-/Jahresgrenzen in Profilzeitzonen, explizites Auslassen, idempotente Änderungen, Transaktions-Rollback, konkurrierende Revisionen, unvollständigen Abschluss und sämtliche Nutzergrenzen ab. Browserprüfungen erfassen vollständige und leere Einrichtung, Wiederaufnahme, Korrektur, serverseitige Betragsfehler und sichtbare Konfliktrückmeldung mit erhaltenen Eingaben. Der tatsächliche externe Prüfstand steht beim aktuellen Commit in [GitHub Actions](https://github.com/LucaEndrich2002/LifeIO/actions).

Lokaler Prüfstand dieses Inkrements: Lint, Typecheck, Formatprüfung und Produktionsbuild erfolgreich; 57 Unit-/Komponententests, 12 Datenbanktests, 14 Auth-/Onboarding-Browsertests und 12 Vorschau-Browsertests bestanden (95 insgesamt). Die persönliche mobile Übersicht im dunklen Farbschema und die Desktop-Konfliktrückmeldung wurden zusätzlich visuell geprüft.

Ergänzung vom 31.12.2026 für „Ich habe keine Fixkosten“. Die Unit-Tests bestanden lokal. Die Datenbank- und Browsertests können zurzeit nur in CI laufen, weil der lokale Docker defekt ist; dort bestanden sie am selben Tag auf `0ad4460` ([52884736837](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52884736837)).

- Unit: die Entscheidung `none` nur für Fixkosten und die Meldung ohne Positionen (`src/domain/money.test.ts`); die drei Auswahlen, die Rückkehr zur Angabe ohne Eingabezeilen und der Hinweis bei „Fixkosten später erfassen“ (`src/features/onboarding/onboarding-form.test.tsx`); die Übersicht mit der Angabe und mit ausgelassenem Schritt (`src/features/onboarding/financial-summary.test.tsx`).
- Integration (`tests/integration/onboarding.test.ts`): nur Schritt 2 nimmt `none` an, der Schritt gilt als `saved` ohne Fixkostenzeilen, die Angabe folgt dem Startmonat des Entwurfs, wiederholtes Speichern behält ihren Zeitpunkt, jede andere Auswahl nimmt sie zurück, und nach dem Abschluss bleibt sie bestehen.
- Browser auf Desktop, Mobil und iPhone (WebKit): Einrichtung mit der Angabe bis zur Übersicht und zu Home, ohne angelegte Fixkostenzeile (`tests/auth-e2e/onboarding.spec.ts`; zwei bestehende Fälle verwenden das neue Label). Nur auf Desktop und Mobil (Chromium): axe-Prüfung der Einrichtung mit der Angabe (`tests/auth-e2e/accessibility.spec.ts`).

Nächster begrenzter Ausbau: Money Core mit mehreren Einkommensquellen und der laufenden Pflege von Ausgaben und Fixkosten; vor historischen Änderungen die Regeln aus O02 weiter konkretisieren. Keine Bankanbindung, KI, Cloud-Einrichtung oder Veröffentlichung der App in diesem Task.
