# Redesign „Klarer Kompass“ – Designdokument

Stand: 27.11.2026. Gewählte Richtung A aus drei Vorschlägen (siehe Abschnitt „Ansätze“). Dieses Dokument legt fest, wie LifeOS visuell umgebaut wird, ohne Funktionalität, Routen, Texte oder Testverträge zu verändern.

## Absicht und Warum

LifeOS soll ein ruhiges, vertrauenswürdiges Cockpit für Geld, Zeit und Ziele sein (README: großzügiger Weißraum, klare Typografie, wenig Rauschen, starke Zahlenhierarchie, hochwertige Cards, mobile first). Heute erfüllt nur die öffentliche Vorschau diesen Anspruch; der Kontobereich dahinter ist schlicht: unterstrichene Textlinks, nackte Rahmen, keine Seitenleiste, eine zweite Shell. Rund 90 UI-Dateien verwenden eigene Klassenkombinationen statt gemeinsamer Bausteine. Das Redesign ersetzt diese Streuung durch zentrale Design-Tokens und wenige Primitives und zieht alle Seiten auf einen Stand.

## Ziele

- Ein einheitliches Erscheinungsbild für Vorschau, Auth und Kontobereich: dieselbe Shell, dieselben Bausteine, dieselben Abstände.
- Zentrale Tokens in `src/app/globals.css` für Farben (hell/dunkel), Radien, Schrift, Fokus und Bedeutungsfarben. Keine Roh-Hexwerte, keine `[arbitrary]`-Werte in Komponenten.
- Responsiv von 375 px bis 1440 px ohne horizontalen Überlauf.
- WCAG AA: Text ≥ 4,5:1, Bedienelement-Ränder ≥ 3:1, sichtbarer Tastaturfokus, Ziele ≥ 44 px, Bedeutung nie nur über Farbe, reduzierte Bewegung respektiert.
- Alle bestehenden Tests bleiben unverändert grün (Vitest, öffentliche E2E, Auth-E2E, Werkzeugtests).

## Nicht-Ziele

- Keine neuen Funktionen, keine geänderten Abläufe, keine Änderungen an `src/domain`, `src/server`, Migrationen oder Server Actions.
- Keine Umbenennung von Routen, sichtbaren Texten, `aria-label`s, `data-testid`s, Element-IDs (`#budget`, `#home-goals`, `#home-ai`, `#milestones`, `#budgets`, `#income-entries`, `#expense-entries`) oder Formularfeldnamen.
- Keine Charts, keine Illustrationen, keine Animation-Bibliothek, keine neue Abhängigkeit. `next/font` ist Teil von Next.js.
- Keine Änderung der Testerwartungen. Screenshot-Dateien der Tests sind Referenzen, keine Pixelvergleiche; sie ändern sich erwartungsgemäß.

## Anti-Ziele

Ein Redesign, das schön ist, aber Tests bricht, Formularverträge verändert (zusätzliche benannte Inputs in `<form>`), zweite `role=status`/`checkbox`/`main`-Elemente pro Seite einführt oder Informationen hinter Hover versteckt, gilt als gescheitert.

## Rahmenbedingungen

- Stack: Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 (`@theme inline`), lokale shadcn-Bausteine, `lucide-react`, `next-themes` (Klasse `.dark`, Systempräferenz als Standard).
- Content Security Policy: `style-src` nur mit Nonce (Produktion), `font-src 'self'`, kein Inline-Style, kein `style=`-Attribut. Schriften müssen vom eigenen Origin kommen.
- Server Components bleiben Standard. Primitives sind serverfähig (keine Hooks), außer dort, wo heute schon `"use client"` steht.
- Repository-Regeln aus `AGENTS.md` gelten (kleine Inkremente, Lint/Typecheck/Test/Build/Format grün, keine abgeschwächten Checks).
- Lokale Umgebung: Docker-Engine und GitHub-CLI sind nicht verfügbar. Die Auth-E2E-Suite (124 Fälle) kann lokal nicht laufen; sie läuft erst in CI nach einem Push. Daher ist der Testvertrag (Anhang) verbindlich und wird im Review Zeile für Zeile geprüft.

## Ansätze

1. **Nur Tokens und Schriften tauschen.** Neue Farben und Schriften in `globals.css`, Markup bleibt. Billig, aber die Inkonsistenz des Kontobereichs (sieben Linkvarianten, drei Paginierungen, drei Kartenstile, fehlender `destructive`-Token) bliebe bestehen. Verworfen.
2. **Tokens, Primitives und Migration aller Seiten auf die Primitives.** Eine Shell, etwa zwölf Bausteine, jede Seite wird auf dieselben Bausteine umgestellt; Texte, Rollen und IDs bleiben identisch. Größter Aufwand, aber die einzige Variante, die „einheitlich auf allen Seiten“ einlöst. **Gewählt.**
3. **Neue Informationsarchitektur mit neu geschnittenen Seiten.** Würde Routen und Testverträge verändern und ist im Handoff ausdrücklich nicht freigegeben. Verworfen.

## Visuelle Sprache „Klarer Kompass“

Ruhig, editorial, großzügig. Warmes Papierweiß statt Reinweiß als Seitenhintergrund, weiße Karten mit Haarlinien, Tinte statt Schwarz. Das bestehende Tiefgrün bleibt Marke und einzige Akzentfarbe; Bernstein und Rot erscheinen nur mit Bedeutung (Warnung, Fehler, Überschreitung). Große Zahlen und Seitentitel in einer Serifen-Displayschrift geben Geldthemen Ruhe und Wertigkeit; alles andere ist eine neutrale Sans.

### Farb-Tokens

Light (`:root`) und Dark (`.dark`). Kontraste sind gegen die jeweils genannte Fläche gerechnet und werden durch einen Unit-Test geprüft.

| Token                                  | Hell                  | Dunkel                | Verwendung                                               |
| -------------------------------------- | --------------------- | --------------------- | -------------------------------------------------------- |
| `--background`                         | `#F7F5F0`             | `#121715`             | Seite                                                    |
| `--foreground`                         | `#1C2321`             | `#ECEFEA`             | Text                                                     |
| `--card` / `--card-foreground`         | `#FFFFFF` / `#1C2321` | `#1A201D` / `#ECEFEA` | Karten, Panels, Eingabeflächen                           |
| `--muted` / `--muted-foreground`       | `#ECE9E1` / `#5C6661` | `#262D29` / `#A3ADA6` | Zweitflächen, Sekundärtext (≥ 4,5:1 auf Seite und Karte) |
| `--accent` / `--accent-foreground`     | `#E6EFE9` / `#1A4A38` | `#1F3328` / `#CFE8D8` | Aktive Navigation, Hervorhebungen, Chips                 |
| `--primary` / `--primary-foreground`   | `#1F5C45` / `#FFFFFF` | `#8FD3AE` / `#0E2A1F` | Primäraktionen, Links, Fortschritt                       |
| `--border`                             | `#E2DED5`             | `#2E3935`             | Dekorative Haarlinien (Karten, Trenner)                  |
| `--input-border`                       | `#7D8781`             | `#6B7872`             | Ränder von Eingabefeldern und sekundären Buttons (≥ 3:1) |
| `--ring`                               | `#1F5C45`             | `#8FD3AE`             | Tastaturfokus                                            |
| `--success` / `--success-soft`         | `#216E4E` / `#E6EFE9` | `#8FD3AE` / `#1F3328` | Erreicht, erledigt                                       |
| `--warning` / `--warning-soft`         | `#8A5A00` / `#FBF1DC` | `#E3B35A` / `#2E2614` | Budget fast ausgeschöpft, Zieldatum knapp                |
| `--destructive` / `--destructive-soft` | `#B3261E` / `#FBE9E7` | `#F2938A` / `#3A1F1C` | Fehler, überschritten, löschen                           |

Tailwind-Mapping in `@theme inline`: `--color-<token>` für jeden Token, zusätzlich `--color-success-soft`, `--color-warning-soft`, `--color-destructive-soft`, `--color-input-border`. Damit funktionieren `text-destructive`, `bg-warning-soft`, `border-input-border` usw. Die heute an sieben Stellen verwendete, aber nicht definierte Klasse `text-destructive` wird dadurch wirksam.

Alpha-Tints wie `bg-accent/40` oder `border-primary/20` werden durch die Soft-Tokens ersetzt.

### Typografie

- `--font-sans`: Inter über `next/font/google` (variable, Subset `latin`, `display: swap`, CSS-Variable `--font-inter`), Fallback `system-ui, sans-serif`. Text, UI, Formulare, Tabellen.
- `--font-display`: Fraunces über `next/font/google` (variable, Achsen `opsz`, `SOFT`, `WONK`, Subset `latin`, CSS-Variable `--font-fraunces`), Fallback `Georgia, serif`. Nur für Seitentitel (h1), Kennzahlen und den Markennamen.
- Beide Schriften werden beim Build heruntergeladen und vom eigenen Origin ausgeliefert; der Browser kontaktiert Google nicht. Das erfüllt `font-src 'self'`. Ist der Build-Rechner offline, schlägt der Build fehl; dann ist `next/font/local` mit eingecheckten WOFF2-Dateien der Ausweg (bewusst nicht Standard, um Binärdateien zu vermeiden).
- Skala (Tailwind-Klassen, keine Sondergrößen):
  - Seitentitel: `font-display text-3xl sm:text-4xl font-medium tracking-tight leading-[1.1]` → als Utility `.text-display` in `globals.css`, damit `leading` kein Arbitrary-Wert in Komponenten ist.
  - Kennzahl: `font-display text-3xl font-medium tabular-nums` (`.text-stat`).
  - Abschnittstitel (h2): `text-lg font-semibold tracking-tight`.
  - Untertitel (h3): `text-base font-semibold`.
  - Fließtext `text-base`, Sekundärtext `text-sm text-muted-foreground`, Kleingedrucktes `text-xs leading-relaxed text-muted-foreground`.
  - Eyebrow: `.eyebrow` = `text-xs font-medium uppercase tracking-[0.12em] text-primary` (einmal definiert in `globals.css`).
- Zahlen immer `tabular-nums`; Minuszeichen bleibt U+2212 aus `formatEuro`.

### Form, Abstand, Tiefe

- Radien über `--radius: 0.75rem`: `rounded-sm` 6 px (Chips, Badges), `rounded-md` 8 px (Buttons, Eingaben, Navigationspunkte), `rounded-lg` 12 px (Karten, Panels, Callouts), `rounded-xl` 16 px (Hero-Fläche, Icon-Kacheln). `rounded-2xl` wird nicht mehr verwendet.
- Keine Schatten auf Karten. Einziger Schatten: `--shadow-overlay` für die mobile Bottom-Navigation.
- Seitenrhythmus: Seite `space-y-8`, Abschnitt `space-y-4`, Karte `p-5 sm:p-6`, Listeneintrag `p-4`, Callout `p-4`. Drei Inhaltsbreiten, jeweils als `mx-auto w-full` auf der Seitenwurzel: `max-w-6xl` nur für die beiden Dashboards (`/` und `/account/home`, mit Zwei-Spalten-Raster ab `lg`); `max-w-4xl` für Übersichts- und Listenseiten (Money-Monat, Fixkosten, Goals-Liste, Zieldetail, Aufgaben, Kalender, Verknüpfungslisten, Hinweise, Wochenrückblick, alle Life-AI-Seiten, Vorschau-Modulseiten) als einspaltige Listen ohne neues Desktop-Layout, einzige Ausnahme: auf dem Money-Monat stehen Summen- und Budgetkarte ab `lg` nebeneinander (`grid gap-6 lg:grid-cols-2`); `max-w-2xl` für alle Formular-, Bestätigungs- und Einrichtungsseiten sowie Auth, Profil und Passwort. Der Marker `has-[.home-dashboard]:max-w-5xl` entfällt.
- Bewegung: `transition-colors duration-150` auf interaktiven Elementen, sonst nichts. Die bestehende `prefers-reduced-motion`-Regel bleibt.
- Fokus: `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px }` global; Primitives entfernen den Fokus nie.

### Shell

Eine Komponente `AppShell` mit `mode: "preview" | "account" | "auth"` ersetzt `AppShell` und `AccountShell`.

- Desktop (`lg` und größer): linke Seitenleiste 240 px, `bg-card`, rechte Haarlinie. Oben Marke (Icon-Kachel in `bg-primary` + Wortmarke in `font-display`), darunter Navigation als vertikale Liste mit Icon und Label, aktiver Punkt `bg-accent text-accent-foreground`. Fußbereich: Theme-Umschalter. Die Shell rendert keinen „Abmelden“-Button; `SignOutButton` bleibt wie heute Teil der Seiten Profil, Home und Money (Tests erwarten genau einen sichtbaren Button „Abmelden“ auf `/account`, Desktop und Mobil, mit seinem `role=alert` innerhalb von `main`). Inhalt: Kopfzeile 64 px mit Eyebrow-Pfad und Aktionen, darunter `<main id="main-content" tabIndex={-1}>` mit `px-6 py-8 lg:px-10 lg:py-10`.
- Mobil: Kopfzeile mit Marke, Theme-Umschalter und (Kontomodus) Icon-Links „Hinweise“ und „Profil“ mit sichtbarem Text für Screenreader (`sr-only`), fixe Bottom-Navigation mit den fünf Kernbereichen (Icon + Label, `min-h-14`, `padding-bottom: env(safe-area-inset-bottom)`), `main` erhält unten Platz (`pb-24 lg:pb-10`).
- Navigation: `AppNavigation` bekommt Props `items` und `label` mit heutigen Defaults (öffentlich: `Hauptnavigation`, fünf Einträge). Kontomodus: ein `<nav aria-label="Persönliche Bereiche">` mit Home, Money, Plan, Goals, AI, Hinweise, Profil (Desktop). Mobil zeigt die Bottom-Navigation dieselbe `nav` mit den ersten fünf Einträgen, Hinweise und Profil liegen als Links in der Kopfzeile außerhalb der `nav`; pro Breakpoint ist jeder Linkname genau einmal sichtbar. Die aktive Markierung bleibt `aria-current="page"` mit heutiger Pfadlogik (exakt für `/`, sonst Präfix mit Trenner).
- Skip-Link „Zum Inhalt springen“ bleibt erstes fokussierbares Element in allen Modi und führt auf `#main-content`.
- Fußzeile (`<footer>`, `contentinfo`) im Vorschaumodus mit dem bestehenden Text „LifeOS entsteht Schritt für Schritt. Diese Vorschau speichert noch keine persönlichen Daten.“ Im Konto- und Auth-Modus enthält die Fußzeile unter `main` den Link „Zur Dashboard-Vorschau“ → `/` (auf allen Breakpoints sichtbar; Tests klicken ihn auf `/auth/login`).
- Auth-Modus: zentrierte Spalte `max-w-md`, Marke oben links, Theme-Umschalter oben rechts, keine Navigation.
- 404 (`src/app/not-found.tsx`) wird sowohl für unbekannte URLs ohne Layout als auch für `notFound()` innerhalb des Konto-Layouts gerendert; heute entstehen dabei zwei `main`-Landmarks. Die Seite rendert deshalb weder Shell noch `main`: nur `<div className="mx-auto w-full max-w-2xl px-6 py-12">` mit `PageHeader` (Eyebrow „404“, Titel „Diese Seite gibt es nicht.“) und `ButtonLink href="/"` „Zur Startseite“. Für unbekannte URLs fehlt damit die Navigation; das ist für eine 404 hinnehmbar und entspricht dem heutigen Stand. Die Fehlerseite `src/app/error.tsx` wird von `account/error.tsx` und `auth/error.tsx` re-exportiert und rendert dort bereits innerhalb des jeweiligen Layouts; sie bekommt daher keine Shell, nur `Card`, `PageHeader titleAs="h1"` und `Button`. Ladeseiten behalten ihre Skelette (`role=status`, `motion-reduce:animate-none`) mit `rounded-lg` statt `rounded-2xl`.

### Primitives (`src/components/ui`)

Ohne neue Abhängigkeit: Varianten als Objekte von Klassenstrings plus `cn()`. Jede Primitive leitet `className` und restliche Props durch.

| Primitive                     | Zweck und Vertrag                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                      | `variant: "primary" \| "secondary" \| "ghost" \| "destructive"`, `size: "md"` (44 px) \| `"lg"` (48 px, Formular-Submits). Native `<button>`. `disabled:opacity-60`. Fokusring aus Token.                                                                                                                                                                                                          |
| `ButtonLink`                  | Gleiche Varianten/Größen, rendert `next/link` oder `<a>` (wenn `reload` gesetzt oder `href` mit `#`/`http`). Ersetzt alle als Button gestylten Links.                                                                                                                                                                                                                                              |
| `TextLink`                    | Unterstrichener Textlink in Textfarbe, `tone: "default" \| "muted" \| "destructive"`, immer `min-h-11 inline-flex items-center`, optional `icon`. Rendert Link oder `<a>` wie `ButtonLink`. Ersetzt ~150 Vorkommen.                                                                                                                                                                                |
| `Field`                       | Nimmt `id`, `label`, `help?`, `error?`, `children` (Control). Verdrahtet `htmlFor`, `aria-describedby` (`${id}-help`, `${id}-error`) und `aria-invalid` über eine Render-Prop oder `cloneElement`; Fehler nur rendern, wenn vorhanden; Fehlertext in `text-destructive` mit vorangestelltem, für Screenreader sichtbarem „Fehler:“-Präfix als `sr-only`, damit Farbe nicht das einzige Signal ist. |
| `Input`, `Textarea`, `Select` | Gemeinsame Klassen: `min-h-12 w-full rounded-md border border-input-border bg-card px-3 text-base`, `read-only:bg-muted`.                                                                                                                                                                                                                                                                          |
| `Checkbox`                    | Natives Input, `size-5 accent-primary`, plus `ConfirmCheckbox` (umrandetes Label mit Text, `min-h-12`) für Lösch- und Bestätigungsformulare; mit `type="radio"` dient dasselbe Label-Muster den Auswahlkarten im Onboarding („Aufgaben vorerst überspringen“ / „Erste Aufgaben erfassen“).                                                                                                         |
| `Card`                        | Bestehende Datei; Radius `rounded-lg`, Padding `p-5 sm:p-6` über `CardContent`/`CardHeader`, `CardTitle` als `h2` mit `text-lg font-semibold tracking-tight`, neu `CardFooter`.                                                                                                                                                                                                                    |
| `PageHeader`                  | `eyebrow?`, `title`, `description?`, `actions?`, `titleAs = "h1"`. Titel in `.text-display`.                                                                                                                                                                                                                                                                                                       |
| `Callout`                     | `tone: "neutral" \| "info" \| "success" \| "warning" \| "destructive"`, optional `icon`, optional `role` (`alert`/`status`), `title?`. Flächen aus `*-soft`, Text aus Tokenfarbe plus Icon, damit Bedeutung nicht nur Farbe ist.                                                                                                                                                                   |
| `Badge`                       | `tone` wie Callout, `rounded-sm`, `text-xs font-semibold`.                                                                                                                                                                                                                                                                                                                                         |
| `Pagination`                  | Ersetzt `features/goals/link-pages.tsx` und drei Inline-Kopien. Props `label`, `page`, `count`, `pageSize = 25`, `unit`, `href(page)`, `previousLabel = "Vorherige Seite"`, `nextLabel = "Nächste Seite"`. Rendert `<nav aria-label={label}>`, Zähler „Seite N · M {unit}“. Links als `next/link` oder `<a>` wählbar, weil einige Flows einen Vollreload brauchen.                                 |
| `EmptyState`                  | Bestehende Datei; bekommt `description`, optional `icon`, optional `action` (TextLink/ButtonLink); keine Pflicht-`href` mehr.                                                                                                                                                                                                                                                                      |
| `Progress`                    | Bestehende native `<progress>`; Höhe 8 px, Hintergrund `bg-muted`, Füllung `bg-primary`, Radius voll.                                                                                                                                                                                                                                                                                              |
| `Stat`                        | Label, Wert in `.text-stat`, Beschreibung; `KpiCard` baut darauf auf.                                                                                                                                                                                                                                                                                                                              |
| `FormAlert`                   | Callout mit `role` (`"alert"` Standard, `"status"` für Erfolgsmeldungen wie im Hinweis-Prüfformular), `tone` (`destructive` Standard, `info`, `success`), Nachricht und optionalem Wiederherstellungslink (`recoveryHref`, `recoveryLabel` „Aktuellen Stand öffnen“ oder „Aktuellen Stand neu laden“, Vollreload-`<a>`). Rendert nichts ohne Nachricht.                                            |
| `SegmentedNav`                | `<nav aria-label>` mit Links, `aria-current="page"` → `bg-accent text-accent-foreground`; für Zielarten, Aufgabenstatus/-ansicht, Kalenderansicht, Vorschau-Umschalter bleibt ein Button-`group` mit `aria-pressed`.                                                                                                                                                                               |
| `SectionHeading`              | `h2`/`h3` mit optionalem Aktions-Slot (Link rechts), ersetzt die Kopfzeilen der Listenabschnitte.                                                                                                                                                                                                                                                                                                  |

Entfernt werden: `AccountShell`, `features/goals/link-pages.tsx` (ersetzt), `AreaLink` in `home-overview.tsx` (→ `TextLink` mit Icon), doppelte `inputClass`/`fieldClass`-Konstanten.

### Seitenmuster

- Jede Seite beginnt mit `PageHeader` (Eyebrow: Bereich · Kontext, z. B. „Money · September 2026“). Titeltexte bleiben wörtlich erhalten (Tests prüfen h1).
- Listen: `ul` mit `li` als Karte (`rounded-lg border bg-card p-4`), Titel als Überschrift der bisherigen Ebene, Metazeile `text-sm text-muted-foreground`, Aktionszeile `flex flex-wrap gap-x-5 gap-y-1` mit `TextLink`s; destruktive Aktionen `tone="destructive"`.
- Formulare: `Field` je Steuerelement, Submit als `Button size="lg"` volle Breite auf Mobil, `w-auto` ab `sm`; `FormAlert` direkt über den Aktionen; Abbrechen als `TextLink`. `fieldset disabled` bleibt (Pending), `legend` bleibt `sr-only`.
- Leerzustände: `EmptyState` in einer Karte, gleicher Text wie heute.
- Statuszeilen (`role="status"`) bleiben einzelne `<p>`-Elemente; pro `main` genau eines.
- Hinweise mit Bedeutung: „Budget überschritten“, „Zieldatum überschritten“, „Überfällig“ als `Badge tone="destructive"` bzw. `warning`; Text bleibt identisch.
- Dashboard (Home privat und Vorschau): KPI-Reihe aus `Stat`-Karten (Kennzahlen in Fraunces), darunter zwei Spalten ab `lg` (Heute / Dein Monat), Ziele als Karten mit `Progress`, „Ein Blick lohnt sich“ als `Callout tone="warning"` oder `neutral`, je nachdem, ob Hinweise vorliegen.

### Barrierefreiheit (Prüfliste für jede Seite)

- Textkontrast ≥ 4,5:1 hell und dunkel (Unit-Test auf Token-Paare; manuell für Soft-Flächen).
- Eingaberänder und Fokusring ≥ 3:1.
- Alle Links/Buttons ≥ 44 px hoch, Formularfelder 48 px, Bottom-Navigation 56 px.
- Fehler: Text + Farbe + `aria-invalid` + `aria-describedby`; Alerts mit `role="alert"`.
- Icons `aria-hidden`, nie allein bedeutungstragend; Icon-Links haben `sr-only`-Text.
- Reihenfolge der Überschriften bleibt (h1 → h2 → h3), Regionen behalten ihre Namen (`aria-labelledby`/`aria-label`).
- Kein horizontaler Überlauf bei 375 px; lange Namen mit `break-words`/`min-w-0`.
- Deaktivierte Fieldsets dimmen nur Steuerelemente, nicht erläuternden Text (Life-AI-Formular).

## Was festgelegt ist (Entscheidungen)

- Arbeitskopie ist `C:\Users\lucae\LifeIO` (NTFS, funktionierende Installation). Die FAT32-Kopie unter `D:\Luca\LifeIO` erhält am Ende den Branch per `git fetch` aus der C:-Kopie; dort wird nicht gebaut.
- Branch `claude/redesign-klarer-kompass` auf `codex/claude-handoff-20261127`. Kein Push, kein Merge ohne Zustimmung.
- Reihenfolge: Tokens/Schriften → Primitives → Shell → Vorschauseiten → Auth/Profil/Onboarding → Home → Money → Goals → Plan → AI/Review/Hinweise → Doku. Jede Stufe ein eigener Commit, Lint/Typecheck/Vitest nach jeder Stufe, Build und öffentliche E2E nach Shell, nach Home und am Ende.
- Design-System-Quelle: `design-system/lifeos/MASTER.md` (von ui-ux-pro-max angelegt, mit den obigen Tokens überschrieben) und `docs/design/DESIGN_SYSTEM.md` (Kurzfassung, Verweis).

## Dem Umsetzenden überlassen

- Genaue Icon-Wahl aus `lucide-react` je Navigationspunkt und Callout (bestehende Icons beibehalten, wo vorhanden).
- Interne Aufteilung der Shell in Unterkomponenten (`Sidebar`, `MobileNav`, `TopBar`).
- Ob `Field` das Steuerelement über Render-Prop oder `cloneElement` verdrahtet; Bedingung: `aria-describedby`-IDs bleiben `${id}-help`/`${id}-error`, und bestehende feste IDs (`ai-question`, `money-help`, `task-due-help`, `event-zone-help`) bleiben erhalten.
- Reihenfolge der Migration innerhalb eines Bereichs.

## Risiken

- `next/font` und die Nonce-CSP: Die Schrift-CSS liegt in Produktion in der gebündelten CSS-Datei; falls Next doch Inline-Styles einfügt, meldet `tests/e2e/csp.spec.ts` Verstöße. Dann Fallback `next/font/local` plus Prüfung, ob ein `<link rel="preload">` genügt.
- Auth-E2E kann lokal nicht laufen. Mitigation: Testvertrag im Anhang, Review gegen diese Liste, CI nach Push.
- Die Home-Studie (`docs/HOME_COMPREHENSION_TEST.md`) basiert auf Bildschirmaufnahmen der alten Oberfläche; sie muss nach dem Redesign neu erzeugt werden (`pnpm test:home:prepare`). Das ist dokumentiert, nicht Teil dieses Umbaus.
- Umfang: ~90 Dateien. Mitigation: Primitives zuerst, dann bereichsweise Migration mit eigenem Commit und eigenem Review.

## Anhang: Testvertrag (muss unverändert bleiben)

Quelle: Auswertung aller Spezifikationen unter `tests/e2e`, `tests/auth-e2e`, `src/**/*.test.tsx` am 27.11.2026. Bei Zweifel gilt die Testdatei.

Shell und Vorschau

- `nav[aria-label="Hauptnavigation"]` mit genau den Links Home `/`, Money `/money`, Plan `/plan`, Goals `/goals`, AI `/ai`; genau ein `aria-current="page"`; keine Markierung für `/money-other`.
- Erstes fokussierbares Element: Link „Zum Inhalt springen“; Enter fokussiert `main`.
- `footer` (contentinfo) enthält „speichert noch keine persönlichen Daten“ (Vorschau).
- Button „Farbschema wechseln“ schaltet `.dark` auf `html`; Zustand überlebt Reload.
- h1-Texte: „Dein Tag, mit Überblick.“, „Dein Geld, gut sortiert.“, „Platz für das Wesentliche.“, „Aus Wünschen werden Ziele.“, „Dein Alltag im Zusammenhang.“, „Diese Seite gibt es nicht.“ (404 mit Status 404 und Link „Zur Startseite“).
- Links: „Private Finanzübersicht öffnen“ → `/account/money`, „Private Ziele öffnen“ → `/account/goals`, „Private Aufgaben öffnen“ → `/account/plan`, „Privaten Kalender öffnen“ → `/account/plan/calendar`, „Privaten KI-Monatsüberblick öffnen“ → `/account/ai`, „Zum Überblick“ → `/`, „Mein Konto“ → `/account`.
- Dashboard-Vorschau: Text „Alle gezeigten Daten sind fiktiv.“, Buttons „Beispieldaten“/„Ohne Einträge“ mit `aria-pressed` (Fokus bleibt nach Enter/Space), Liste „Beispiel-Tagesplan“ mit 3 Einträgen, Text „Beispieltag · Samstag, 19. September 2026“, Progressbars „Fortschritt: Notgroschen“ (60) und „Fortschritt: Auszeit am Meer“ (70), Text „Er ist kein Kontostand“, Links „Plan ansehen“/„Goals ansehen“/„Money ansehen“, Leeransicht: Überschrift „Dein Überblick beginnt mit dir.“, keine Progressbar, kein „820,00 €“, kein „0,00 €“ in `main`, Text „Noch kein Monatsüberblick“, Link „Money entdecken“ → `/money`.
- `document.documentElement.scrollWidth <= innerWidth` auf jeder Seite, hell und dunkel, Desktop und 375 px.

Kontobereich allgemein

- Genau ein `main`; alle `role=alert`/`role=status` innerhalb von `main`; pro Seite höchstens ein `role=status` und (auf Lösch-/Bestätigungsseiten) genau eine Checkbox.
- `nav[aria-label="Persönliche Bereiche"]` mit Link „AI“ (exakt) → `/account/ai`.
- Formulare: keine zusätzlichen benannten Inputs (Life-AI prüft `FormData` exakt); Eingabewerte bleiben nach Fehlern erhalten; `aria-invalid="true"` auf fehlerhaften Feldern; Fehlertexte sichtbar.
- Link „Abbrechen und zurück“ und Link „Aktuellen Stand öffnen“ (im Alert) in allen Formularen.

Home (`/account/home`)

- h1 „Hallo, {Name}.“; Label „Monat auswählen“ (type=month); Button „Monat anzeigen“ (Enter und Klick).
- `data-testid="home-available"` in `main`, Texte wie „800,00 €“, „Noch unvollständig“, „−439,99 €“; Text „Kein Kontostand“.
- Regionen „Heute“ (genau 3 `listitem`, Zähltexte wie „1 offene Aufgabe für heute“), „Ein Blick lohnt sich“, „Deine Ziele“ (Ziele als `li`, Texte „Zieldatum überschritten“, „Seite 2 · 7 Ziele“, Progressbar „Fortschritt: Reserve“ = 35), „Dein Überblick mit Life AI“.
- IDs `home-goals`, `home-ai`; Links „Nächste Zielseite“, „Vorherige Zielseite“, „Erstes Ziel anlegen“, „Monatsdetails in Money“ → `/account/money?month=…`, „Wochenrückblick öffnen“ → `/account/review`, „Benachrichtigungen öffnen“ → `/account/notifications`, „Aufgabe anlegen“, „Termin anlegen“, „Reise planen“, Regex-Links „Meinen Monat einordnen“/„Meine Woche einordnen“/„Meine Ziele einordnen“, „KI-Bereich schließen“, „Ziele für die KI-Übersicht anlegen“, „Erste Zielseite für die KI öffnen“, „Datenvorschau erneut laden“.
- Vitest rendert `await HomeAiPreview(props)`: bleibt asynchrone Server-Komponente.

Money

- `data-testid` `month-available`, `budget-usage` („90 % genutzt“), `budget-remaining` („50,00 € verbleibend“; fehlt ohne Budget); Karte `id="budget"`.
- Links/Buttons: „Einnahme hinzufügen“, „Ausgabe hinzufügen“, „{Name} bearbeiten“, „{Name} löschen“, „Fixkosten verwalten“, „Sparziele verwalten“, Zielname als Linktext, „{Name} ändern“, „{Name} Verlauf öffnen“, „{Name} Endmonat festlegen“, „Fixkosten hinzufügen“, „Monatsbudget anlegen“, „Budget bearbeiten“, „Budget entfernen“, „Verknüpfte Ziele ansehen“, „{Ziel} öffnen“, „Zurück zum Monatsbudget“, „Spätere Fassung öffnen“, „Eintrag speichern“, „Jetzt löschen“, „Fixkosten speichern“, „Fixkosten beenden“, „Budget speichern“, „Budget löschen“.
- Labels: „Bezeichnung“, „Betrag (€)“, „Datum“, „Monat“, „Kategorie“, „Monat auswählen“, „Monatlicher Betrag (€)“, „Monatslimit (€)“, „Letzter gültiger Monat (optional)“, „Änderung gültig ab“, „Budgetmonat“ (readonly beim Update); Checkbox-Labels „Diesen Eintrag endgültig löschen“, „Fixkosten nach dem gewählten Monat beenden“, „Dieses Monatsbudget endgültig löschen. Meine Ausgaben bleiben erhalten.“
- Texte: „30.9.2026 · Lebensmittel“ (ein Element), „Budget überschritten“, „200,00 € geplant“, „1.000,00 € monatlich“, „Du hast noch kein Sparziel angegeben.“, Überschrift „Früherer Fixkostenstand“, Alerts „Bitte bestätige“, „inzwischen geändert“, „ungültig“; Paginierung `nav` „Fixkosten Seiten“, „Verknüpfte Ziele Seiten“, Text „Seite 2 · 26 Verknüpfungen“.

Goals

- `data-testid` `goal-balance`, `goal-progress` („35 % erreicht“), `goal-forecast`, `goal-deadline`, `milestone-count` („N von M Meilensteinen erledigt“); keines davon auf persönlichen Zielen außer `milestone-count`.
- Regionen „Deine Meilensteine“, „Verknüpfte Monatsbudgets“; Navigationen „Zielarten“ (Link „Persönliche Ziele“ mit `aria-current`), „Meilensteine Seiten“, „Auswahlseiten“, „Verknüpfungsseiten“, „Einzahlungen Seiten“, „Sparziele Seiten“/„Persönliche Ziele Seiten“, „Ziel-Plan-Ansicht“, „Verknüpfte Budgets Seiten“.
- `summary` „So wird die Prognose berechnet“ bleibt natives `details/summary`, per Tab von „Sparziel bearbeiten“ erreichbar.
- Labels, Buttons, Links wie im Audit (u. a. „Name deines Sparziels“, „Zielbetrag (€)“, „Sparziel speichern“, „Einzahlung speichern“, „Stornierung bestätigen“, „Persönliches Ziel speichern“, „Meilenstein speichern“, „Entfernen bestätigen“, „Als erledigt markieren: {Titel}“, „Wieder öffnen: {Titel}“, „Dieses Budget verknüpfen“, „Budget suchen“, „Aufgabe/Termin mit Ziel verknüpfen“, „Sparziel anlegen“, „Persönliches Ziel anlegen“, „{Name} öffnen“, „Sparziel bearbeiten“, „Einzahlung erfassen“, „Sparprognose mit Life AI verstehen“, „Verknüpfte Aufgaben“, „Verknüpfte Termine“, „Monatsbudget verknüpfen“, „Zu den Verknüpfungen“, „Ziele gemeinsam mit Life AI betrachten“).
- Texte: „Ziel erreicht“, „Verlauf der Sparraten“, „Storniert · zählt nicht zum Sparstand“, „Auf dieser Seite gibt es keine Meilensteine.“, „Du hast noch kein persönliches Ziel angelegt.“

Plan

- h1 „Deine Aufgaben“, „Dein Kalender“; Aufgabentitel als Überschrift; Termintitel als h3 in Region „Termine am dd.mm.yyyy“; `PlanTargetSummary` mit h2.
- Navigationen „Aufgabenstatus“ (Offen/Erledigt), „Aufgabenansicht“ (Tag/Woche/Ohne Datum), „Kalenderansicht“, „Zielseiten“; `aria-current="page"` auf aktivem Filter.
- Labels „Titel der Aufgabe“, „Priorität“, „Fällig am (optional)“, „Tag auswählen“, „Tag in der gewünschten Woche“, „Titel des Termins“, „Beginn“, „Ende“, „Beginn: bei doppelter Uhrzeit“, „Ende: bei doppelter Uhrzeit“; Checkboxen „Diese Aufgabe löschen“, „Diesen Termin löschen“.
- Buttons „Aufgabe speichern“, „Aufgabe löschen“, „Als erledigt markieren: {Titel}“, „Wieder öffnen: {Titel}“, „Termin speichern“, „Termin löschen“, „Zeitraum anzeigen“; Links „Aufgabe anlegen“, „Termin anlegen“, „Verknüpfte Ziele“, „Diese Woche mit Life AI einordnen“, „{Titel} bearbeiten/löschen“, „Verknüpfung mit {Ziel} entfernen“.
- `role=status` Texte wie „26 Termine im Zeitraum · 25 auf dieser Seite“ (exakt), „0 offene …“; Texte „Fällig am 30.09.2026“, „Priorität: Hoch“, „· Überfällig“, „28.09.2026 – 04.10.2026“, „Seite 2 · 26 Aufgaben“, „Keine Termine in diesem Zeitraum“, Fehlertexte „Das Ende muss nach dem Beginn liegen.“

Life AI

- Button „Mit OpenAI erklären“ (deaktiviert bis Checkbox), genau eine Checkbox, `role=status` mit „nicht eingerichtet“/„werden geprüft“, `role=alert` mit „geändert“, Regionen „KI-Erklärung“, „Verwendete Monatsdaten“, „Verwendete Prognosedaten“, „Verwendete Zieldaten“, „Verwendete Aufgaben und Termine“, „Aufgabenausschnitt“, „Terminausschnitt“, `nav` „KI-Zielseiten“; Labels „Deine Frage zum Monat (optional)“ usw.; Links „Quelle: …“, „… neu laden“, „… prüfen“, „Sparziel auswählen“, „Aufgaben und Termine mit Life AI“, „Nächste Zielseite“, „Zur ersten Zielseite“; Überschriften „Dein Sparziel mit Life AI“, „Deine Ziele mit Life AI“, „Deine Woche mit Life AI“, „Sparprognose nicht verfügbar“, „Keine Ziele auf dieser Seite“, „Noch keine Ziele erfasst“.
- Eingabe in die Frage setzt die Zustimmung zurück und deaktiviert den Button wieder.

Auth und Profil

- Labels „E-Mail-Adresse“, „Passwort“ (exakt), „Bestätigungscode“, „Anzeigename“, „Zeitzone“ (Select), „Neues Passwort“; Buttons „Anmelden“, „Konto erstellen“, „E-Mail bestätigen“, „Profil speichern“, „Abmelden“ (exakt), „Code anfordern“, „Passwort speichern“ (auch auf `/auth/recovery`, dort bis 01.12.2026 „Code prüfen“); h1 „Richte dein Profil ein.“; genau ein `role=status` auf `/account` mit exakt „Dein Profil wurde gespeichert.“; Links „Passwort vergessen?“, „Mein Konto“ (exakt, `/account`), „Zur Dashboard-Vorschau“ (exakt, `/`, auch auf `/auth/login`), „Mein Dashboard öffnen“ → `/account/home`, „Meine Finanzübersicht öffnen“ → `/account/money?month=…`, „Weiter zur Einrichtung“ → `/account/onboarding/income`; Alerts „ungültig oder abgelaufen“, „Anmeldung fehlgeschlagen“; auf `/auth/login` ist der Skip-Link erster Tab-Stopp. Der Theme-Umschalter bleibt ein `<button>` (kein Switch, keine Checkbox).

Onboarding

- `<nav aria-label="Einrichtungsschritte">` mit `<ol>` und `aria-current="step"`; Schrittlinks „1. Einkommen“, „2. Fixkosten“, „4. Aufgaben“, „5. Übersicht“, „Zum Profil · später weitermachen“; Buttons „Speichern und weiter“, „Weitere Fixkosten hinzufügen“, „Weitere Aufgabe hinzufügen“ (deaktiviert ab 3), „Aufgabe 2 entfernen“, „Einrichtung abschließen“; Labels „Kein Einkommen angeben“, „Keine Fixkosten angeben“, „Noch kein Sparziel angeben“, „Aufgaben vorerst überspringen“, „Erste Aufgaben erfassen“ (native Radio/Checkbox in umrandeten Labels), „Dein Startmonat“, „Bezeichnung des Einkommens“, „Monatliches Nettoeinkommen (€)“, „Bezeichnung 1/2“, „Monatsbetrag 1/2 (€)“, „Name deines Sparziels“, „Zielbetrag (€)“, „Bereits gespart (€)“, „Geplante monatliche Sparrate (€)“, „Titel 1/2/3“, „Priorität 1“, „Fällig am 1 (optional)“; Alerts „In einem anderen Tab“, „Es wurde nichts gespeichert“; Link „Aktuellen Stand neu laden“; Texte „werden beim Fortfahren entfernt“, „1.360,51 €“, „−439,99 €“, „Noch unvollständig“, „Kein Sparziel angegeben“, „Du startest ohne erste Aufgaben.“; übersprungene Aufgabenfelder bleiben `hidden` + `disabled`; genau eine Progressbar (35) auf dem Übersichtsschritt.

Wochenrückblick

- Label „Tag in der gewünschten Woche“; Buttons „Woche anzeigen“, „Wochenrückblick erstellen“ (fehlt für unfertige Wochen), „Rückblick aktualisieren“; Region „Datenstand“ (exakt) mit „Gespeicherte Fassung 1/2“; `data-testid="review-week-spent"` mit exakt „125,00 €“ bzw. „Keine erfasst“; Texte „Noch kein Rückblick für diese Woche“, „125,00 € weniger“, „Volle Monatswerte zum Datenstand“, „Noch keine ausreichende Datengrundlage“, „Diese Woche ist noch nicht abgeschlossen“; `summary` „Zuletzt gespeicherte Wochen“ bleibt natives `details/summary`; `nav` „Gespeicherte Rückblicke“ mit Link „Woche ab 28.09.2026“; Aufgabentitel als Link → `/account/plan/{id}`; Alert „inzwischen aktualisiert“ mit Link „Aktuellen Stand neu laden“; Regionen `review-insights/-money/-goals/-tasks/-next` über `aria-labelledby`.

Hinweise

- Jeder Hinweis ist genau ein `<article aria-labelledby>`; sonst kein `article` auf der Seite. Button „Hinweise prüfen“ (exakt), in jeder Karte „Als gelesen markieren“ / „Als ungelesen markieren“ (exakt) und Link „Originaleintrag öffnen“ (exakt); `nav` „Hinweise filtern“ mit Links „Nur ungelesene“, „Alle Hinweise“ (exakt, `aria-current`), `nav` „Hinweisseiten“ mit „Nächste Seite“, „Zur ersten Seite“; Texte „Noch keine Hinweise gespeichert“, „4 neue Hinweise gespeichert“, „4 ungelesen“, „27 ungelesen · 27 insgesamt“, „Keine ungelesenen Hinweise“; Erfolgsmeldung des Prüfformulars als `role=status`, Konflikt „inzwischen geändert“ als `role=alert` mit Link „Aktuellen Stand neu laden“.

Zustände

- Ladeseiten: `role=status` mit sichtbarem Text, Skeletons mit `motion-reduce:animate-none`; Fehlerseite `role=alert` mit h1 und Retry-Button; 404 mit `meta[name=robots]` `noindex`.
