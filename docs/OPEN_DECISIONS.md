# LifeOS – Offene Entscheidungen vor der Beta

Stand: 25.12.2026. **Nichts auf dieser Liste ist entschieden.** Jeder Vorschlag ist auf eine Beta mit 10–30 Personen zugeschnitten, die eine einzelne Person betreibt. Keine Rechtsberatung.

**So antwortest du:** „Ja“ übernimmt den Vorschlag. Beispiel: `1 ja, 2 ja, 4 nein (nur Supabase Pro), 21a ja` oder `alle ja außer 4`.

Preise und Grenzen der Anbieter stammen von deren Seiten, abgerufen am 25.12.2026 ([Links unten](#anbieterangaben)). Vor einer Buchung erneut prüfen.

## A. Ohne Antwort kann die Beta nicht starten

1. **Wer darf mitmachen?** Vorschlag: nur eingeladene, volljährige Personen; die offene Registrierung ist im Cloud-Projekt aus.
   - Grund: Gegen massenhafte Registrierung gibt es weder CAPTCHA noch eine eigene Grenze. Einladen geht ohne Codeänderung.
   - Sonst: Bei offener Registrierung zuerst CAPTCHA und eigene Anfragegrenzen bauen (Punkt 9).
   - Quelle: [Beta-Betrieb](BETA_OPERATIONS_DRAFT.md#einladung-und-feedback), [V1_STATUS.md](product/V1_STATUS.md) „Beta-Durchführung“
2. **O07: In welcher Region liegen die Daten?** Vorschlag: Frankfurt für beides, Supabase `eu-central-1` und Vercel-Funktionen `fra1`.
   - Grund: Bei Supabase ist die Region später nicht änderbar. Vercel legt neue Projekte ohne Einstellung in Washington an.
   - Sonst: Ein späterer Wechsel heißt neues Projekt und Datenumzug. Außerhalb der EU wird der Datenschutzhinweis aufwendiger.
   - Quelle: [PRD.md](product/PRD.md) O07, [DATA_FLOWS.md](DATA_FLOWS.md#speicherort)
3. **O07: Wer bekommt Daten?** Vorschlag: nur Supabase, Vercel und ein Mailversender mit Sitz in der EU, jeweils mit Vertrag zur Auftragsverarbeitung. Kein Analytics, kein externer Fehlerdienst. Dazu eine eigene Domain.
   - Grund: Jeder weitere Dienst ist ein weiterer Empfänger. Der eingebaute Mailversand von Supabase erreicht nur Teammitglieder und höchstens zwei Mails pro Stunde.
   - Sonst: Ohne eigenen Mailversender bekommt niemand einen Bestätigungscode. Zusätzliche Dienste brauchen eigene Prüfung und Text.
   - Quelle: [DATA_FLOWS.md](DATA_FLOWS.md#empfänger)
4. **Was darf es kosten?** Vorschlag: Supabase Pro (ab 25 US-Dollar) und Vercel Pro (20 US-Dollar), zusammen höchstens 60 US-Dollar im Monat ohne Steuern, Ausgabengrenzen an. Vorschau-Versionen der App bekommen ein eigenes Supabase-Projekt mit fiktiven Daten, nie die echten Zugangsdaten.
   - Grund: Supabase Free hat keine täglichen Sicherungen und pausiert nach einer Woche ohne Nutzung. Vercel Hobby zeigt Fehlerprotokolle nur eine Stunde lang und erlaubt nur private oder nicht kommerzielle Nutzung.
   - Sonst: Mit kostenlosen Tarifen musst du selbst sichern und siehst Fehler meist nur, wenn jemand sie meldet.
   - Quelle: [Kostengrenzen](BETA_OPERATIONS_DRAFT.md#kosten--und-kapazitätsgrenzen)
5. **Ist die KI in der Beta an?** Vorschlag: nein, `OPENAI_API_KEY` und `OPENAI_MODEL` bleiben leer.
   - Grund: Noch keine echte Antwort wurde geprüft, und OpenAI wäre ein weiterer Empfänger. Alle Datenansichten funktionieren ohne KI.
   - Sonst: Guthaben, Modell, Budgetgrenze und Vertrag klären, dann echte Antworten aller fünf Ansichten abnehmen. Bei „aus“ bleibt der KI-Teil der V1-Abnahme (R12) offen.
   - Quelle: [AI_MONTH_STATUS.md](AI_MONTH_STATUS.md), [V1_STATUS.md](product/V1_STATUS.md) „KI-Antworten“
6. **Wer ist zuständig und wie erreichen dich die Testpersonen?** Vorschlag: du allein, über eine eigene Support-Adresse; Antwort innerhalb von zwei Werktagen, bei Ausfall oder Datenproblem am selben Tag.
   - Grund: Die App hat keinen Kontaktweg. Eine zugesagte Zeit muss eine Person auch halten können.
   - Sonst: Ohne feste Adresse gehen Störungen, Löschwünsche und Datenpannen unter.
   - Quelle: [Support und Störungen](BETA_OPERATIONS_DRAFT.md#support-und-störungen)
7. **Wer prüft die Rechtstexte?** Vorschlag: Datenschutzhinweis, Impressum und kurze Teilnahmebedingungen („keine Finanzberatung“) vor der ersten Einladung von einer fachkundigen Person prüfen lassen und danach in die App einbauen.
   - Grund: Es geht um Finanzangaben echter Personen. Die App zeigt heute keine Rechtstexte.
   - Sonst: Du trägst das Risiko ungeprüfter Texte selbst. Ganz ohne Texte keine echten Personen einladen.
   - Quelle: [PRIVACY_NOTICE_DRAFT.md](PRIVACY_NOTICE_DRAFT.md)
8. **Wie wird gesichert?** Vorschlag: tägliche Sicherung von Supabase Pro mit sieben Tagen Aufbewahrung, höchstens 24 Stunden Datenverlust (RPO), Wiederanlauf innerhalb eines Arbeitstags (RTO), eine Restore-Probe mit fiktiven Daten vor dem Start.
   - Grund: Für wenige Personen genügt das, und gelöschte Konten verschwinden nach sieben Tagen auch aus den Sicherungen.
   - Sonst: Minutengenaue Wiederherstellung kostet 100 US-Dollar im Monat zusätzlich. Eine eigene externe Kopie schützt auch vor Kontoverlust, braucht aber Ablage und Schlüsselverwaltung.
   - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V7, [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#datenbank-zurückspielen)
9. **B2: Reicht gegen blockierte Anmeldungen eine Firewall-Regel?** Vorschlag: ja, bei Vercel Anfragen an `/auth` und `/account` je IP-Adresse begrenzen. Eine eigene Grenze im Code erst vor einer offenen Registrierung.
   - Grund: Supabase sieht voraussichtlich alle Anmeldungen unter der Adresse des App-Servers. Wer viele Fehlversuche sendet, kann die Anmeldung für alle sperren, bei Wiederholung dauerhaft, und bereits angemeldete Personen abmelden. Daten sind dadurch nicht lesbar. Die Regel erschwert das von einer Adresse aus, verhindert es aber nicht vollständig.
   - Sonst: Vor der Beta eine Grenze mit Migration und Tests bauen. Ohne beides bleibt die Anmeldung leicht störbar.
   - Quelle: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md) B2

## B. Vor der ersten Einladung klären

Dazu gehören auch 21a (schon gebaut, dein Ja fehlt noch) und 22 aus Teil C.

10. **Restrisiko: Ein kopiertes vorletztes Refresh-Token führt die Sitzung weiter.** Vorschlag: für die Beta akzeptieren und in Supabase eine Höchstdauer von 30 Tagen je Sitzung setzen (ab Pro).
    - Grund: Supabase beschreibt das als gewollt für unzuverlässige Verbindungen. Ein Angreifer müsste das Token bereits kopiert haben, etwa vom Gerät. Gegenmittel ist seit dem 25.12.2026 der Knopf „Auf allen Geräten abmelden“.
    - Sonst: Eine eigene Sitzungsprüfung in allen Datenbankregeln bauen. Ohne Höchstdauer läuft eine kopierte Sitzung, bis sie jemand beendet.
    - Quelle: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md#sitzungen-tokenablauf-und-signierschlüssel)
11. **Restrisiko: Ein widerrufener Signierschlüssel gilt im Proxy bis zu zehn Minuten weiter (JWKS-Cache).** Vorschlag: akzeptieren.
    - Grund: Der Proxy erneuert nur Cookies. Über den Zugriff auf Daten entscheidet die App bei jeder Anfrage über Supabase Auth.
    - Sonst: Eigener Code gegen den Standard der Bibliothek, mit mehr Anfragen an Supabase.
    - Quelle: wie 10
12. **Gibt es in der Beta automatische Löschfristen?** Vorschlag: nein. Entfernte Aufgaben, Termine, Meilensteine und Verknüpfungen sowie Hinweise und Rückblicke bleiben bis zur Kontolöschung. Keine Frist für inaktive Konten, keine Weiterleitung von Protokollen an andere Dienste. Die Fristen des Entwurfs (30 Tage, 90/365 Tage, 24 Monate) kommen vor einem breiteren Start.
    - Grund: In einer kurzen Beta mit festem Ende (13) griffe fast nur die 30-Tage-Frist. Sie bräuchte Migration, Zeitplan und Tests.
    - Sonst: Bereinigung vorher bauen, im Entwurf mit `pg_cron`. In jedem Fall muss der Datenschutzhinweis die gewählte Regel nennen.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V1–V3, V5, V8, V10
13. **Was passiert am Ende der Beta?** Vorschlag: Enddatum acht Wochen nach der ersten Einladung. Jede Person wählt Weiternutzen oder Löschen; ohne Antwort wird nach 30 Tagen gelöscht.
    - Grund: Ein festes Ende begrenzt Kosten, Pflege und Speicherdauer.
    - Sonst: Ohne Ende laufen Betrieb und Datenhaltung unbefristet weiter.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V5
14. **Wie laufen Löschung und Datenkopie?** Vorschlag: Kontolöschung wirkt sofort wie heute, ohne Bedenkzeit. Wer sich nicht anmelden kann oder eine Kopie seiner Daten möchte, schreibt an den Support; du erledigst es von Hand innerhalb von 30 Tagen.
    - Grund: Die Kontolöschung ist gebaut und getestet. Für 10–30 Personen genügt der Export von Hand.
    - Sonst: Eine Bedenkzeit oder ein Export in der App ist ein eigenes Vorhaben. Der Export wird vor einem breiteren Start empfohlen.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V6, V9, [Datenkopie von Hand](BETA_OPERATIONS_DRAFT.md#datenkopie-und-löschung-auf-anfrage)
15. **O08: Woran misst du den Erfolg?** Vorschlag: die Schwellen im [Messplan](BETA_OPERATIONS_DRAFT.md#messplan-o08), gezählt aus vorhandenen Tabellen, ohne Analytics. Nicht messbare Kennzahlen bleiben Näherungen.
    - Grund: Bei 10–30 Personen sagen Zahlen und Gespräche mehr als Prozentwerte. Es entsteht kein neuer Empfänger.
    - Sonst: Eigene Zähler brauchen Migration und Datenschutztext, ein Analytics-Dienst zusätzlich eine Prüfung der Einwilligung.
    - Quelle: [PRD.md](product/PRD.md) §7 und O08
16. **Wann läuft der Home-Test J05?** Vorschlag: vor der ersten Einladung mit fünf Personen; Protokolle 30 Tage nach der Auswertung löschen.
    - Grund: Er zeigt Verständnisprobleme, bevor echte Daten im Spiel sind. Die fünf können danach an der Beta teilnehmen.
    - Sonst: Wer die App schon kennt, zählt nicht mehr als unbeeinflusster Erstversuch.
    - Quelle: [HOME_COMPREHENSION_TEST.md](HOME_COMPREHENSION_TEST.md)
17. **Wie kommen Änderungen in die Produktion?** Vorschlag: `main` ist der Produktionsstand. Migrationen spielst du von Hand ein, erst nach grüner CI desselben Commits. Ein eigenes Prüfkonto enthält nur fiktive Daten. Im Notfall wird die ganze App gestoppt.
    - Grund: Ein einfacher Weg ohne Automatik. Einen Wartungsmodus hat LifeOS nicht.
    - Sonst: Automatische Migrationen und ein Wartungsmodus müssen gebaut und geprobt werden.
    - Quelle: [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#offene-entscheidungen-und-voraussetzungen)

## C. Produktregeln bestätigen

18. **O02: Lassen sich Fixkosten rückwirkend korrigieren?** Vorschlag: nein, es bleibt bei der heutigen Regel. Beträge lassen sich nicht rückwirkend überschreiben, und auch das Entfernen nach 21a ändert keine vergangenen Monate. Beenden und Ändern gehen aber schon heute auch ab einem vergangenen Monat nach dem Start und ändern dann dessen Summe.
    - Grund: Sonst ändern sich alte Monatsergebnisse im Nachhinein, während gespeicherte Rückblicke den alten Stand zeigen.
    - Sonst: Eine eigene Korrekturregel mit Migration und sichtbarer Kennzeichnung festlegen.
    - Quelle: [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md)
19. **O03: Wie rechnet die Sparprognose?** Vorschlag: wie gebaut. Der nächste Beitrag zählt am Ende des Folgemonats, ausgebliebene Beiträge werden nicht nachgeholt, Zinsen zählen nicht.
    - Grund: Vorsichtig und in der Zielansicht erklärt.
    - Sonst: Prognose, Texte und Tests ändern.
    - Quelle: [GOAL_FORECAST_STATUS.md](GOAL_FORECAST_STATUS.md)
20. **O04 und Grundwerte: Bleibt es bei einem Budget pro Monat für alle variablen Ausgaben, nur EUR, Deutsch, Wochenstart Montag und Europe/Berlin als änderbarer Voreinstellung?** Vorschlag: ja.
    - Grund: So ist die App gebaut und getestet.
    - Sonst: Mehrere Budgets brauchen zuerst eine Regel, welche Ausgabe zu welchem Budget zählt.
    - Quelle: [PRD.md](product/PRD.md) O01, O04, O07
21. **Welche fehlenden Funktionen braucht die Beta?** Vorschlag: nur 21a. Es ist seit dem 25.12.2026 gebaut und braucht noch dein Ja; alles andere fehlt. Quelle: Abschnitt 4, Punkt 26 der Restliste des Projektinhabers und die Statusberichte der Bereiche.

    | Nr. | Funktion                                                                  | Vorschlag                                                                     | Wenn es fehlt                                                                                                                                                                                                                                    |
    | --- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
    | 21a | Irrtümlich angelegte Fixkosten entfernen                                  | **Behalten wie gebaut:** möglich, bis der erste Monat des Eintrags vorbei ist | Nach der Einrichtung lässt sich ein Tippfehler im ersten Monat nicht mehr korrigieren; der Monat bleibt falsch. Bei „nein“ wird „Entfernen“ vor der Beta wieder ausgebaut. Regeln: [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md). |
    | 21b | Ziele löschen oder archivieren                                            | Nach der Beta                                                                 | Name, Betrag und Datum sind änderbar, die Rate erst ab einem späteren Monat. Das Ziel bleibt in der Liste.                                                                                                                                       |
    | 21c | Geld aus Sparzielen entnehmen, Einzahlungen bearbeiten, Zieltyp umwandeln | Nach der Beta                                                                 | Einzahlung stornieren und neu erfassen; Ziel neu anlegen.                                                                                                                                                                                        |
    | 21d | Meilensteine umsortieren, Entferntes wiederherstellen                     | Nach der Beta                                                                 | Neu anlegen.                                                                                                                                                                                                                                     |
    | 21e | Rückblick einzeln löschen, Rückblick für die laufende Woche               | Nach der Beta                                                                 | Rückblicke verschwinden nur mit dem Konto.                                                                                                                                                                                                       |
    | 21f | E-Mail-Adresse ändern                                                     | Nach der Beta                                                                 | Neues Konto, alle Angaben neu eingeben. Für Berichtigungswünsche (Art. 16 DSGVO) einen Weg von Hand festlegen.                                                                                                                                   |

    Aus derselben Liste nicht mehr offen: Kontolöschung und „Auf allen Geräten abmelden“ sind vorhanden.

22. **Welche Browser unterstützt die Beta?** Vorschlag: die jeweils aktuellen Versionen von Chrome, Edge, Safari (auch iPhone) und Firefox.
    - Grund: Die öffentlichen Seiten werden automatisch auch in Firefox und WebKit (iPhone) geprüft, der private Bereich zusätzlich in WebKit. WebKit im Test ersetzt keinen Blick auf ein echtes iPhone.
    - Sonst: Ohne Safari fallen Testpersonen mit iPhone weg. Ältere Versionen bedeuten mehr Prüfaufwand.
    - Quelle: [Plan vom 25.12.2026](superpowers/plans/2026-12-25-v1-abschluss.md) Task 3
23. **Unbekannte Adressen unter `/account` zeigen die Fehlerseite, melden technisch aber HTTP 200 statt 404. In Ordnung?** Vorschlag: ja.
    - Grund: Die Ladeansicht wird bereits gesendet, bevor die App den Fehler kennt. Private Inhalte erscheinen dabei nicht.
    - Sonst: Auf Ladeansichten verzichten.
    - Quelle: [HOME_STATUS.md](HOME_STATUS.md#prüfung-und-verbleibende-abnahme)

## Schon festgelegt, keine Frage

Seit dem 01.12.2026: Nach jedem Restore werden alle Sitzungen beendet, und spätere Kontolöschungen werden über den Abgleich der Konto-IDs wiederholt ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md)). Zugriffstokens gelten höchstens eine Stunde ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md#sitzungen-tokenablauf-und-signierschlüssel)).

## Anbieterangaben

Supabase: [Preise](https://supabase.com/pricing), [Regionen](https://supabase.com/docs/guides/platform/regions), [Sicherungen](https://supabase.com/docs/guides/platform/backups), [Mailversand](https://supabase.com/docs/guides/auth/auth-smtp), [Sitzungen](https://supabase.com/docs/guides/auth/sessions). Vercel: [Tarifvergleich](https://vercel.com/docs/plans/hobby), [Nutzungsbedingungen](https://vercel.com/legal/terms), [Protokolle](https://vercel.com/docs/logs/runtime), [Regionen](https://vercel.com/docs/functions/configuring-functions/region), [Anfragegrenzen](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).
