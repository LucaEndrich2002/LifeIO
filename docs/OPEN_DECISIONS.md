# LifeOS – Entscheidungen vor der Beta

Stand: 25.12.2026. **Alle 23 Punkte sind entschieden.** Der Projektinhaber hat die Entscheidungen an diesem Tag an Claude übertragen („entscheide du da selbst“); gewählt ist jeweils die vorherige Empfehlung. Sie gelten für eine Beta mit 10–30 Personen, die eine einzelne Person betreibt. Der Projektinhaber kann jede ändern: Nummer und neue Wahl genügen. Keine Rechtsberatung.

Ergänzung 31.12.2026: Punkt 21 hat die neue Zeile 21g, die Auswahl „Ich habe keine Fixkosten“. Es bleibt bei 23 Punkten. Der Projektinhaber hat an diesem Tag der Auswahl zugestimmt. Die Einzelheiten hat Claude festgelegt; sie sind nicht einzeln bestätigt und stehen unter der Tabelle in Punkt 21. Am selben Tag kamen ohne Bestätigung dazu: Zeile 21h (Sparrate im laufenden Monat berichtigen) und in Punkt 9 die Festlegung, dass die App weiterhin keinen geheimen Schlüssel bekommt.

**Das kann nur der Projektinhaber selbst tun**, die Entscheidung allein genügt nicht:

- 3 und 4: Konten, Domain und Tarife buchen. Der Kostenrahmen ist eine Obergrenze für die Planung, keine Zusage und kein Kaufauftrag.
- 6: die Support-Adresse einrichten und die Antwortzeiten einhalten. Passen sie nicht, vor der ersten Einladung ändern.
- 7: die Rechtstexte prüfen lassen.
- 16: fünf Testpersonen einladen und den Test durchführen.

Preise und Grenzen der Anbieter stammen von deren Seiten, abgerufen am 25.12.2026 ([Links unten](#anbieterangaben)). Vor einer Buchung erneut prüfen.

## A. Voraussetzungen für den Start

1. **Wer darf mitmachen?** Entschieden: nur eingeladene, volljährige Personen; die offene Registrierung ist im Cloud-Projekt aus.
   - Grund: Gegen massenhafte Registrierung gibt es weder CAPTCHA noch eine eigene Grenze. Einladen geht ohne Codeänderung.
   - Sonst: Bei offener Registrierung zuerst CAPTCHA und eigene Anfragegrenzen bauen (Punkt 9).
   - Quelle: [Beta-Betrieb](BETA_OPERATIONS_DRAFT.md#einladung-und-feedback), [V1_STATUS.md](product/V1_STATUS.md) „Beta-Durchführung“
2. **O07: In welcher Region liegen die Daten?** Entschieden: Frankfurt für beides, Supabase `eu-central-1` und Vercel-Funktionen `fra1`.
   - Grund: Bei Supabase ist die Region später nicht änderbar. Vercel legt neue Projekte ohne Einstellung in Washington an.
   - Sonst: Ein späterer Wechsel heißt neues Projekt und Datenumzug. Außerhalb der EU wird der Datenschutzhinweis aufwendiger.
   - Quelle: [PRD.md](product/PRD.md) O07, [DATA_FLOWS.md](DATA_FLOWS.md#speicherort)
3. **O07: Wer bekommt Daten?** Entschieden: nur Supabase, Vercel und ein Mailversender mit Sitz in der EU, jeweils mit Vertrag zur Auftragsverarbeitung. Kein Analytics, kein externer Fehlerdienst. Dazu eine eigene Domain.
   - Grund: Jeder weitere Dienst ist ein weiterer Empfänger. Der eingebaute Mailversand von Supabase erreicht nur Teammitglieder und höchstens zwei Mails pro Stunde.
   - Sonst: Ohne eigenen Mailversender bekommt niemand einen Bestätigungscode. Zusätzliche Dienste brauchen eigene Prüfung und Text.
   - Quelle: [DATA_FLOWS.md](DATA_FLOWS.md#empfänger)
4. **Was darf es kosten?** Entschieden: Supabase Pro (ab 25 US-Dollar) und Vercel Pro (20 US-Dollar), zusammen höchstens 60 US-Dollar im Monat ohne Steuern, Ausgabengrenzen an. Vorschau-Versionen der App bekommen ein eigenes Supabase-Projekt mit fiktiven Daten, nie die echten Zugangsdaten.
   - Grund: Supabase Free hat keine täglichen Sicherungen und pausiert nach einer Woche ohne Nutzung. Vercel Hobby zeigt Fehlerprotokolle nur eine Stunde lang und erlaubt nur private oder nicht kommerzielle Nutzung.
   - Sonst: Mit kostenlosen Tarifen musst du selbst sichern und siehst Fehler meist nur, wenn jemand sie meldet.
   - Quelle: [Kostengrenzen](BETA_OPERATIONS_DRAFT.md#kosten--und-kapazitätsgrenzen)
5. **Ist die KI in der Beta an?** Entschieden: nein, `OPENAI_API_KEY` und `OPENAI_MODEL` bleiben leer.
   - Grund: Noch keine echte Antwort wurde geprüft, und OpenAI wäre ein weiterer Empfänger. Alle Datenansichten funktionieren ohne KI.
   - Sonst: Guthaben, Modell, Budgetgrenze und Vertrag klären, dann echte Antworten aller fünf Ansichten abnehmen. Bei „aus“ bleibt der KI-Teil der V1-Abnahme (R12) offen.
   - Quelle: [AI_MONTH_STATUS.md](AI_MONTH_STATUS.md), [V1_STATUS.md](product/V1_STATUS.md) „KI-Antworten“
6. **Wer ist zuständig und wie erreichen dich die Testpersonen?** Entschieden: du allein, über eine eigene Support-Adresse; Antwort innerhalb von zwei Werktagen, bei Ausfall oder Datenproblem am selben Tag.
   - Grund: Die App hat keinen Kontaktweg. Eine zugesagte Zeit muss eine Person auch halten können.
   - Sonst: Ohne feste Adresse gehen Störungen, Löschwünsche und Datenpannen unter.
   - Quelle: [Support und Störungen](BETA_OPERATIONS_DRAFT.md#support-und-störungen)
7. **Wer prüft die Rechtstexte?** Entschieden: Datenschutzhinweis, Impressum und kurze Teilnahmebedingungen („keine Finanzberatung“) vor der ersten Einladung von einer fachkundigen Person prüfen lassen und danach in die App einbauen.
   - Grund: Es geht um Finanzangaben echter Personen. Die App zeigt heute keine Rechtstexte.
   - Sonst: Du trägst das Risiko ungeprüfter Texte selbst. Ganz ohne Texte keine echten Personen einladen.
   - Quelle: [PRIVACY_NOTICE_DRAFT.md](PRIVACY_NOTICE_DRAFT.md)
   - Ergänzung 31.12.2026: Ein Entwurf der Teilnahmebedingungen steht dort jetzt als [Teil D](PRIVACY_NOTICE_DRAFT.md#teil-d-teilnahmebedingungen). Claude hat ihn entworfen; er ist weder vom Projektinhaber noch rechtlich geprüft.
8. **Wie wird gesichert?** Entschieden: tägliche Sicherung von Supabase Pro mit sieben Tagen Aufbewahrung, höchstens 24 Stunden Datenverlust (RPO), Wiederanlauf innerhalb eines Arbeitstags (RTO), eine Restore-Probe mit fiktiven Daten vor dem Start.
   - Grund: Für wenige Personen genügt das, und gelöschte Konten verschwinden nach sieben Tagen auch aus den Sicherungen.
   - Sonst: Minutengenaue Wiederherstellung kostet 100 US-Dollar im Monat zusätzlich. Eine eigene externe Kopie schützt auch vor Kontoverlust, braucht aber Ablage und Schlüsselverwaltung.
   - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V7, [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#datenbank-zurückspielen)
9. **B2: Reicht gegen blockierte Anmeldungen eine Firewall-Regel?** Entschieden: ja, bei Vercel Anfragen an `/auth` und `/account` je IP-Adresse begrenzen. Eine eigene Grenze im Code erst vor einer offenen Registrierung.
   - Grund: Supabase sieht voraussichtlich alle Anmeldungen unter der Adresse des App-Servers. Wer viele Fehlversuche sendet, kann die Anmeldung für alle sperren, bei Wiederholung dauerhaft. Bereits angemeldete Personen meldet die App dabei seit dem 27.12.2026 nicht mehr ab ([Nachtrag](SECURITY_REVIEW_STATUS.md#nachtrag-vom-27122026-anmeldung-und-störungen)). Daten sind dadurch nicht lesbar. Die Regel erschwert das von einer Adresse aus, verhindert es aber nicht vollständig.
   - Sonst: Vor der Beta eine Grenze mit Migration und Tests bauen. Ohne beides bleibt die Anmeldung leicht störbar.
   - Stand 31.12.2026: In der Testumgebung scheiterte einmal mindestens 14 Minuten lang die Anmeldung: zuerst jede über die App, danach auch direkte Versuche ohne die App von dem Rechner aus, von dem die Prüfläufe starten, mit demselben Programmbaustein, den die App für die Anmeldung nutzt. Mit einem anderen Programm gelang sie von dort in derselben Zeit. Die abgewiesenen Anfragen erreichten Supabase Auth nicht. Laut Zugriffsprotokoll des Projekts war in den gut elf Stunden davor keine Anmeldung des App-Servers angekommen, und die dokumentierte Grenze war nach diesem Protokoll nicht erreicht ([DEPLOYMENT.md](DEPLOYMENT.md#testumgebung-vom-26122026)). Der Auslöser ist ungeklärt. Nach diesem Stand hätte weder die Regel bei Vercel noch eine Grenze im Code etwas geändert: Beide bremsen nur Anfragen, die über die App kommen. Entscheidung 9 gilt weiter. Supabase sieht für Apps, bei denen wie hier ein Server die Anmeldungen aller Personen weiterreicht, vor, dass dieser Server die IP-Adresse der jeweiligen Person mitschickt (**[Anbieter]**, abgerufen am 31.12.2026); Supabase zählt dann je mitgeschickter Adresse und nicht alle zusammen unter der Adresse des App-Servers. Ob das am 31.12.2026 etwas geändert hätte, ist offen. Dafür müsste auf dem App-Server ein geheimer Schlüssel liegen; darauf verzichtet LifeOS weiterhin ([DEPLOYMENT.md](DEPLOYMENT.md#6-vercel-projekt-anlegen)). Dass es auch hierfür dabei bleibt, hat Claude am 31.12.2026 festgelegt; bestätigt ist das nicht, und der Projektinhaber kann es ändern. Warum die Anmeldungen abgewiesen wurden, kann nur der Projektinhaber beim Support von Supabase erfragen.
   - Quelle: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md) B2

## B. Regeln ab der ersten Einladung

10. **Restrisiko: Ein kopiertes vorletztes Refresh-Token führt die Sitzung weiter.** Entschieden: für die Beta akzeptieren und in Supabase eine Höchstdauer von 30 Tagen je Sitzung setzen (ab Pro).
    - Grund: Supabase beschreibt das als gewollt für unzuverlässige Verbindungen. Ein Angreifer müsste das Token bereits kopiert haben, etwa vom Gerät. Gegenmittel ist seit dem 25.12.2026 der Knopf „Auf allen Geräten abmelden“.
    - Sonst: Eine eigene Sitzungsprüfung in allen Datenbankregeln bauen. Ohne Höchstdauer läuft eine kopierte Sitzung, bis sie jemand beendet.
    - Quelle: [SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md#sitzungen-tokenablauf-und-signierschlüssel)
11. **Restrisiko: Ein widerrufener Signierschlüssel gilt im Proxy bis zu zehn Minuten weiter (JWKS-Cache).** Entschieden: akzeptieren.
    - Grund: Der Proxy erneuert nur Cookies. Über den Zugriff auf Daten entscheidet die App bei jeder Anfrage über Supabase Auth.
    - Sonst: Eigener Code gegen den Standard der Bibliothek, mit mehr Anfragen an Supabase.
    - Quelle: wie 10
12. **Gibt es in der Beta automatische Löschfristen?** Entschieden: nein. Entfernte Aufgaben, Termine, Meilensteine und Verknüpfungen sowie Hinweise und Rückblicke bleiben bis zur Kontolöschung. Keine Frist für inaktive Konten, keine Weiterleitung von Protokollen an andere Dienste. Die Fristen des Entwurfs (30 Tage, 90/365 Tage, 24 Monate) kommen vor einem breiteren Start.
    - Grund: In einer kurzen Beta mit festem Ende (13) griffe fast nur die 30-Tage-Frist. Sie bräuchte Migration, Zeitplan und Tests.
    - Sonst: Bereinigung vorher bauen, im Entwurf mit `pg_cron`. In jedem Fall muss der Datenschutzhinweis die gewählte Regel nennen.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V1–V3, V5, V8, V10
13. **Was passiert am Ende der Beta?** Entschieden: Enddatum acht Wochen nach der ersten Einladung. Jede Person wählt Weiternutzen oder Löschen; ohne Antwort wird nach 30 Tagen gelöscht.
    - Grund: Ein festes Ende begrenzt Kosten, Pflege und Speicherdauer.
    - Sonst: Ohne Ende laufen Betrieb und Datenhaltung unbefristet weiter.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V5
14. **Wie laufen Löschung und Datenkopie?** Entschieden: Kontolöschung wirkt sofort wie heute, ohne Bedenkzeit. Wer sich nicht anmelden kann oder eine Kopie seiner Daten möchte, schreibt an den Support; du erledigst es von Hand innerhalb von 30 Tagen.
    - Grund: Die Kontolöschung ist gebaut und getestet. Für 10–30 Personen genügt der Export von Hand.
    - Sonst: Eine Bedenkzeit oder ein Export in der App ist ein eigenes Vorhaben. Der Export wird vor einem breiteren Start empfohlen.
    - Quelle: [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V6, V9, [Datenkopie von Hand](BETA_OPERATIONS_DRAFT.md#datenkopie-und-löschung-auf-anfrage)
15. **O08: Woran misst du den Erfolg?** Entschieden: die Schwellen im [Messplan](BETA_OPERATIONS_DRAFT.md#messplan-o08), gezählt aus vorhandenen Tabellen, ohne Analytics. Nicht messbare Kennzahlen bleiben Näherungen.
    - Grund: Bei 10–30 Personen sagen Zahlen und Gespräche mehr als Prozentwerte. Es entsteht kein neuer Empfänger.
    - Sonst: Eigene Zähler brauchen Migration und Datenschutztext, ein Analytics-Dienst zusätzlich eine Prüfung der Einwilligung.
    - Quelle: [PRD.md](product/PRD.md) §7 und O08
16. **Wann läuft der Home-Test J05?** Entschieden: vor der ersten Einladung mit fünf Personen; Protokolle 30 Tage nach der Auswertung löschen.
    - Grund: Er zeigt Verständnisprobleme, bevor echte Daten im Spiel sind. Die fünf können danach an der Beta teilnehmen.
    - Sonst: Wer die App schon kennt, zählt nicht mehr als unbeeinflusster Erstversuch.
    - Quelle: [HOME_COMPREHENSION_TEST.md](HOME_COMPREHENSION_TEST.md)
17. **Wie kommen Änderungen in die Produktion?** Entschieden: `main` ist der Produktionsstand. Migrationen spielst du von Hand ein, erst nach grüner CI desselben Commits. Ein eigenes Prüfkonto enthält nur fiktive Daten. Im Notfall wird die ganze App gestoppt.
    - Grund: Ein einfacher Weg ohne Automatik. Einen Wartungsmodus hat LifeOS nicht.
    - Sonst: Automatische Migrationen und ein Wartungsmodus müssen gebaut und geprobt werden.
    - Quelle: [PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md#entscheidungen-und-voraussetzungen)

## C. Produktregeln

18. **O02: Lassen sich Fixkosten rückwirkend korrigieren?** Entschieden: nein, es bleibt bei der heutigen Regel. Beträge lassen sich nicht rückwirkend überschreiben, und auch das Entfernen nach 21a ändert keine vergangenen Monate. Beenden und Ändern gehen aber schon heute auch ab einem vergangenen Monat nach dem Start und ändern dann dessen Summe.
    - Grund: Sonst ändern sich alte Monatsergebnisse im Nachhinein, während gespeicherte Rückblicke den alten Stand zeigen.
    - Sonst: Eine eigene Korrekturregel mit Migration und sichtbarer Kennzeichnung festlegen.
    - Quelle: [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md)
    - Ergänzung 31.12.2026: Zeile 21g betrifft nicht Beträge, sondern ob Fixkosten bekannt sind. Den Grund oben berührt ihre Einzelheit 1 trotzdem: Eine später gemachte Angabe kann abgeschlossene Monate seit dem Startmonat von „Noch unvollständig“ zu einer Zahl machen, während gespeicherte Rückblicke den Stand ihrer Zeit behalten. Rückdatiert angelegte Einträge reichen schon heute weiter zurück: Ihr erster Monat ist frei wählbar, auch vor dem Startmonat der Einrichtung.
19. **O03: Wie rechnet die Sparprognose?** Entschieden: wie gebaut. Der nächste Beitrag zählt am Ende des Folgemonats, ausgebliebene Beiträge werden nicht nachgeholt, Zinsen zählen nicht.
    - Grund: Vorsichtig und in der Zielansicht erklärt.
    - Sonst: Prognose, Texte und Tests ändern.
    - Quelle: [GOAL_FORECAST_STATUS.md](GOAL_FORECAST_STATUS.md)
20. **O04 und Grundwerte: Bleibt es bei einem Budget pro Monat für alle variablen Ausgaben, nur EUR, Deutsch, Wochenstart Montag und Europe/Berlin als änderbarer Voreinstellung?** Entschieden: ja.
    - Grund: So ist die App gebaut und getestet.
    - Sonst: Mehrere Budgets brauchen zuerst eine Regel, welche Ausgabe zu welchem Budget zählt.
    - Quelle: [PRD.md](product/PRD.md) O01, O04, O07
21. **Welche fehlenden Funktionen braucht die Beta?** Entschieden: nur 21a, seit dem 25.12.2026 gebaut; alles andere folgt frühestens nach der Beta. Quelle: Abschnitt 4, Punkt 26 der Restliste des Projektinhabers und die Statusberichte der Bereiche. Ergänzung 31.12.2026: 21g ist dazugekommen und an diesem Tag gebaut. Quelle ist die Frage an den Projektinhaber vom selben Tag (siehe unter der Tabelle). Am selben Tag kam 21h dazu, von Claude entschieden und gebaut (siehe unter der Tabelle).

    | Nr. | Funktion                                                                  | Entschieden                                                                                                                                                                                           | Wenn es fehlt                                                                                                                                                                             |
    | --- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | 21a | Irrtümlich angelegte Fixkosten entfernen                                  | **Behalten wie gebaut:** möglich, bis der erste Monat des Eintrags vorbei ist                                                                                                                         | Nach der Einrichtung lässt sich ein Tippfehler im ersten Monat nicht mehr korrigieren; der Monat bleibt falsch. Regeln: [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md).     |
    | 21b | Ziele löschen oder archivieren                                            | Nach der Beta                                                                                                                                                                                         | Name, Betrag und Datum sind änderbar, die Rate ab einem späteren Monat und im laufenden Monat auch für diesen (21h); geplante Raten bis zu ihrem Beginn. Das Ziel bleibt in der Liste.    |
    | 21c | Geld aus Sparzielen entnehmen, Einzahlungen bearbeiten, Zieltyp umwandeln | Nach der Beta                                                                                                                                                                                         | Einzahlung stornieren und neu erfassen; Ziel neu anlegen.                                                                                                                                 |
    | 21d | Meilensteine umsortieren, Entferntes wiederherstellen                     | Nach der Beta                                                                                                                                                                                         | Neu anlegen.                                                                                                                                                                              |
    | 21e | Rückblick einzeln löschen, Rückblick für die laufende Woche               | Nach der Beta                                                                                                                                                                                         | Rückblicke verschwinden nur mit dem Konto.                                                                                                                                                |
    | 21f | E-Mail-Adresse ändern                                                     | Nach der Beta                                                                                                                                                                                         | Neues Konto, alle Angaben neu eingeben. [Weg von Hand](BETA_OPERATIONS_DRAFT.md#berichtigung-und-e-mail-adresse-auf-anfrage): von Claude festgelegt, nicht einzeln bestätigt, unerprobt.  |
    | 21g | Angeben, dass man keine Fixkosten hat („Ich habe keine Fixkosten“)        | **Gebaut am 31.12.2026, in CI bestanden ([52884736837](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52884736837)):** gilt ab dem Startmonat der Einrichtung; Einzelheiten unter der Tabelle | Wer keine Fixkosten hat, kann den Schritt nur auslassen. Home und Money zeigen dann auf Dauer „Noch unvollständig“. Regeln: [FIXED_COSTS_BUDGET_STATUS.md](FIXED_COSTS_BUDGET_STATUS.md). |

    | 21h | Sparrate im laufenden Monat berichtigen | **Gebaut am 31.12.2026:** Die Rate des laufenden Monats nimmt bis zum Monatsende einen anderen Betrag an; Einzelheiten unter der Tabelle | Ein Tippfehler in der Rate eines neuen Ziels bleibt für immer: Neue Ziele beginnen im laufenden Monat, eine begonnene Rate war nicht änderbar, und Ziele sind nicht löschbar (21b). Regeln: [SAVINGS_GOALS_STATUS.md](SAVINGS_GOALS_STATUS.md). |

    Aus derselben Liste nicht mehr offen: Kontolöschung und „Auf allen Geräten abmelden“ sind vorhanden.

    Zu 21g: Der Projektinhaber hat am 31.12.2026 die Frage bejaht, ob man in der App „Ich habe keine Fixkosten“ auswählen können soll. Die Einzelheiten hat Claude im Rahmen der Übertragung („entscheide du da selbst“) festgelegt. Sie sind nicht einzeln bestätigt, und der Projektinhaber kann jede ändern:

    1. Die Angabe gilt ab dem Startmonat der Einrichtung, auch wenn sie erst später gemacht wird. Angeben und Zurücknehmen ändern deshalb, ob abgeschlossene Monate seit dem Startmonat als vollständig gelten, aber nie einen Betrag. Gespeicherte Rückblicke behalten den Stand ihrer Zeit.
    2. Sie lässt sich ohne Bestätigung zurücknehmen: in der offenen Einrichtung durch eine andere Auswahl, danach unter „Fixkosten verwalten“, solange kein Eintrag im Startmonat oder früher beginnt. Beginnt einer so früh, zeigt die Seite die Angabe nicht mehr; sie ändert dann auch nichts.
    3. In den Beta-Kennzahlen zählt sie als Fixkosten-Teil von „Aktiviert“ und als Nutzung der App ([beta-kennzahlen.sql](sql/beta-kennzahlen.sql)). Das PRD nennt dort einen „Fixkostenposten“.
    4. In der Einrichtung heißt die Auswahl „Keine Fixkosten angeben“ jetzt „Fixkosten später erfassen“, weil sie von der neuen Auswahl nicht zu unterscheiden war.

    Zu 21h: Diese Entscheidung hat Claude am 31.12.2026 im Rahmen der Übertragung („entscheide du da selbst“) getroffen. Sie ist nicht bestätigt, und der Projektinhaber kann sie ändern:

    1. Berichtigen lässt sich der Betrag jeder Rate, deren Monat der laufende ist (Zeitzone des Profils), bis dieser Monat vorbei ist. Das gilt auch für eine Rate, die in diesem Monat zu einem älteren Ziel dazukam. Maßgeblich ist die beim Speichern im Profil hinterlegte Zeitzone; wer sie ändert, verschiebt die Monatsgrenze um bis zu etwa einen Tag. Das gilt ebenso für das Zurücknehmen geplanter Raten und für das Entfernen von Fixkosten.
    2. Der alte Betrag wird überschrieben; die Berichtigung hat keinen Verlauf. Money rechnet für den laufenden Monat sofort mit dem neuen Betrag.
    3. Monate, die vorbei sind, behalten ihre Rate. Das entspricht Entscheidung 18 für Fixkosten und 21a.
    4. Wie jede Änderung der Rate ersetzt auch die Berichtigung später geplante Raten; wer danach eine Erhöhung geplant hatte, trägt sie neu ein.

    Datenbank- und Browsertests dazu bestanden am 31.12.2026 in CI ([52989728531](https://github.com/LucaEndrich2002/LifeIO/actions/runs/52989728531)); der Stand ist in `main`.

22. **Welche Browser unterstützt die Beta?** Entschieden: die jeweils aktuellen Versionen von Chrome, Edge, Safari (auch iPhone) und Firefox.
    - Grund: Die öffentlichen Seiten werden automatisch auch in Firefox und WebKit (iPhone) geprüft, der private Bereich zusätzlich in WebKit. WebKit im Test ersetzt keinen Blick auf ein echtes iPhone.
    - Sonst: Ohne Safari fallen Testpersonen mit iPhone weg. Ältere Versionen bedeuten mehr Prüfaufwand.
    - Quelle: [Plan vom 25.12.2026](superpowers/plans/2026-12-25-v1-abschluss.md) Task 3
23. **Unbekannte Adressen unter `/account` zeigen die Fehlerseite, melden technisch aber HTTP 200 statt 404. In Ordnung?** Entschieden: ja.
    - Grund: Die Ladeansicht wird bereits gesendet, bevor die App den Fehler kennt. Private Inhalte erscheinen dabei nicht.
    - Sonst: Auf Ladeansichten verzichten.
    - Quelle: [HOME_STATUS.md](HOME_STATUS.md#prüfung-und-verbleibende-abnahme)

## Schon vorher festgelegt

Seit dem 01.12.2026: Nach jedem Restore werden alle Sitzungen beendet, und spätere Kontolöschungen werden über den Abgleich der Konto-IDs wiederholt ([PRODUCTION_RECOVERY_DRAFT.md](PRODUCTION_RECOVERY_DRAFT.md)). Zugriffstokens gelten höchstens eine Stunde ([SECURITY_REVIEW_STATUS.md](SECURITY_REVIEW_STATUS.md#sitzungen-tokenablauf-und-signierschlüssel)).

## Anbieterangaben

Supabase: [Preise](https://supabase.com/pricing), [Regionen](https://supabase.com/docs/guides/platform/regions), [Sicherungen](https://supabase.com/docs/guides/platform/backups), [Mailversand](https://supabase.com/docs/guides/auth/auth-smtp), [Sitzungen](https://supabase.com/docs/guides/auth/sessions). Vercel: [Tarifvergleich](https://vercel.com/docs/plans/hobby), [Nutzungsbedingungen](https://vercel.com/legal/terms), [Protokolle](https://vercel.com/docs/logs/runtime), [Regionen](https://vercel.com/docs/functions/configuring-functions/region), [Anfragegrenzen](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).
