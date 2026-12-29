# Fixkosten und Monatsbudget

## Umfang

Dieses begrenzte Money-Inkrement ergänzt die laufende Fixkostenpflege und ein Monatslimit für variable Ausgaben. Es setzt auf dem Einnahmen-/Ausgaben-Inkrement auf. Sparzielverwaltung, historische Korrekturbuchungen, mehrere Budgettöpfe und das persönliche Home-Dashboard sind nicht Teil dieses Tasks.

## Fachregeln und Abnahme

Die folgenden Arbeitsannahmen konkretisieren O02/O04 des PRD für den autorisierten nächsten Money-Schritt:

- Fixkosten besitzen einen positiven EUR-Monatsbetrag, einen ersten und optional letzten Gültigkeitsmonat. Beide Grenzen zählen einschließlich. Ohne Endmonat läuft die Planung weiter. Unterstützt werden Monate von Januar 2000 bis Dezember 2100.
- Eine Betrags-/Namensänderung beginnt nach dem Startmonat der letzten Fassung und innerhalb ihrer bisherigen Laufzeit. Die alte Fassung endet im Vormonat; eine neue Fassung übernimmt die eingegebenen Angaben. Frühere Beträge bleiben unverändert. Die Oberfläche zeigt Start-/Endmonat und erklärt diesen Übergang.
- Ein Endmonat lässt sich für die letzte Fassung festlegen oder verschieben, frühestens auf deren Startmonat. Er zählt noch vollständig. Bereits abgelöste Fassungen lassen sich nicht bearbeiten. Rückwirkende Betragskorrekturen sind eine getrennte spätere Entscheidung; es gibt hier kein stilles Umschreiben der Historie.
- Irrtümlich angelegte Fixkosten lassen sich seit dem 25.12.2026 entfernen, bis ihr erster Monat in der Profilzeitzone vorbei ist, auch Einträge aus der Einrichtung. Vergangene Monate ändern sich dadurch nie. Danach sind nur noch ein Endmonat oder eine Änderung ab einem späteren Monat möglich. Wird eine Änderung entfernt, gilt die vorherige Fassung wieder, bis zum selben letzten Monat wie die entfernte. Die ID bleibt gesperrt: Ein verspätetes Anlegen oder Ändern stellt den Eintrag nicht wieder her. So entschieden in [OPEN_DECISIONS.md](OPEN_DECISIONS.md), 18 und 21a.
- Wiederholung derselben Erfassung, Änderungsfassung oder Beendigung erzeugt keine weitere monatliche Belastung. Eine Änderung aus einem veralteten Formular überschreibt keine neuere Fassung. Unterschiedliche eigenständig angelegte Einträge mit gleichem Namen bleiben zulässig.
- „Fixkosten verwalten“ listet die letzte Fassung jedes Eintrags mit 25 Einträgen pro Seite, auch künftige und beendete. „Entfernen“ steht nur bei Einträgen, deren erster Monat nicht vorbei ist. Die Monatsübersicht zeigt die im gewählten Monat gültigen Fassungen. Frühere Fassungen verweisen auf ihren Nachfolger.
- Es gibt genau ein benanntes EUR-Budget pro Nutzer und Monat. Es umfasst sämtliche variablen Ausgaben dieses Monats über alle Kategorien und Listenseiten. Es wird nicht in spätere Monate kopiert. Beim Bearbeiten bleibt der Monat fest; Name und Limit sind änderbar. Bestätigtes Löschen entfernt nur das Limit, keine Ausgabe.
- 500 EUR Limit und 450 EUR Ausgaben ergeben 90 % Nutzung und 50 EUR Rest. Überziehung bleibt als negativer Restbetrag sichtbar. Prozentwerte sind ganzzahlig gerundet; nur der grafische Fortschrittsbalken endet bei 100 %.
- Das Budgetlimit ist kein zusätzlicher Abfluss. Verfügbar bleibt Einnahmen minus Fixkosten minus variable Ausgaben minus geplante Sparrate. Keine neue automatische Buchung wird erzeugt.
- Fehlende Einnahmen oder unbekannte Fixkosten verhindern einen scheinbar vollständigen Planwert. Nach übersprungenem Onboarding begründet eine später erfasste Fixkostenposition die Fixkostenbasis ab ihrem ersten Monat. Nach Beendigung aller Positionen sind null gültige Fixkosten nachvollziehbar; vor der ersten Angabe bleibt die Basis unbekannt. Das gilt auch, wenn die einzige Position wieder entfernt wird, egal ob sie aus der Einrichtung stammt.

## Daten und Sicherheit

`20260921150000_fixed_costs_and_budgets.sql` erweitert `expenses` um `end_month` und `superseded_by`. Bestehende Onboarding-IDs und Beträge bleiben bestehen. Ein zusammengesetzter Fremdschlüssel bindet Nachfolger an denselben Eigentümer. Die Benutzerlöschung entfernt weiterhin die eigenen Daten per Kaskade.

`budgets` enthält UUID, Eigentümer, Name, positives Limit in Cent (höchstens 99.999.999.999), EUR, Monat und Revision. Ein Unique-Constraint auf Eigentümer/Monat verhindert überlappende Budgettöpfe. RLS erlaubt ausschließlich eigene Lesezugriffe; direkte Schreibrechte sind für normale Nutzer und anonyme Aufrufe entzogen.

`mutate_fixed_cost` und `mutate_budget` verwenden die verifizierte `auth.uid()`, validieren Argumente, verlangen abgeschlossenes Onboarding und serialisieren Änderungen über dessen Zeile. Revisionen und feste Eintrags-/Nachfolger-IDs sichern konkurrierende oder wiederholte Anfragen. Kein gewöhnlicher App-Zugriff verwendet Service-Role-Rechte.

`20261225090000_fixed_cost_removal.sql` definiert `mutate_fixed_cost` mit unveränderter Signatur und unveränderten Rechten neu und ergänzt die Operation `remove`. Sie löscht die Zeile physisch und merkt nur ID und Zeitpunkt in `money_removals`. Ein Anlegen oder ein Nachfolger mit einer gemerkten ID scheitert mit 40001, ein Entfernen nach dem ersten Monat mit 22023. Dieselbe Migration definiert `read_money_month` neu: Bekannt sind Fixkosten nur noch, wenn ein Eintrag gespeichert ist. Vorher genügte der Einrichtungsschritt, weil Einträge nie verschwanden.

`read_money_month` bleibt ein Invoker-RPC mit RLS und liefert Einnahmen, variable Ausgaben, gültige Fixkosten, Budget und vollständige Summen aus einem gemeinsamen SQL-Snapshot. Aggregate reisen als Integer-Zeichenketten; die Domain prüft sichere Ganzzahlen. Prozentberechnung verwendet BigInt, keine monetäre Dezimalarithmetik.

Server Actions validieren Formulare und verlangen für Beenden, Entfernen und Budgetlöschung eine sichtbare Bestätigung. Fehler behalten Eingaben. Außer bei falschen Feldern und neuen Fixkosten bieten sie den aktuellen Stand an. Kontolayout, Lade-/Fehlerzustände, Auth-Schutz und private Cache-Header gelten auch für die neuen Routen.

## Prüfung

- Unit: inklusive Grenzen, Monatswechsel, Betragsvalidierung, 90-%-Beispiel, Überziehung und große Ganzzahlen; Formular zum Entfernen mit Bestätigung und Hinweis auf die vorherige Fassung.
- Integration: historische Werte und Jahreswechsel, Wiederholung, Konkurrenz, vollständige Budgetsumme über 30 Ausgaben und mehrere Kategorien, Monatsverschiebung, Löschung, RLS, fremde Nachfolger, direkte Schreibversuche und Onboarding-Sperre; Entfernen im ersten Monat, Rückkehr der vorherigen Fassung, gesperrte IDs sowie Ablehnung bei abgelaufenem erstem Monat, fremden Einträgen und einmaligen Ausgaben.
- Browser auf Desktop, Mobil und seit dem 25.12.2026 iPhone (WebKit): Fixkosten erfassen/ändern/beenden/bestätigt entfernen, Validierungsfehler, alte Fassung, Budget anlegen/bearbeiten/bestätigt entfernen, Überziehung, konkurrierende Formulare und fremde IDs.

Lokale Abnahme am 26.09.2026: `pnpm lint`, `pnpm typecheck`, `pnpm build` und `pnpm format:check` erfolgreich; 76 Unit-Tests, 24 Integrationstests, 24 private Browserfälle und 12 öffentliche Browserfälle erfolgreich (136 insgesamt). Desktop in Light Mode und Smartphone in Dark Mode wurden zusätzlich anhand der Test-Screenshots visuell geprüft. Der Diff wurde auf Berechnungen, Eigentümerrechte, Revisionen, Eingabevalidierung, Umfang und Abhängigkeiten geprüft; neue Abhängigkeiten sind nicht nötig. GitHub prüft dieselben Suites beim Push und Pull Request.

Die Ergänzung vom 25.12.2026 bestand in CI auf `a7a7637`: Integrationstests sowie Browserfälle auf Desktop, Mobil und iPhone ([51854259343](https://github.com/LucaEndrich2002/LifeIO/actions/runs/51854259343)).

Die frühere öffentliche Home-Vorschau bleibt ausdrücklich fiktiv; die private Money-Übersicht enthält echte gespeicherte Angaben. Phase 4 wird durch diesen Task nicht pauschal als vollständig abgenommen markiert.
