**Entwurf, keine Rechtsberatung, nicht veröffentlicht.**

# LifeOS – Datenschutzhinweis und Impressum (Entwurf)

Stand: 25.12.2026, am 31.12.2026 um die Angabe „Ich habe keine Fixkosten“ ergänzt. Teil A und B sind Textvorschläge für die App. Teil C ist nur für dich und wird nicht veröffentlicht. Grundlage sind [DATA_FLOWS.md](DATA_FLOWS.md) und der Code. `[PLATZHALTER]` sind offen; Namen und Adressen erst bei der Veröffentlichung einsetzen, nicht in diesem öffentlichen Repository.

## Teil A: Datenschutzhinweis

### Wer verantwortlich ist

[NAME], [ANSCHRIFT], [E-MAIL]

Fragen zum Datenschutz, Löschwünsche und Anfragen zu deinen Daten gehen an [SUPPORT-ADRESSE].

### Das Wichtigste

- LifeOS speichert, was du selbst eingibst: Angaben zu Geld, Zielen, Aufgaben und Terminen.
- Es gibt keine Bankverbindung, keine Werbung und keine Analyse- oder Trackingdienste.
- Du kannst dein Konto jederzeit in der App löschen.
- LifeOS ist eine Testversion für eingeladene Personen und keine Finanzberatung.

### Welche Daten verarbeitet werden

- **Konto:** E-Mail-Adresse, Passwort (nur als Hash gespeichert), Zeitpunkte von Registrierung und Anmeldung, Sitzungsdaten.
- **Profil:** Anzeigename, Zeitzone, Währung Euro.
- **Geld:** Einnahmen, Ausgaben, Fixkosten und Budgets mit Bezeichnung, Betrag, Datum oder Monat und bei Ausgaben einer Kategorie. Gibst du an, dass du keine Fixkosten hast, speichert LifeOS diese Angabe mit ihrem Zeitpunkt.
- **Ziele:** Name, Zieldatum, Meilensteine, bei Sparzielen auch Beträge, Sparraten und Einzahlungen mit Notiz.
- **Planung:** Aufgaben und Termine mit Titel und Zeiten sowie ihre Verknüpfungen mit Zielen.
- **Abgeleitete Daten:** Wochenrückblicke und Hinweise. Sie enthalten Kopien deiner Summen, Namen und Titel.
- **Technische Daten:** Bei jedem Aufruf verarbeitet der Hosting-Anbieter unter anderem IP-Adresse, Zeitpunkt, aufgerufene Seite, Ergebnis und Browserkennung.

E-Mail-Adresse, Passwort, Anzeigename und Zeitzone sind für die Nutzung nötig. Alle weiteren Angaben sind freiwillig; die Schritte der Einrichtung lassen sich auslassen. Bitte trage in Bezeichnungen, Titel und Notizen nichts besonders Vertrauliches ein, etwa Zugangsdaten oder Gesundheitsangaben.

LifeOS berechnet Summen, Prognosen und Hinweise nur für deine Anzeige. Daraus folgen keine automatischen Entscheidungen über dich.

### Wozu und auf welcher Grundlage

| Zweck                                                                                                   | Rechtsgrundlage             |
| ------------------------------------------------------------------------------------------------------- | --------------------------- |
| Konto, Anmeldung und die Funktionen der App bereitstellen                                               | [RECHTSGRUNDLAGE FESTLEGEN] |
| Codes zur Bestätigung und für ein neues Passwort per E-Mail senden                                      | [RECHTSGRUNDLAGE FESTLEGEN] |
| Betrieb sichern, Fehler und Missbrauch erkennen                                                         | [RECHTSGRUNDLAGE FESTLEGEN] |
| [NUR BEI MESSPLAN] Auswerten, wie viele Testpersonen die Einrichtung und Bereiche nutzen (nur Anzahlen) | [RECHTSGRUNDLAGE FESTLEGEN] |
| [NUR WENN KI AKTIV] Erklärung einer Ansicht durch OpenAI auf deinen Wunsch                              | [RECHTSGRUNDLAGE FESTLEGEN] |

### Wer Daten erhält

| Empfänger                                                   | Aufgabe                 | Daten                                                                  | Ort      |
| ----------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------- | -------- |
| [SUPABASE, VERTRAGSPARTNER UND ANSCHRIFT]                   | Datenbank und Anmeldung | alle oben genannten Konto-, Profil- und Inhaltsdaten                   | [REGION] |
| [VERCEL, VERTRAGSPARTNER UND ANSCHRIFT]                     | Betrieb der App         | alle Anfragen einschließlich deiner Eingaben und der technischen Daten | [REGION] |
| [MAILVERSENDER, VERTRAGSPARTNER UND ANSCHRIFT]              | Versand der Codes       | E-Mail-Adresse, Betreff, sechsstelliger Code                           | [REGION] |
| [ANBIETER DES SUPPORT-POSTFACHS]                            | Support                 | deine Nachricht, E-Mail-Adresse, angeforderte Datenkopie               | [REGION] |
| [NUR WENN KI AKTIV] [OPENAI, VERTRAGSPARTNER UND ANSCHRIFT] | Erklärung einer Ansicht | siehe nächster Abschnitt                                               | [REGION] |

Mit den Dienstleistern bestehen Verträge zur Auftragsverarbeitung: [BESTÄTIGEN]. Übermittlung in Länder außerhalb der EU: [ANGABEN UND GRUNDLAGE ERGÄNZEN]. Unterauftragnehmer der Dienstleister, z. B. Rechenzentren: [ERGÄNZEN]. Darüber hinaus gibt LifeOS keine Daten weiter.

### KI-Erklärungen [ABSCHNITT NUR WENN KI AKTIV]

LifeOS sendet nur dann etwas an OpenAI, wenn du bei der einzelnen Anfrage zustimmst. Übertragen werden deine Frage und die Fakten der jeweiligen Ansicht:

- **Monat:** Summen, Anzahl der Einträge und Budgetstand, keine Bezeichnungen einzelner Einträge.
- **Ziele:** Beträge, Daten und Fortschritt, keine Zielnamen.
- **Woche:** Titel, Fälligkeit und Priorität deiner Aufgaben sowie Titel und Zeiten deiner Termine.

Dazu kommen jeweils Zeitraum oder Datenstand und deine Zeitzone.

E-Mail-Adresse, Anzeigename und Nutzer-ID werden nicht mitgesendet. LifeOS speichert weder Frage noch Antwort, nur die Zahl deiner Anfragen am Tag und den Zeitpunkt der letzten. OpenAI bewahrt Inhalte zum Schutz vor Missbrauch bis zu [30 TAGE, BEIM ANBIETER BESTÄTIGEN] auf. Du kannst LifeOS vollständig ohne KI nutzen.

### Cookies und Speicher im Browser

| Eintrag                                  | Zweck                                        | Dauer                                             |
| ---------------------------------------- | -------------------------------------------- | ------------------------------------------------- |
| Cookie `sb-…-auth-token`                 | hält dich angemeldet                         | bis zur Abmeldung, höchstens 30 Tage ohne Nutzung |
| Cookie `sb-…-auth-token-…-code-verifier` | sichert Registrierung und Passwort vergessen | höchstens 30 Tage                                 |
| Eintrag `theme` im lokalen Speicher      | merkt sich helles oder dunkles Design        | bis du ihn löschst; entsteht erst beim Umschalten |

Weitere Cookies setzt LifeOS nicht. [RECHTLICH PRÜFEN: keine Einwilligung nötig]

### Wie lange Daten bleiben

- **Einnahmen, einmalige Ausgaben und Budgets** bleiben, bis du sie oder dein Konto löschst. Danach bleiben nur eine interne Nummer und der Löschzeitpunkt, außer in bereits gespeicherten Wochenrückblicken (siehe unten).
- **Fixkosten** kannst du entfernen, bis ihr erster Monat vorbei ist. Dann bleibt dasselbe zurück wie bei gelöschten Einnahmen. Alle anderen Fixkosten bleiben bis zur Kontolöschung, auch frühere Fassungen.
- **Die Angabe „Ich habe keine Fixkosten“** bleibt mit ihrem Zeitpunkt gespeichert, bis du sie zurücknimmst oder dein Konto löschst. Nimmst du sie zurück, wird der Zeitpunkt gelöscht. Bereits gespeicherte Wochenrückblicke zeigen weiter den Stand von damals, also 0 € Fixkosten als angegeben, bis du sie aktualisierst oder dein Konto löschst. Zurücknehmen kannst du sie in der Einrichtung durch eine andere Auswahl, danach unter „Fixkosten verwalten“, solange keine deiner Fixkosten in deinem Startmonat oder früher beginnt.
- **Ziele, Sparraten und Einzahlungen** lassen sich nicht einzeln löschen. Sie bleiben bis zur Kontolöschung, auch stornierte Einzahlungen. Ausnahme: Änderst du eine geplante Sparrate, die noch nicht begonnen hat, wird sie ersetzt und dabei gelöscht.
- **Entfernte Aufgaben, Termine, Meilensteine und Verknüpfungen** siehst du nicht mehr. Sie bleiben aber bis zur Kontolöschung in der Datenbank [ODER FRIST].
- **Wochenrückblicke und Hinweise** bleiben bis zur Kontolöschung [ODER FRIST] und können Namen und Beträge inzwischen entfernter Einträge enthalten, zum Beispiel Name und Limit eines gelöschten Budgets. Hinweise zu entfernten Aufgaben und gelöschten Budgets verschwinden mit.
- **Sicherungskopien:** [FRIST, Z. B. 7 TAGE]
- **Protokolle der Anbieter:** [FRIST JE ANBIETER]
- **Ende der Testphase:** [DATUM UND REGEL]

### Konto löschen

Öffne „Profil“, gib unter „Konto löschen“ dein Passwort ein und bestätige. Dein Konto und alle deine Einträge werden sofort und endgültig aus der Datenbank gelöscht; rückgängig machen lässt sich das nicht. In Sicherungskopien verschwinden sie nach [FRIST]. Bereits zugestellte E-Mails und Protokolle der Anbieter sind davon nicht erfasst.

Kannst du dich nicht anmelden, setze zuerst über „Passwort vergessen?“ ein neues Passwort oder schreibe an [SUPPORT-ADRESSE].

### Eine Kopie deiner Daten

In der App gibt es dafür noch keine Funktion. Schreibe von der E-Mail-Adresse deines Kontos an [SUPPORT-ADRESSE]. Du erhältst kostenlos eine Datei mit den gespeicherten Daten deines Kontos, auch mit entfernten, noch gespeicherten Einträgen. Die Antwort kommt spätestens innerhalb eines Monats.

### Deine Rechte

Du hast nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21). Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen (Art. 7 Abs. 3). Du kannst dich bei einer Datenschutzaufsicht beschweren (Art. 77), zum Beispiel bei [ZUSTÄNDIGE BEHÖRDE].

Die meisten Angaben kannst du in der App selbst ändern. Deine E-Mail-Adresse lässt sich dort noch nicht ändern: [WEG FESTLEGEN].

### Stand

[DATUM]. Bei wesentlichen Änderungen informiere ich dich per E-Mail.

## Teil B: Impressum

> **Angaben nach § 5 DDG** [RECHTLICH PRÜFEN: ob und in welchem Umfang für eine geschlossene, unentgeltliche Beta]
>
> [VOR- UND NACHNAME]
> [STRASSE UND HAUSNUMMER]
> [POSTLEITZAHL UND ORT]
>
> E-Mail: [E-MAIL]
> Weiterer schneller Kontaktweg: [TELEFON ODER ANDERER WEG]
>
> [NUR FALLS VORHANDEN: UMSATZSTEUER-ID, REGISTEREINTRAG]

## Teil C: Intern, nicht veröffentlichen

### Vor der Veröffentlichung klären

1. Rechtsgrundlagen, Drittlandübermittlung (Supabase, Vercel und OpenAI sind US-Unternehmen), Impressumspflicht und die Frage nach einer Einwilligung für den Browserspeicher rechtlich prüfen lassen ([Entscheidung 7](OPEN_DECISIONS.md)).
2. Prüfen, ob Angaben zu Gesundheit eine Rolle spielen: Ausgaben haben die Kategorie „Gesundheit“ (`src/domain/transactions.ts:7`), und Freitext ist möglich (Art. 9 DSGVO).
3. Region, Empfänger, Fristen, Beta-Ende und Messplan nach den [Entscheidungen 2–5, 8, 12, 13 und 15](OPEN_DECISIONS.md) einsetzen. Bleibt die KI aus, alle damit gekennzeichneten Stellen streichen.
4. Bei den Anbietern feststellen, welche technischen Daten sie speichern (IP-Adresse, Auth-Protokoll) und wie lange.
5. Texte einbauen: Die App hat keine Seite und keinen Link für Datenschutz oder Impressum. Beides muss ohne Anmeldung erreichbar sein, auch auf der Registrierungsseite.
6. Der App-Text sagt „sofort und endgültig“ (`src/features/profile/profile-screen.tsx`, Karte „Konto löschen“). Sobald Sicherungen laufen, dort die Sicherungsfrist ergänzen ([RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md) V6).
7. Einladungen, Support-Postfach und Support-Protokoll liegen außerhalb der App. Den Anbieter des Postfachs in Teil A nennen und einen Satz mit Ort und Löschfrist ergänzen ([Beta-Betrieb](BETA_OPERATIONS_DRAFT.md#einladung-und-feedback)).
8. Ergänzung 31.12.2026: Teil A nennt jetzt die Angabe „Ich habe keine Fixkosten“ mit ihrem Zeitpunkt. Der Zeitpunkt zählt auch im Messplan ([Beta-Betrieb](BETA_OPERATIONS_DRAFT.md#messplan-o08)). Die Sätze sind wie der übrige Text noch nicht rechtlich geprüft.

### Belege

| Aussage                                                                    | Beleg                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registrierung nur mit E-Mail und Passwort                                  | `signupSchema` in `src/domain/auth.ts`, `signUp` in `src/server/auth-actions.ts`                                                                                                                                              |
| Gespeicherte Inhalte, 16 Tabellen                                          | `supabase/migrations`, [DATA_FLOWS.md](DATA_FLOWS.md#anwendungstabellen-schema-public)                                                                                                                                        |
| Angaben der Einrichtung auslassbar                                         | `choices` in `src/features/onboarding/onboarding-form.tsx`                                                                                                                                                                    |
| Angabe „Ich habe keine Fixkosten“ mit Zeitpunkt, beim Zurücknehmen geleert | `save_onboarding_step` und `set_no_fixed_costs` in `supabase/migrations/20261231090000_no_fixed_costs.sql`; Formular nur, solange kein Eintrag im Startmonat oder früher beginnt: `src/features/money/fixed-costs-screen.tsx` |
| Kein Tracking; Browser spricht nur mit der App                             | `package.json`, `src/server/content-security-policy.ts:18-19`                                                                                                                                                                 |
| Mailinhalt nur Code                                                        | `supabase/templates/confirmation.html`, `supabase/templates/recovery.html`; in der Cloud gesondert einzustellen                                                                                                               |
| KI nur bei Konfiguration und Zustimmung                                    | `aiConfig` in `src/server/ai/provider.ts:16-22`, `src/domain/ai-month.ts:42`, `src/server/ai/answer.ts:57-63`                                                                                                                 |
| Übertragene KI-Fakten                                                      | `src/domain/ai-month.ts`, `src/domain/ai-goal.ts`, `src/domain/ai-goals.ts`, `src/domain/ai-plan.ts`                                                                                                                          |
| Aufbewahrung bei OpenAI bis zu 30 Tage                                     | [Anbieterseite](https://developers.openai.com/api/docs/guides/your-data), abgerufen am 25.12.2026                                                                                                                             |
| Cookies höchstens 30 Tage                                                  | `src/server/session-cookies.ts:5`                                                                                                                                                                                             |
| Design-Eintrag erst beim Umschalten                                        | `src/components/theme-toggle.tsx:17`                                                                                                                                                                                          |
| Entfernte Einträge bleiben gespeichert, gelöschte Beträge nicht            | [RETENTION_DELETION_DRAFT.md](RETENTION_DELETION_DRAFT.md#weiche-löschmarkierungen), `supabase/migrations/20261201090000_money_removals.sql:1-7`, `20261225090000_fixed_cost_removal.sql:65-72`                               |
| Kontolöschung mit Passwort, sofort, alle Tabellen                          | `deleteAccount` in `src/server/auth-actions.ts`, `supabase/migrations/20261128090000_account_deletion.sql`, `tests/integration/account-deletion.test.ts`                                                                      |
| Kein Export, keine Änderung der E-Mail-Adresse                             | [DATA_FLOWS.md](DATA_FLOWS.md#was-die-app-nutzern-heute-technisch-bietet)                                                                                                                                                     |
