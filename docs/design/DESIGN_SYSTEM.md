# LifeOS – Designsystem „Klarer Kompass“

Stand: 27.11.2026; Shell-Hinweise zu 404 und Safe-Area, Prüfstand und Pre-Delivery-Checkliste am 28.11.2026 ergänzt. Kurzfassung und verbindliche Beschreibung des umgesetzten Redesigns. Ausführliche Begründung, Entscheidungen und Testvertrag: [Designdokument](../superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md). Tokens, Komponenten-Specs und Anti-Patterns für die Arbeit mit ui-ux-pro-max: [design-system/lifeos/MASTER.md](../../design-system/lifeos/MASTER.md).

## Richtung und Warum

Ruhig, editorial, großzügig. LifeOS soll ein vertrauenswürdiges Cockpit für Geld, Zeit und Ziele sein. Vor dem Redesign erfüllte nur die öffentliche Vorschau diesen Anspruch; der Kontobereich hatte eine eigene Shell und rund 90 Dateien mit eigenen Klassenkombinationen. „Klarer Kompass“ ersetzt diese Streuung durch zentrale Tokens, eine Shell und wenige Primitives. Funktionen, Routen, testrelevante Texte, `aria-label`s, IDs, `data-testid`s und `href`s sind unverändert. Bewusst geändert wurden einige sichtbare Texte: neue Eyebrows auf Modul- und Kontoseiten (z. B. „Plan“, „Goals“, „AI“, „Life AI · …“), der entfernte Seitenleisten-Slogan („Ein Leben. Ein Überblick.“ / „Dein persönlicher Raum“), der Seitenzähler der Hinweise („Seite N · M Hinweise“) und das Label „Sparstand“ auf Seiten finanzieller Ziele.

Später bewusst geändert, am 31.12.2026 im Einrichtungsschritt „Fixkosten“: Die Auswahl „Keine Fixkosten angeben“ heißt „Fixkosten später erfassen“, weil sie von der neuen Auswahl „Ich habe keine Fixkosten“ nicht zu unterscheiden war. Die Beschreibung des Schritts nennt die neue Auswahl und endet auf „Du kannst den Schritt auch vorerst auslassen.“ statt „Du kannst diesen Schritt auch auslassen.“ Die Fehlermeldung ohne Positionen nennt beide Auswahlen beim Namen statt „oder lasse diesen Schritt aus“. Der Hinweis bei der umbenannten Auswahl sagt jetzt, dass der Planwert unvollständig bleibt. Voller Wortlaut: [FINANCIAL_ONBOARDING_STATUS.md](../FINANCIAL_ONBOARDING_STATUS.md#schritt-2-seit-dem-31122026).

Ebenfalls am 31.12.2026 neu oder geändert:

- „Sparziel bearbeiten“: Hat die laufende Rate in diesem Monat begonnen, beginnt der Hinweis mit „Für eine andere Sparrate wähle {Monat} oder einen späteren Monat: Die Rate für {Monat} lässt sich bis zum Monatsende noch berichtigen.“ Eine abgelehnte Ratenänderung markiert jetzt das Feld „Sparrate gültig ab“ mit „Für diesen Monat lässt sich die Rate nicht mehr ändern. Wähle einen späteren Monat.“; die Meldung darüber lautet jetzt „Bitte prüfe den Monat der Sparrate.“, weil der frühere Satz („… muss nach dem Startmonat der laufenden Rate beginnen“) nicht mehr für jeden abgelehnten Monat stimmte. Eine abgelehnte Einzahlung oder Stornierung nennt die Sparrate nicht mehr, sondern die allgemeine Meldung.
- Speichern ohne Antwort: „Das Speichern wurde nicht bestätigt, vielleicht wegen deiner Internetverbindung. Ob gespeichert wurde, ist nicht sicher. Deine Eingaben bleiben erhalten. Bitte versuche es erneut.“ Kennt der Server die Aktion nach einer neuen Version nicht mehr: „LifeOS wurde inzwischen aktualisiert. Bitte lade die Seite neu und trage deine Angaben erneut ein.“
- „Ich habe keine Fixkosten“ und der Wochenrückblick („Wochenrückblick erstellen“, „Rückblick aktualisieren“) melden bei gestörter Anmeldeprüfung jetzt „Speichern ist gerade nicht möglich. Deine Eingaben bleiben erhalten. Bitte versuche es in ein paar Minuten erneut.“ wie die übrigen Formulare; vorher erschien die Fehlerseite.
- Scheitert das Löschen einer Einnahme oder Ausgabe, führt „Aktuellen Stand öffnen“ zur Monatsübersicht statt zur Seite des Eintrags, die es nach einem angekommenen Löschen nicht mehr gibt.
- „Konto erstellen“ bei abgeschalteter Registrierung: „Neue Konten gibt es zurzeit nur auf Einladung. Bist du eingeladen, gibt es dein Konto schon: Wähle bei der Anmeldung „Passwort vergessen?“ und lege mit dem Code aus der E-Mail dein Passwort fest.“
- „Passwort vergessen?“ und „Bestätigungscode anfordern“: Ist der Anmeldedienst nicht erreichbar, steht im Formular „Das ist gerade nicht möglich. Bitte versuche es in ein paar Minuten erneut.“ statt der Seite, die einen Code ankündigt.

Warmes Papierweiß statt Reinweiß, weiße Karten mit Haarlinien, Tinte statt Schwarz. Tiefgrün ist Marke und einzige Akzentfarbe; Bernstein und Rot erscheinen nur mit Bedeutung (Warnung, Fehler, Überschreitung). Bedeutung wird nie nur über Farbe vermittelt.

## Tokens

Quelle der Wahrheit ist `src/app/globals.css` (`:root` hell, `.dark` dunkel, Tailwind-Mapping in `@theme inline`). Keine Roh-Hexwerte, keine `[arbitrary]`-Werte und keine Alpha-Tints von Tokens in Komponenten; für getönte Flächen gibt es die `*-soft`-Tokens. Kontrastpaare prüft `src/app/globals.test.ts`.

| Token                                  | Hell                  | Dunkel                | Verwendung                                |
| -------------------------------------- | --------------------- | --------------------- | ----------------------------------------- |
| `--background`                         | `#F7F5F0`             | `#121715`             | Seite                                     |
| `--foreground`                         | `#1C2321`             | `#ECEFEA`             | Text                                      |
| `--card` / `--card-foreground`         | `#FFFFFF` / `#1C2321` | `#1A201D` / `#ECEFEA` | Karten, Panels, Eingabeflächen            |
| `--muted` / `--muted-foreground`       | `#ECE9E1` / `#5C6661` | `#262D29` / `#A3ADA6` | Zweitflächen, Sekundärtext                |
| `--accent` / `--accent-foreground`     | `#E6EFE9` / `#1A4A38` | `#1F3328` / `#CFE8D8` | Aktive Navigation, Hervorhebungen         |
| `--primary` / `--primary-foreground`   | `#1F5C45` / `#FFFFFF` | `#8FD3AE` / `#0E2A1F` | Primäraktionen, Links, Fortschritt        |
| `--border`                             | `#E2DED5`             | `#2E3935`             | Dekorative Haarlinien                     |
| `--input-border`                       | `#7D8781`             | `#6B7872`             | Ränder von Eingaben, sekundären Buttons   |
| `--ring`                               | `#1F5C45`             | `#8FD3AE`             | Tastaturfokus                             |
| `--success` / `--success-soft`         | `#216E4E` / `#E6EFE9` | `#8FD3AE` / `#1F3328` | Erreicht, erledigt                        |
| `--warning` / `--warning-soft`         | `#8A5A00` / `#FBF1DC` | `#E3B35A` / `#2E2614` | Budget fast ausgeschöpft, Zieldatum knapp |
| `--destructive` / `--destructive-soft` | `#B3261E` / `#FBE9E7` | `#F2938A` / `#3A1F1C` | Fehler, überschritten, löschen            |

## Typografie

- **Fraunces** (Display, `font-display`) nur für Seitentitel (h1), Kennzahlen und die Wortmarke. **Inter** (`font-sans`) für alles andere.
- Beide über `next/font/google`, beim Build geladen und vom eigenen Origin ausgeliefert (CSP `font-src 'self'`); siehe [DEVELOPMENT.md](../DEVELOPMENT.md).
- Utilities in `globals.css`: `.text-display` (h1, `text-3xl sm:text-4xl`, enger Zeilenabstand), `.text-stat` (Kennzahlen, `tabular-nums`), `.eyebrow` (Versalien, 0,12 em Laufweite, Primärfarbe).
- h2 `text-lg font-semibold tracking-tight`, h3 `text-base font-semibold`, Fließtext `text-base`, Sekundärtext `text-sm text-muted-foreground`, Kleingedrucktes `text-xs leading-relaxed text-muted-foreground`. Zahlen immer `tabular-nums`, Minuszeichen U+2212.

## Form, Abstand, Breite

- Radien: `rounded-sm` 6 px (Badges, Chips), `rounded-md` 8 px (Buttons, Eingaben, Navigation), `rounded-lg` 12 px (Karten, Callouts), `rounded-xl` 16 px (Hero, Icon-Kacheln). `rounded-2xl` wird nicht verwendet.
- Keine Schatten auf Karten; einziger Schatten `--shadow-overlay` an der mobilen Bottom-Navigation.
- Rhythmus: Seite `space-y-8`, Abschnitt `space-y-4`, Karte `p-5 sm:p-6`, Listeneintrag und Callout `p-4`.
- Inhaltsbreiten als `mx-auto w-full` auf der Seitenwurzel: `max-w-6xl` nur für die Dashboards (`/`, `/account/home`), `max-w-4xl` für Übersichts- und Listenseiten, `max-w-2xl` für Formular-, Bestätigungs- und Einrichtungsseiten, Profil und Passwort. Auth-Spalte `max-w-md`.
- Bewegung: `transition-colors duration-150` auf interaktiven Elementen, sonst nichts. `prefers-reduced-motion` wird global berücksichtigt.

## Shell

`src/components/app-shell.tsx` mit `mode: "preview" | "account" | "auth"`; Navigation in `src/components/app-navigation.tsx`, Einträge in `src/lib/navigation.ts`.

- **Vorschau und Konto, Desktop (ab `lg`):** Seitenleiste 240 px (`bg-card`, Haarlinie) mit Marke, Navigation und Theme-Umschalter; Kopfzeile 64 px mit Eyebrow-Pfad; `<main id="main-content" tabIndex={-1}>`. Vorschau: `Hauptnavigation` mit fünf Bereichen, Badge „Vorschau“ (bis 26.12.2026 „PREVIEW“) und Link „Mein Konto“. Konto: `Persönliche Bereiche` mit Home, Money, Plan, Goals, AI, Hinweise, Profil.
- **Mobil:** Kopfzeile mit Marke und Theme-Umschalter, im Kontomodus Icon-Links „Hinweise“ und „Profil“ mit `sr-only`-Text; fixe Bottom-Navigation mit den fünf Kernbereichen (`min-h-14`, `.safe-bottom`, wirkt nur mit `viewport-fit=cover`, siehe Checkliste); den Abstand zur Bottom-Navigation hält das jeweils letzte Element: in der Vorschau die Fußzeile (`pb-24 lg:pb-8`), im Konto `main` (`pb-24 lg:pb-10`). Im DOM steht die Kopfzeile vor der Seitenleiste (Grid ab `lg` setzt diese optisch links), damit die mobile Tab-Reihenfolge Marke → Kopfzeilen-Aktionen → Navigation → Inhalt lautet.
- **Auth:** zentrierte Spalte, Marke und Theme-Umschalter oben, keine Navigation.
- **Skip-Link** „Zum Inhalt springen“ ist in allen Modi das erste fokussierbare Element.
- **Marke:** führt in Vorschau und Auth auf `/`, im Konto seit dem 26.12.2026 auf `/account/home`. `/` zeigt nur Beispieldaten; vorher landete man mit einem Klick auf das Logo unbemerkt außerhalb des eigenen Kontos.
- **Hinweis auf `/`:** Die Karte über den Beispieldaten sagt seit dem 26.12.2026 „Das ist nicht dein Konto“ und hat den Knopf „Zu meinem Konto“ (`/account/home`). Beides ist auf dem Handy ohne Scrollen sichtbar (`tests/e2e/dashboard.spec.ts`). Der Text gilt auch für Angemeldete, denn öffentliche Seiten prüfen keine Sitzung. Anlass: Der Eigentümer hielt die Vorschau dreimal für sein Konto.
- **Fußzeile:** Vorschau mit dem Hinweis, dass keine persönlichen Daten gespeichert werden; Auth mit dem Link „Zur Dashboard-Vorschau“. Das Konto hat seit dem 26.12.2026 keine Fußzeile und keinen Link auf `/` mehr.
- **Browsertab:** Vorschauseiten heißen „Vorschau · LifeOS“ bzw. „Money · Vorschau · LifeOS“, damit Tabs und Verlauf sie vom Konto unterscheiden.
- **404** (`src/app/not-found.tsx`) rendert ohne Shell, aber mit eigener `main`-Landmark. Seit dem 26.12.2026 mit zwei Links, „Zu meinem Konto“ (`/account/home`) und „Zur Startseite“ (`/`), weil auch Kontoseiten hier enden. Die Root-`not-found` ersetzt bei `notFound()` auch das Konto-Layout samt Shell (Next-Verhalten; vor dem Redesign gab es deshalb nie zwei Landmarks), und Restore-Skripte sowie Auth-E2E prüfen 404-Seiten über `getByRole("main")`. Die erste Fassung ohne `main` ließ CI am 28.11.2026 in `pnpm test:recovery:money` scheitern; `src/app/not-found.test.tsx` sichert die Landmark. Die Fehlerseite rendert innerhalb des jeweiligen Layouts ohne eigene Shell. Die Shell enthält keinen „Abmelden“-Button; dieser bleibt Teil der Seiten.

## Primitives

Ohne zusätzliche Abhängigkeit: Varianten als Klassen-Objekte plus `cn()`, `className` und restliche Props werden durchgereicht. Alle sind Server-Component-tauglich.

| Primitive                                                             | Zweck                                                                               | Datei                                                       |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `Button`, `ButtonLink`                                                | Varianten `primary`, `secondary`, `ghost`, `destructive`; `md` 44 px, `lg` 48 px    | `src/components/ui/button.tsx`                              |
| `TextLink`                                                            | Unterstrichener Link, `min-h-11`, Töne `default`, `muted`, `destructive`, `primary` | `src/components/ui/text-link.tsx`                           |
| `Field`, `Input`, `Textarea`, `Select`, `Checkbox`, `ConfirmCheckbox` | Label, Hilfe und Fehler mit `aria-describedby`/`aria-invalid`; Controls 48 px       | `src/components/ui/field.tsx`                               |
| `FormAlert`                                                           | Formularmeldung (`role="alert"`/`status`), optional Wiederherstellungslink          | `src/components/ui/form-alert.tsx`                          |
| `Card` (+ Header, Title als h2, Description, Content, Footer)         | Karte `rounded-lg border bg-card`, ohne Schatten                                    | `src/components/ui/card.tsx`                                |
| `PageHeader`                                                          | Eyebrow, Titel in `.text-display`, Beschreibung, Aktionen                           | `src/components/ui/page-header.tsx`                         |
| `SectionHeading`                                                      | h2/h3 mit optionalem Aktions-Slot                                                   | `src/components/ui/section-heading.tsx`                     |
| `Callout`, `Badge`                                                    | Töne `neutral`, `info`, `success`, `warning`, `destructive` auf Soft-Flächen        | `src/components/ui/callout.tsx`, `badge.tsx`                |
| `Stat`, `KpiCard`                                                     | Kennzahl in `.text-stat` mit Label und Datenbasis                                   | `src/components/ui/stat.tsx`, `src/components/kpi-card.tsx` |
| `Pagination`                                                          | `<nav aria-label>` mit „Seite N · M {unit}“ und Vor/Zurück                          | `src/components/ui/pagination.tsx`                          |
| `SegmentedNav`                                                        | Ansichtswechsel als Links mit `aria-current="page"`                                 | `src/components/ui/segmented-nav.tsx`                       |
| `Progress`                                                            | Native `<progress>` mit Namen, 8 px                                                 | `src/components/ui/progress.tsx`                            |
| `EmptyState`                                                          | Leerzustand mit optionalem Icon und Aktion                                          | `src/components/empty-state.tsx`                            |

Entfernt: `AccountShell`, `LinkPages`, `AreaLink` sowie doppelte Feldklassen.

## Seitenmuster

- Jede Seite beginnt mit `PageHeader` (Eyebrow „Bereich · Kontext“); Titeltexte bleiben wörtlich.
- Listen: `ul`/`li` als Karte (`rounded-lg border bg-card p-4`), Metazeile `text-sm text-muted-foreground`, Aktionen als `TextLink`s, destruktive mit `tone="destructive"`.
- Formulare: `Field` je Steuerelement, Submit als `Button size="lg"` (mobil volle Breite), `FormAlert` direkt über den Aktionen (geprüft in `src/components/ui/form-alert-position.test.ts`), Abbrechen als `TextLink`; `fieldset disabled` für Pending.
- Leerzustände: in der öffentlichen Vorschau als `EmptyState` in einer Karte, im Kontobereich als `Card` mit `<p>`. Pro `main` höchstens eine Statuszeile (`role="status"`).
- Bedeutungshinweise („Budget überschritten“, „Überfällig“ usw.) als `Badge` mit Text.
- Dashboards: KPI-Reihe aus `Stat`-Karten, ab `lg` zwei Spalten, Ziele mit `Progress`, Hinweise als `Callout`.

## Barrierefreiheit

- Text ≥ 4,5:1, Eingaberänder und Fokusring ≥ 3:1, hell und dunkel.
- Sichtbarer Fokus global über `:focus-visible` (2 px `--ring`, 2 px Abstand); Primitives entfernen ihn nie.
- Links und Buttons ≥ 44 px, Formularfelder 48 px, Bottom-Navigation 56 px.
- Fehler mit Text, Farbe, `aria-invalid` und `aria-describedby`, „Fehler:“-Präfix für Screenreader; Alerts mit `role="alert"`.
- Nach dem Absenden (`useFirstError`, seit 29.12.2026): Der Fokus geht ins erste falsche Feld, ohne falsches Feld zurück auf den Absendeknopf. Hat jemand den Fokus inzwischen selbst versetzt, geht er nicht zum Knopf zurück; ein falsches Feld bekommt ihn trotzdem. `FormAlert` erscheint nach jedem Absenden neu, damit Screenreader auch dieselbe Meldung wieder vorlesen. Erfolge ohne sichtbare Meldung (Rückblick, Meilenstein) stehen in einer `role="status"`-Zeile, die schon vorher im Dokument ist.
- Speichern ohne Antwort (`useSaveAction`, seit 31.12.2026): Kommt auf eine Speicheranfrage keine Antwort, bleibt das Formular mit allen Eingaben stehen und meldet das im `FormAlert`; vorher ersetzte die Fehlerseite das Formular. Gilt für alle speichernden Formulare außer Anmeldung, Passwort ändern, Abmelden, Kontolöschung, KI und Hinweise; diese zeigen in dem Fall weiter die Fehlerseite. Abgefangen wird nur eine gescheiterte Anfrage: Hängt sie, bleibt das Formular beim Ladezustand, bis der Browser aufgibt.
- Icons `aria-hidden` und nie allein bedeutungstragend; Icon-Links mit `sr-only`-Text.
- Überschriftenfolge h1 → h2 → h3 und Regionsnamen bleiben; lange Namen mit `break-words`/`min-w-0`. Namen in einem `TextLink` brauchen stattdessen `wrap-anywhere` (seit 31.12.2026): Der Link ist ein Inline-Flex-Kasten, und `break-words` verkleinert dessen Mindestbreite nicht, sodass ein Name ohne Leerzeichen die Seite verbreitern konnte. Wächter: `src/components/ui/text-link-wrap.test.ts`; er verlangt die Klasse an jedem `TextLink`, dessen Text ein gespeicherter Name oder Titel ist (`.name}`/`.title}`), und lehnt `break-words` und `wrap-break-word` dort ab. Einen Namen, der über eine anders benannte Variable in den Link kommt, erkennt er nicht.

## Prüfstand

Lokal geprüft am 27.11.2026 auf Commit `76c1c45`:

- `pnpm lint`, `pnpm typecheck`, `pnpm test:tooling` und `pnpm build` erfolgreich.
- `pnpm test`: 265 von 265 Tests, darunter der Kontrasttest `src/app/globals.test.ts` (21 Token-Paare, hell und dunkel) und die Primitive-Tests.
- Öffentliche Playwright-Suite: 16 von 16 auf Desktop Chrome (1280 × 720) und Pixel 7 (375 × 812), inklusive Light/Dark, Skip-Link, 404 und CSP.
- Suche nach `rounded-2xl`, Alpha-Tints, Arbitrary-Werten und den entfernten Komponenten in `src`: ohne Treffer.

Offen:

- Die 124 Auth-E2E-Fälle (Docker/Supabase) bestanden am 28.11.2026 in CI auf beiden Branches, nachdem die 404-Seite ihre `main`-Landmark zurückbekommen hatte ([Lauf](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46114974648)).
- Restore-Proben wurden lokal nicht ausgeführt; in CI [46940808856](https://github.com/LucaEndrich2002/LifeIO/actions/runs/46940808856) (02.12.2026) bestanden sie, auch die Browserproben am Restore-Ziel auf Desktop und Mobil.
- Sichtprüfung der privaten Seiten: erledigt am 30.12.2026, siehe unten.
- Aufnahmen der Home-Studie: seit dem 30.12.2026 im neuen Design, ältere nicht mehr verwenden ([HOME_COMPREHENSION_TEST.md](../HOME_COMPREHENSION_TEST.md)). Der Test mit fünf Personen steht aus.

### Sichtprüfung der privaten Seiten am 30.12.2026

Grundlage: 206 Bilder der Online-Testumgebung (Commit `5298de3`) mit erfundenen Konten, jede private Seite an Computer und Handy, hell und dunkel, dazu leere Zustände und Fehlermeldungen. Vier Durchsichten ergaben 80 Funde, eine fünfte prüfte jeden gegen Code und Dokumente: 51 bestätigt (mehrere davon doppelt), 14 Geschmack, 13 so gewollt, 2 widerlegt.

Behoben:

- Auswahlfelder sahen gesperrt aus, weil `:read-only` in CSS auch jedes `select` trifft. Der graue Grund gilt nur noch für Textfelder.
- Falsche Felder haben jetzt einen roten Rand, auch auf den Anmeldeseiten geht der Fokus ins erste falsche Feld, und die Meldung steht in jedem Formular über dem Knopf.
- Rohe Datumsangaben (`2026-12-24`) beim Löschen und bei Einzahlungen, abgeschnittene Monatsfelder am Handy, ein `€` allein in der nächsten Zeile.
- Fehlende Marken für überschrittene Budgets, überfällige Aufgaben und überschrittene Zieldaten im Wochenrückblick, auf den KI-Seiten, bei Verknüpfungen und im persönlichen Ziel.
- Irreführende Texte: „Zur Anmeldung“ für Angemeldete, „bestimmt später“ bei der Zeitzone, Beispielbeträge mit den verbotenen Tausenderpunkten, „0 von 0 Meilensteinen“, falsche Mehrzahl bei 1, zwei Namen für die Hinweise.
- Die Auswahl für doppelte Uhrzeiten erscheint nur noch, wenn die Uhrzeit wirklich zweimal vorkommt.
- Dass es noch keine KI-Erklärungen gibt, steht vor den Daten und auf Home.
- Fehlende Eyebrows, Wochentage und „Heute“ im Kalender.

Bewusst belassen: überfällige Aufgaben zählen nicht zur Karte „Heute“, ein überzogenes Budget zeigt einen negativen Rest, UTC-Abstände bei Terminen, Hinweise in der Vergangenheitsform, graue leere Kästchen im dunklen Modus (vom Browser gezeichnet), keine Zahl ungelesener Hinweise in der Navigation. In der Zielliste fehlt die Marke „Zieldatum überschritten“, weil sie dort ohne Meilensteinstand auch erreichte Ziele träfe; im Ziel und auf Home steht sie.

Gegenprobe am selben Tag: 200 neue Bilder der Version `69b65db`, von zwei Durchsichten in Stichproben mit den alten verglichen, jeder Fund von einer weiteren Durchsicht am Code geprüft. Auf den geöffneten Bildern war keine Seite beschädigt; nicht jedes Bild wurde geöffnet. Acht kleine Lücken der Korrekturen sind danach behoben: Marken für überfällige Aufgaben und überschrittene Zieldaten im Wochenrückblick (bezogen auf den Tag des Datenstands), „0 von 0“ in der KI-Zielübersicht, „1 neue Hinweise“, eine KI-Zielseite ohne Ziele, die eine noch nicht vorhandene Einordnung versprach, und vier Erklärsätze bei Verknüpfungen, Zielen und Finanzmonat. Die Einrichtung fehlte auf diesen Bildern; sie wurde danach mit vier neuen erfundenen Konten in allen vier Ansichten samt Fehlermeldungen durchlaufen, ohne Fehler, und in Stichproben angesehen.

### Kosmetische Restpunkte des Abschluss-Reviews

Quelle: Abschluss-Review des Redesign-Branches (`8000444..5e1537e`) und Re-Review der Fix-Welle `2b8540a`, beide am 27.11.2026, bis zum 28.11.2026 nur im Sitzungsverlauf festgehalten. `2b8540a` behob die zwei wichtigen Befunde (Navigationspunkte 40 px, fehlendes Disclosure-Dreieck im Wochenrückblick) und fünf Minors (Leerzeichen im Eyebrow-Pfad, mobile Fokusreihenfolge, doppelter Abstand unten, `SectionHeading` mit `flex-wrap`, Doku). Der geänderte Hinweis-Zähler ist oben unter „Richtung und Warum“ als gewollt dokumentiert. Stand der übrigen Punkte am 28.11.2026, gegen den Code geprüft:

- Doppeltes `role=status` auf `/account` nach Passwortwechsel und Profilspeichern: behoben in `fea06cf`. Der Unit-Test `src/features/profile/profile-form.test.tsx` läuft lokal; der erweiterte Schritt in `tests/auth-e2e/account.spec.ts` bestand am 28.11.2026 in CI.
- Doppeltes `role=status` auf `/account/notifications` nach „Hinweise prüfen“: behoben. Das letzte Ergebnis von Prüfung oder Umschalten steht in der einzigen Statuszeile; der Zähler „N ungelesen · M insgesamt“ ist einfacher Text ohne `role` (`src/features/notifications/notifications-screen.tsx`). Unit-Test `notifications-screen.test.tsx` läuft lokal, die Auth-E2E prüft die Rolle strikt.
- Lesestatus umschalten auf `/account/notifications`: behoben am 25.12.2026. Der Fokus bleibt am Knopf oder geht auf den benachbarten Hinweis, wenn der Hinweis die Ansicht verlässt; die Meldung steht in der Statuszeile ([NOTIFICATIONS_STATUS.md](../NOTIFICATIONS_STATUS.md)).
- Skip-Link: `focus:not-sr-only` setzte `position: static`, der Inhalt rutschte beim Fokussieren 24 px tiefer, auch mobil. Behoben am 25.12.2026 mit `not-focus:sr-only` (`src/components/app-shell.tsx:17`); `tests/e2e/shell.spec.ts` prüft, dass sich `main` nicht bewegt.
- Desktop-Fokusreihenfolge in der Vorschau: Seit `2b8540a` steht die Kopfzeile im DOM vor der Seitenleiste (`src/components/app-shell.tsx:91-155`). Ab `lg` lautet die Tab-Reihenfolge deshalb Skip-Link → „Mein Konto“ → Marke → Navigation → Theme-Umschalter → Inhalt, obwohl die Seitenleiste optisch links steht. In der Fix-Welle offengelegt und akzeptiert. Offen.
- Uneinheitliches Dimmen bei „pending“: Money-, Onboarding- und Plan-Formulare dimmen das ganze Fieldset samt Erklärtext (`disabled:opacity-60`, z. B. `src/features/money/plan-form.tsx:103`), die Goals-Formulare nicht (z. B. `src/features/goals/milestone-form.tsx:46`). Offen.
- Ungenutztes API: `Pagination.firstLabel` hat nur einen Testaufruf (`src/components/ui/pagination.tsx:26`), `EmptyState.action` keinen Aufrufer (`src/components/empty-state.tsx:18`). Offen, bewusst belassen.
- Spec `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md:96` nennt noch `pb-24` an `main`. Im Konto gilt das seit dem 26.12.2026 wieder, in der Vorschau hält seit `2b8540a` die Fußzeile den Abstand. Offen.
- „Überfällig“ und „Monatsbudget überschritten“ auf den KI-Seiten standen als Text ohne `Badge`. Behoben am 30.12.2026.
- Code- und Strukturkosmetik, vom Review als „belassen“ eingestuft, unverändert: `Badge` importiert `Tone` aus `callout.tsx` (`src/components/ui/badge.tsx:3`), handgebaute Karte im Task-Formular (`src/features/plan/task-form.tsx:119`), uneinheitliche Kartenstruktur (u. a. `src/features/onboarding/financial-summary.tsx`), `Stat`-Erklärung als eigenes `<p>`. Rund 30 weitere, als harmlos eingestufte Kleinigkeiten stehen nur im Review.
- `design-system/lifeos/MASTER.md` ist englisch, einzelne Einträge sind deutsch (z. B. „Prüfung im Dev-Server“, `MASTER.md:133`). Offen, kosmetisch (Re-Review).

## Pre-Delivery-Checkliste

Nach `references/pro-rules.md` des ui-ux-pro-max-Skills.

| Punkt                                           | Stand     | Nachweis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keine Emojis als Icons                          | erfüllt   | Suche in `src`: Emojis nur in Domain-Testdaten, UI-Icons ausschließlich `lucide-react`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Hover-Übergänge 150–300 ms                      | erfüllt   | Code-Durchsicht: Buttons, Navigation, SegmentedNav mit `transition-colors` (150 ms); keine längeren Übergänge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Kontrast hell und dunkel ≥ 4,5:1                | erfüllt   | Vitest `src/app/globals.test.ts` (21 Paare × hell/dunkel); Soft-Flächen mitgeprüft                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Sichtbarer Fokus                                | erfüllt   | Globales `:focus-visible` in `globals.css`; Playwright `shell.spec.ts` (Skip-Link per Tastatur)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Reduced Motion                                  | erfüllt   | Globale `prefers-reduced-motion`-Regel in `globals.css`; Skelette mit `motion-reduce:animate-none`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 375/768/1024/1440 px ohne horizontalen Überlauf | teilweise | Playwright prüft 375 px und 1280 px (Vorschau, hell/dunkel). Seit `b28ca00` (28.11.2026) sind 768, 1024 und 1440 px automatisiert: öffentlich `tests/e2e/shell.spec.ts:128` (fünf Vorschau-Routen, läuft lokal), privat `tests/auth-e2e/layout-widths.spec.ts` (acht Kontoseiten, braucht Docker, in CI 46940808856 am 02.12.2026 bestanden). Vorher 768/1024/1440 px einmal manuell am 27.11.2026 auf sechs öffentlichen Routen; 1440 px zusätzlich auf drei Kontoseiten in der Auth-E2E (`calendar.spec.ts:27`, `goal-plan-links.spec.ts:32`, `home.spec.ts:21`), in CI am 28.11.2026 bestanden |
| Touch-Ziele ≥ 44 px                             | erfüllt   | `min-h-11`/`min-h-14` in `app-navigation.tsx`; Prüfung im Dev-Server                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Safe-Area der Bottom-Navigation                 | offen     | `.safe-bottom` (`src/app/globals.css:90`) wirkt nur mit `viewport-fit=cover`; `src/app/layout.tsx` setzt das bewusst nicht (Entscheidung 28.11.2026). Ohne `cover` hält der Browser Inhalte selbst aus dem unsicheren Bereich; mit `cover` bräuchten auch Kopfzeile und Seitenränder Insets, ohne Gerät nicht prüfbar. Gerätetest auf einem iPhone offen                                                                                                                                                                                                                                          |
| Sichtprüfung der privaten Seiten                | erledigt  | 30.12.2026, 206 Bilder der Online-Testumgebung, siehe Prüfstand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
