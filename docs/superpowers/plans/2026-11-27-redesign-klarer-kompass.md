# Redesign „Klarer Kompass“ – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** LifeOS bekommt auf allen Seiten das Design „Klarer Kompass“ (Tokens, Schriften, Primitives, eine Shell), ohne Texte, Routen, Rollen, IDs oder Tests zu verändern.

**Architecture:** Zuerst zentrale Tokens und Schriften in `globals.css`/`layout.tsx`, dann ~14 serverfähige Primitives in `src/components/ui`, dann eine gemeinsame `AppShell` mit drei Modi, danach Migration der Feature-Screens bereichsweise auf die Primitives. Jede Stufe ist ein eigener Commit mit grünem Lint/Typecheck/Vitest; Build und öffentliche E2E nach Shell, Home und am Ende.

**Tech Stack:** Next.js 16.3.5 (App Router, `next/font/google`), React 19, TypeScript strict, Tailwind CSS 4 (`@theme inline`), `lucide-react`, `next-themes`, Vitest + Testing Library, Playwright. Keine neue Abhängigkeit.

**Spec:** `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md`

## Global Constraints

- Arbeitsverzeichnis `C:\Users\lucae\LifeIO`, Branch `claude/redesign-klarer-kompass`. Befehle mit `corepack pnpm <script>` (pnpm 10.34.5 ist nicht im PATH). Kein Push, kein Merge.
- Keine neue Abhängigkeit; keine Änderung an `src/domain`, `src/server`, `supabase/`, Server Actions, Tests (außer neuen Tests und `src/components/app-navigation.test.tsx` für neue Props).
- Sichtbare Texte, `aria-label`s, `data-testid`s, Element-IDs, Formularfeldnamen, hrefs und Überschriftenebenen bleiben exakt (Testvertrag im Spec-Anhang). Keine zusätzlichen benannten Inputs in `<form>`. Pro Seite höchstens ein `role="status"`, auf Bestätigungsseiten genau eine Checkbox, genau ein `main`.
- Keine Roh-Hexwerte, keine `[arbitrary]`-Tailwind-Werte, kein `style=`-Attribut, kein Inline-Script in Komponenten. `rounded-2xl` und Alpha-Tints (`bg-accent/40`) nicht mehr verwenden.
- Server Components bleiben Standard; `"use client"` nur dort, wo es heute steht (plus `AppNavigation`).
- Radien: `rounded-sm` Chips, `rounded-md` Buttons/Eingaben/Navigationspunkte, `rounded-lg` Karten/Callouts, `rounded-xl` Hero/Icon-Kacheln. Mindesthöhen: Links/Buttons `min-h-11`, Formularfelder/Submit `min-h-12`, Bottom-Navigation `min-h-14`.
- Seitenrhythmus: Seitenwurzel `mx-auto w-full space-y-8` plus Breite nach Seitentyp: `max-w-6xl` nur Dashboards (`/`, `/account/home`), `max-w-4xl` Übersichts-/Listenseiten (Money-Monat, Fixkosten, Goals-Liste, Zieldetail, Aufgaben, Kalender, Verknüpfungslisten, Hinweise, Wochenrückblick, Life AI, Vorschau-Modulseiten), `max-w-2xl` Formular-, Bestätigungs-, Einrichtungs-, Auth-, Profil- und Passwortseiten. Keine neuen Desktop-Raster außer Dashboard und Money-Summen/Budget-Paar. Abschnitt `space-y-4`, Listeneintrag `rounded-lg border bg-card p-4`, Aktionszeile `flex flex-wrap gap-x-5 gap-y-1 text-sm`.
- Pagination und SegmentedNav rendern keine `ul`/`li` (Regionen zählen `listitem`).
- Nach jeder Aufgabe: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` grün, dann Commit mit `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>` als letzter Zeile.

## Review Focus

1. Lange nutzerdefinierte Namen (80 Zeichen ohne Leerzeichen) in Listenkarten und Überschriften bei 375 px: kein horizontaler Überlauf, Aktionszeile bricht um. Test: Aufgabe 6 (Shell-E2E prüft `scrollWidth`), zusätzlich manuelle Prüfung in Aufgabe 10–12 mit `break-words`/`min-w-0`.
2. Zwei `AppNavigation`-Instanzen (Seitenleiste, Bottom-Bar) mit derselben `aria-label`: nur eine darf pro Breakpoint sichtbar sein, sonst scheitern strikte Playwright-Selektoren. Test: Aufgabe 6, Vitest prüft, dass eine einzelne Instanz alle Links hat; E2E `shell.spec.ts` läuft auf Desktop und 375 px.
3. `readOnly`-Eingaben (Budgetmonat) müssen das Attribut behalten und sichtbar als nicht editierbar erscheinen (`read-only:bg-muted`). Test: Aufgabe 3 (Input-Test mit `readOnly`).
4. Aktiver Navigationspunkt `bg-accent` plus Fokusring: Ring muss auf `bg-accent` und `bg-card` ≥ 3:1 haben. Test: Aufgabe 1 (Kontrastpaar `--ring`/`--accent`).
5. `FormAlert` ohne Nachricht darf kein leeres `role="alert"` rendern (Tests zählen Alerts in `main`). Test: Aufgabe 3.

---

### Task 1: Tokens, Schriften, Kontrasttest

**Files:**

- Create: `src/lib/contrast.ts`, `src/lib/contrast.test.ts`, `src/app/globals.test.ts`
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Reference: `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md` (Tabelle Farb-Tokens, Typografie, Form)

**Interfaces:**

- Produces: CSS-Variablen `--background --foreground --card --card-foreground --muted --muted-foreground --accent --accent-foreground --primary --primary-foreground --border --input-border --ring --success --success-soft --warning --warning-soft --destructive --destructive-soft --radius --shadow-overlay` in `:root` und `.dark`; Tailwind-Farben `bg-*/text-*/border-*` für alle (inkl. `input-border`, `*-soft`); Utilities `.eyebrow`, `.text-display`, `.text-stat`; `--font-sans` = Inter, `--font-display` = Fraunces (Klasse `font-display`).
- Produces: `relativeLuminance(hex: string): number`, `contrastRatio(a: string, b: string): number`, `cssVariables(css: string, selector: string): Record<string, string>` in `src/lib/contrast.ts`.

- [ ] **Step 1: Failing Tests für `contrast.ts` schreiben** (`src/lib/contrast.test.ts`)

```ts
import { describe, expect, it } from "vitest";
import { contrastRatio, cssVariables, relativeLuminance } from "./contrast";

describe("contrast", () => {
  it("computes WCAG luminance and ratio", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 1);
    expect(contrastRatio("#1F5C45", "#FFFFFF")).toBeGreaterThan(7);
  });
  it("reads variables of one selector block", () => {
    const css = ":root { --a: #fff; --b: #000; }\n.dark { --a: #000; }";
    expect(cssVariables(css, ":root")).toEqual({
      "--a": "#fff",
      "--b": "#000",
    });
    expect(cssVariables(css, ".dark")).toEqual({ "--a": "#000" });
  });
});
```

- [ ] **Step 2: Test ausführen, Fehlschlag bestätigen**

Run: `corepack pnpm vitest run src/lib/contrast.test.ts`
Expected: FAIL (Modul nicht gefunden)

- [ ] **Step 3: `src/lib/contrast.ts` implementieren**

Signaturen wie oben; sRGB-Linearisierung nach WCAG 2.x, Ratio `(L1+0.05)/(L2+0.05)` mit hellerer Farbe im Zähler; `cssVariables` nimmt den ersten Block, in dem `selector` unmittelbar (nur Whitespace dazwischen) vor `{` steht, und sammelt `--name: value;`-Paare (Hex-Werte und Längen als Strings). Achtung: `@custom-variant dark (&:where(.dark, .dark *));` enthält ebenfalls `.dark`, aber ohne folgendes `{`; dieser Treffer darf nicht zählen.

- [ ] **Step 4: Failing Token-Test schreiben** (`src/app/globals.test.ts`)

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, cssVariables } from "@/lib/contrast";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const pairs: [string, string, number][] = [
  ["--foreground", "--background", 4.5],
  ["--card-foreground", "--card", 4.5],
  ["--muted-foreground", "--background", 4.5],
  ["--muted-foreground", "--card", 4.5],
  ["--muted-foreground", "--muted", 4.5],
  ["--primary", "--background", 4.5],
  ["--primary", "--card", 4.5],
  ["--primary-foreground", "--primary", 4.5],
  ["--accent-foreground", "--accent", 4.5],
  ["--success", "--card", 4.5],
  ["--success", "--success-soft", 4.5],
  ["--warning", "--card", 4.5],
  ["--warning", "--warning-soft", 4.5],
  ["--destructive", "--card", 4.5],
  ["--destructive", "--background", 4.5],
  ["--destructive", "--destructive-soft", 4.5],
  ["--input-border", "--card", 3],
  ["--input-border", "--background", 3],
  ["--ring", "--background", 3],
  ["--ring", "--card", 3],
  ["--ring", "--accent", 3],
];
describe.each([":root", ".dark"])("design tokens in %s", (selector) => {
  const vars = cssVariables(css, selector);
  it.each(pairs)("%s on %s reaches %s:1", (fg, bg, min) => {
    expect(vars[fg], fg).toBeDefined();
    expect(vars[bg], bg).toBeDefined();
    expect(contrastRatio(vars[fg]!, vars[bg]!)).toBeGreaterThanOrEqual(min);
  });
});
```

- [ ] **Step 5: `globals.css` umstellen**

Tokenwerte exakt aus der Spec-Tabelle in `:root`/`.dark`; `@theme inline` ergänzt `--color-input-border`, `--color-success(-soft)`, `--color-warning(-soft)`, `--color-destructive(-soft)`, `--font-sans: var(--font-inter), system-ui, sans-serif`, `--font-display: var(--font-fraunces), Georgia, serif`, Radien `--radius-sm: 0.375rem; --radius-md: 0.5rem; --radius-lg: 0.75rem; --radius-xl: 1rem`, `--shadow-overlay: 0 -1px 0 var(--border)`. `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px }`. Utilities mit Tailwind-4-`@utility`: `eyebrow` (`text-xs font-medium uppercase tracking-[0.12em] text-primary`), `text-display` (`font-display text-3xl font-medium tracking-tight leading-[1.1] sm:text-4xl`), `text-stat` (`font-display text-3xl font-medium tabular-nums leading-none`). Das sind die einzigen erlaubten Arbitrary-Werte, zentral in dieser Datei.

- [ ] **Step 6: `layout.tsx` Schriften laden**

```ts
import { Fraunces, Inter } from "next/font/google";
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz", "SOFT", "WONK"],
});
// <html lang="de" className={`${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
```

- [ ] **Step 7: Tests ausführen**

Run: `corepack pnpm test`
Expected: PASS (neue 2 Dateien grün, bestehende 196 unverändert)

- [ ] **Step 8: Build und CSP-E2E prüfen** (Schriften dürfen keine CSP-Verstöße erzeugen)

Run: `corepack pnpm build && corepack pnpm exec playwright test tests/e2e/csp.spec.ts tests/e2e/shell.spec.ts`
Expected: PASS; Build-Log zeigt Download von Inter/Fraunces ohne Fehler. Bei CSP-Verstoß: Spec-Risikoabschnitt (Fallback `next/font/local`) anwenden und hier dokumentieren.

- [ ] **Step 9: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/lib/contrast.ts src/lib/contrast.test.ts src/app/globals.test.ts
git commit -m "feat(design): add Klarer Kompass tokens, fonts and contrast test"
```

### Task 2: Button, ButtonLink, TextLink

**Files:**

- Create: `src/components/ui/button.tsx`, `src/components/ui/button.test.tsx`, `src/components/ui/text-link.tsx`, `src/components/ui/text-link.test.tsx`

**Interfaces:**

- Produces: `type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive"`, `type ButtonSize = "md" | "lg"`, `buttonClasses({ variant?, size?, className? }): string`, `Button(props: ComponentProps<"button"> & { variant?; size? })` (kein `type`-Default, native Semantik), `ButtonLink(props: ComponentProps<typeof Link> & { variant?; size?; reload?: boolean })` rendert `<a>` statt `Link`, wenn `reload`.
- Produces: `type TextLinkTone = "default" | "muted" | "destructive" | "primary"`, `TextLink({ href, tone = "default", size = "sm" | "base", reload?, icon?: LucideIcon, className?, children, ...anchorProps })`; immer `inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4 decoration-1 hover:decoration-2 rounded-sm`.

- [ ] **Step 1: Failing Tests**

```tsx
// button.test.tsx
it("renders a native button without forcing type", () => {
  render(<Button>Speichern</Button>);
  expect(screen.getByRole("button", { name: "Speichern" })).not.toHaveAttribute(
    "type",
  );
});
it("applies size and variant classes", () => {
  render(
    <Button variant="destructive" size="lg">
      Löschen
    </Button>,
  );
  const b = screen.getByRole("button");
  expect(b.className).toContain("min-h-12");
  expect(b.className).toContain("bg-destructive");
});
it("renders ButtonLink as link or anchor", () => {
  render(
    <>
      <ButtonLink href="/x">Weiter</ButtonLink>
      <ButtonLink href="/y" reload>
        Neu laden
      </ButtonLink>
    </>,
  );
  expect(screen.getByRole("link", { name: "Weiter" })).toHaveAttribute(
    "href",
    "/x",
  );
  expect(screen.getByRole("link", { name: "Neu laden" })).toHaveAttribute(
    "href",
    "/y",
  );
});
// text-link.test.tsx
it("keeps the touch target and accessible name", () => {
  render(
    <TextLink href="/a" aria-label="Miete bearbeiten">
      Bearbeiten
    </TextLink>,
  );
  const l = screen.getByRole("link", { name: "Miete bearbeiten" });
  expect(l).toHaveAttribute("href", "/a");
  expect(l.className).toContain("min-h-11");
});
it("renders a plain anchor for reload links", () => {
  render(
    <TextLink href="/b" reload>
      Aktuellen Stand öffnen
    </TextLink>,
  );
  expect(screen.getByRole("link")).toHaveAttribute("href", "/b");
});
```

- [ ] **Step 2: Run, Fehlschlag bestätigen** – `corepack pnpm vitest run src/components/ui` → FAIL
- [ ] **Step 3: Implementieren** – Varianten als `Record<ButtonVariant, string>`: primary `bg-primary text-primary-foreground hover:bg-primary/90` (einzige erlaubte Alpha: Hover auf Primär), secondary `border border-input-border bg-card text-foreground hover:bg-muted`, ghost `text-primary hover:bg-accent`, destructive `bg-destructive text-primary-foreground hover:bg-destructive/90`; gemeinsam `inline-flex items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 disabled:opacity-60 disabled:pointer-events-none`; Größen md `min-h-11`, lg `min-h-12 px-5`.
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** – `git commit -m "feat(ui): add Button, ButtonLink and TextLink primitives"`

### Task 3: Field, Input, Textarea, Select, Checkbox, ConfirmCheckbox, FormAlert

**Files:**

- Create: `src/components/ui/field.tsx`, `src/components/ui/field.test.tsx`, `src/components/ui/form-alert.tsx`, `src/components/ui/form-alert.test.tsx`

**Interfaces:**

- Produces: `controlClasses: string` (`min-h-12 w-full min-w-0 rounded-md border border-input-border bg-card px-3 text-base text-foreground read-only:bg-muted disabled:opacity-60`), `Input`, `Textarea` (plus `py-3`), `Select` (ComponentProps der nativen Elemente), `Checkbox(props: ComponentProps<"input">)` (`size-5 shrink-0 rounded-sm accent-primary`), `ConfirmCheckbox({ children, className, ...inputProps })` (umrandetes `<label>` `flex min-h-12 items-start gap-3 rounded-md border border-input-border bg-card p-4 text-sm`, Checkbox + `<span>{children}</span>`).
- Produces: `Field({ id, label, help?, error?, helpId = `${id}-help`, describedBy?, className?, children })` mit `children: (control: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode`; rendert `<label htmlFor={id} className="mb-2 block text-sm font-medium">`, Control, `<p id={helpId} className="mt-2 text-xs leading-relaxed text-muted-foreground">`, Fehler nur wenn vorhanden als `<p id={`${id}-error`} className="mt-2 text-sm font-medium text-destructive"><span className="sr-only">Fehler: </span>{error}</p>`.
- Produces: `FormAlert({ message?, role = "alert" | "status", tone = "destructive" | "info" | "success", recoveryHref?, recoveryLabel = "Aktuellen Stand öffnen", className? })` → `null` ohne `message`; sonst `Callout`-Stil (siehe Task 4, hier noch eigene Klassen) mit dem übergebenen `role` und optional `<TextLink href={recoveryHref} reload>`. `ConfirmCheckbox` reicht `type` durch, sodass `type="radio"` Auswahlkarten ergibt.

- [ ] **Step 1: Failing Tests**

```tsx
it("wires label, help and error ids", () => {
  render(
    <Field id="amount" label="Betrag (€)" help="Positiv" error="Ungültig">
      {(c) => <Input {...c} name="amount" />}
    </Field>,
  );
  const input = screen.getByLabelText("Betrag (€)");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input.getAttribute("aria-describedby")).toBe(
    "amount-help amount-error",
  );
  expect(screen.getByText("Ungültig")).toHaveAttribute("id", "amount-error");
});
it("omits error id and element without error", () => {
  render(
    <Field id="n" label="Name">
      {(c) => <Input {...c} />}
    </Field>,
  );
  expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid");
  expect(document.getElementById("n-error")).toBeNull();
});
it("keeps readOnly inputs read-only", () => {
  render(<Input aria-label="Budgetmonat" readOnly defaultValue="2026-09" />);
  expect(screen.getByLabelText("Budgetmonat")).toHaveAttribute("readonly");
});
it("names the confirm checkbox by its text", () => {
  render(
    <ConfirmCheckbox name="confirmed" value="yes">
      Diesen Eintrag endgültig löschen
    </ConfirmCheckbox>,
  );
  expect(
    screen.getByRole("checkbox", { name: "Diesen Eintrag endgültig löschen" }),
  ).toBeInTheDocument();
});
// form-alert.test.tsx
it("renders nothing without a message", () => {
  render(<FormAlert />);
  expect(screen.queryByRole("alert")).toBeNull();
});
it("renders alert with recovery link", () => {
  render(<FormAlert message="Bitte bestätige" recoveryHref="/x" />);
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte bestätige");
  expect(
    screen.getByRole("link", { name: "Aktuellen Stand öffnen" }),
  ).toHaveAttribute("href", "/x");
});
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implementieren** (siehe Interfaces)
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** – `git commit -m "feat(ui): add Field controls, ConfirmCheckbox and FormAlert"`

### Task 4: Card, PageHeader, SectionHeading, Callout, Badge, Stat, EmptyState, Progress

**Files:**

- Modify: `src/components/ui/card.tsx`, `src/components/ui/progress.tsx`, `src/components/empty-state.tsx`, `src/components/kpi-card.tsx`
- Create: `src/components/ui/page-header.tsx`, `src/components/ui/section-heading.tsx`, `src/components/ui/callout.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/stat.tsx`, `src/components/ui/callout.test.tsx`, `src/components/ui/page-header.test.tsx`

**Interfaces:**

- Produces: `Card` (`flex flex-col gap-5 rounded-lg border bg-card p-5 text-card-foreground sm:p-6`; `CardHeader` `grid gap-1.5`, `CardTitle` bleibt `h2` mit `text-lg font-semibold tracking-tight`, `CardDescription`, `CardContent` ohne eigenes Padding, neu `CardFooter` `flex flex-wrap gap-x-5 gap-y-1 text-sm`).
- Produces: `type Tone = "neutral" | "info" | "success" | "warning" | "destructive"`; `Callout({ tone = "neutral", icon?, title?, children, className, ...divProps })` (`flex gap-3 rounded-lg border p-4 text-sm leading-relaxed`; neutral `border-border bg-card`, info `border-transparent bg-accent text-accent-foreground`, success `border-transparent bg-success-soft text-success`, warning `… bg-warning-soft text-warning`, destructive `… bg-destructive-soft text-destructive`; Icon `size-5 shrink-0 mt-0.5` `aria-hidden`; `title` als `<p className="font-semibold">`); `Badge({ tone, className, ...spanProps })` (`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-semibold`, Soft-Fläche + Tonfarbe, neutral `bg-muted text-foreground`).
- Produces: `PageHeader({ eyebrow?, title, description?, actions?, titleAs = "h1", className })` (`header` `space-y-3`; Eyebrow `<p className="eyebrow">`; Titel `text-display break-words`; Beschreibung `max-w-2xl text-base leading-relaxed text-muted-foreground`; Aktionen `flex flex-wrap gap-x-5 gap-y-1 pt-1`).
- Produces: `SectionHeading({ as = "h2" | "h3", id?, title, description?, action?, className })` (`flex items-start justify-between gap-4`, Titel `text-lg font-semibold tracking-tight` bzw. `text-base font-semibold`, Beschreibung `mt-1 text-sm text-muted-foreground`).
- Produces: `Stat({ label, value, description?, icon?, testId?, className })` (`dl`; `dt` `flex items-center justify-between text-sm text-muted-foreground`; `dd` `mt-3 text-stat break-words` mit `data-testid={testId}`; Beschreibung `mt-2 text-xs leading-relaxed text-muted-foreground`). `KpiCard` = `Card` + `Stat`, Props unverändert.
- Produces: `EmptyState({ icon?, title, description, action?, className })`; `href`/`linkLabel` bleiben als Kurzform erlaubt (werden zu `action = <TextLink tone="primary" icon={ArrowUpRight}>`), Titel `h3 font-semibold`.
- Produces: `Progress({ label, value, className })` – native `<progress>`, Höhe `h-2`, Bahn `bg-muted`, Füllung `bg-primary`, `rounded-full`.

- [ ] **Step 1: Failing Tests** – `page-header.test.tsx`: h1 hat exakt den Titeltext, Eyebrow und Beschreibung sichtbar, `titleAs="h2"` rendert h2. `callout.test.tsx`: `role="alert"` wird durchgereicht, Icon `aria-hidden`, Badge rendert Text.
- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implementieren**; `KpiCard`, `EmptyState`, `Progress`, `Card` anpassen, ohne Props zu entfernen.
- [ ] **Step 4: Run** `corepack pnpm test` → PASS (inkl. bestehender Tests, die `EmptyState`/`KpiCard` indirekt rendern)
- [ ] **Step 5: Commit** – `git commit -m "feat(ui): add layout primitives and restyle card, stat, empty state, progress"`

### Task 5: Pagination und SegmentedNav

**Files:**

- Create: `src/components/ui/pagination.tsx`, `src/components/ui/pagination.test.tsx`, `src/components/ui/segmented-nav.tsx`, `src/components/ui/segmented-nav.test.tsx`
- Reference: `src/features/goals/link-pages.tsx` (bisheriges Markup und Texte), `src/features/home/personal-goals.tsx:129-154`, `src/features/ai/goals-screen.tsx:54-80`

**Interfaces:**

- Produces: `Pagination({ label, page, count, pageSize = 25, unit, href: (page: number) => string, reload = false, previousLabel = "Vorherige Seite", nextLabel = "Nächste Seite", firstLabel?, className })` → `null` wenn `count <= pageSize && page === 0`; sonst `<nav aria-label={label} className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">` mit `TextLink` zurück (wenn `page > 0`), `<span className="py-3 text-muted-foreground">Seite {page + 1} · {count} {unit}</span>`, `TextLink` weiter (wenn `(page + 1) * pageSize < count`), optional Link `firstLabel` → `href(0)` wenn `page > 0`. Keine `ul`/`li`.
- Produces: `SegmentedNav({ label, items: { href; label; current: boolean; reload? }[], className })` → `<nav aria-label>` mit `div flex flex-wrap gap-2` aus Links `inline-flex min-h-11 items-center rounded-md border border-input-border px-4 text-sm font-medium transition-colors aria-[current=page]:border-transparent aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground`, `aria-current="page"` bei `current`.

- [ ] **Step 1: Failing Tests**

```tsx
it("renders counter and next link on first page", () => {
  render(
    <Pagination
      label="Sparziele Seiten"
      page={0}
      count={26}
      unit="Ziele"
      href={(p) => `/g?page=${p}`}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "Sparziele Seiten" });
  expect(nav).toHaveTextContent("Seite 1 · 26 Ziele");
  expect(screen.getByRole("link", { name: "Nächste Seite" })).toHaveAttribute(
    "href",
    "/g?page=1",
  );
  expect(screen.queryByRole("link", { name: "Vorherige Seite" })).toBeNull();
  expect(screen.queryByRole("listitem")).toBeNull();
});
it("renders nothing for a single page", () => {
  const { container } = render(
    <Pagination label="x" page={0} count={10} unit="Ziele" href={() => "/"} />,
  );
  expect(container).toBeEmptyDOMElement();
});
it("supports custom labels and page size", () => {
  render(
    <Pagination
      label="KI-Zielseiten"
      page={1}
      count={7}
      pageSize={6}
      unit="Ziele"
      nextLabel="Nächste Zielseite"
      previousLabel="Vorherige Zielseite"
      firstLabel="Zur ersten Zielseite"
      href={(p) => `/ai?page=${p}`}
    />,
  );
  expect(
    screen.getByRole("link", { name: "Vorherige Zielseite" }),
  ).toHaveAttribute("href", "/ai?page=0");
  expect(
    screen.getByRole("link", { name: "Zur ersten Zielseite" }),
  ).toHaveAttribute("href", "/ai?page=0");
  expect(screen.queryByRole("link", { name: "Nächste Zielseite" })).toBeNull();
});
it("marks the current segment", () => {
  render(
    <SegmentedNav
      label="Zielarten"
      items={[
        { href: "/a", label: "Sparziele", current: false },
        { href: "/b", label: "Persönliche Ziele", current: true },
      ]}
    />,
  );
  expect(
    screen.getByRole("link", { name: "Persönliche Ziele" }),
  ).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Sparziele" })).not.toHaveAttribute(
    "aria-current",
  );
});
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: Implementieren**
- [ ] **Step 4: Run** → PASS
- [ ] **Step 5: Commit** – `git commit -m "feat(ui): add Pagination and SegmentedNav primitives"`

### Task 6: Gemeinsame Shell

**Files:**

- Modify: `src/components/app-shell.tsx` (neu geschrieben), `src/components/app-navigation.tsx`, `src/components/app-navigation.test.tsx`, `src/components/theme-toggle.tsx`, `src/lib/navigation.ts`, `src/app/(preview)/layout.tsx`, `src/app/account/layout.tsx`, `src/app/auth/layout.tsx`
- Delete: `src/components/account-shell.tsx` (nach Umstellung aller Importe; `grep -r AccountShell src`)
- Reference: Spec „Shell“; `tests/e2e/shell.spec.ts`, `tests/auth-e2e/ai.spec.ts:14-17`, `tests/auth-e2e/account.spec.ts` (Navigation „Persönliche Bereiche“, Links „Hinweise“/„Profil“)

**Interfaces:**

- Produces: `accountNavigation` in `src/lib/navigation.ts`: `[{ href: "/account/home", label: "Home", icon: "home" }, { href: "/account/money", label: "Money", icon: "money" }, { href: "/account/plan", label: "Plan", icon: "plan" }, { href: "/account/goals", label: "Goals", icon: "goals" }, { href: "/account/ai", label: "AI", icon: "ai" }, { href: "/account/notifications", label: "Hinweise", icon: "notifications" }, { href: "/account", label: "Profil", icon: "profile", exact: true }] as const`; `navigation` bleibt unverändert; Typ `NavigationItem = { href: string; label: string; icon: keyof typeof icons; exact?: boolean }`.
- Produces: `AppNavigation({ items = navigation, label = "Hauptnavigation", variant = "sidebar" | "bottom", className })`; aktiv = `exact ? pathname === href : href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)`; Icons `notifications: Bell`, `profile: UserRound` zusätzlich.
- Produces: `AppShell({ mode, children }: { mode: "preview" | "account" | "auth" | "minimal"; children: ReactNode })` (`minimal` = Marke, Theme-Umschalter, zentrierter Inhalt `max-w-md`, keine Navigation, keine Fußzeile; nur für `not-found.tsx`); die Shell rendert keinen „Abmelden“-Button (`SignOutButton` bleibt in Profil, Home, Money); `main` immer `id="main-content" tabIndex={-1}`; Skip-Link „Zum Inhalt springen“ → `#main-content`; Vorschau-Footer-Text unverändert; Kontomodus: Seitenleiste (`hidden lg:flex`) mit `AppNavigation items={accountNavigation} label="Persönliche Bereiche" variant="sidebar"`, Bottom-Bar (`lg:hidden`) mit `AppNavigation items={accountNavigation.slice(0, 5)} label="Persönliche Bereiche" variant="bottom"`, Kopfzeile mobil mit `TextLink`-Icon-Links „Hinweise“ (`/account/notifications`) und „Profil“ (`/account`) mit `sr-only`-Text (`lg:hidden`), Seitenleisten-Fuß mit `ThemeToggle`; Konto- und Auth-Modus rendern unter `main` eine `<footer>` mit `TextLink` „Zur Dashboard-Vorschau“ → `/` (auf allen Breakpoints sichtbar); Vorschaumodus wie heute (Nav links, „Mein Konto“ oben rechts, PREVIEW-Chip als `Badge`); Auth-Modus zentriert `max-w-md`; `ThemeToggle` bleibt ein `<button>`.

- [ ] **Step 1: Failing Vitest-Fälle ergänzen** (`app-navigation.test.tsx`, bestehende drei Fälle unverändert)

```tsx
it("renders account items with an exact profile match", () => {
  route.pathname = "/account/money";
  render(
    <AppNavigation items={accountNavigation} label="Persönliche Bereiche" />,
  );
  expect(
    screen.getByRole("navigation", { name: "Persönliche Bereiche" }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
  expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName(
    "Money",
  );
  expect(screen.getByRole("link", { name: "Profil" })).toHaveAttribute(
    "href",
    "/account",
  );
});
it("marks the profile only on its exact route", () => {
  route.pathname = "/account";
  render(
    <AppNavigation items={accountNavigation} label="Persönliche Bereiche" />,
  );
  expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName(
    "Profil",
  );
});
```

- [ ] **Step 2: Run** → FAIL
- [ ] **Step 3: `navigation.ts`, `AppNavigation`, `AppShell`, `ThemeToggle` (Button `secondary`-Optik, `size-11`, Name „Farbschema wechseln“ unverändert) implementieren; Layouts auf `AppShell mode=…` umstellen; `AccountShell` löschen.**
- [ ] **Step 4: Run** `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS
- [ ] **Step 5: Build und öffentliche E2E** – `corepack pnpm build && corepack pnpm test:e2e` → PASS (Desktop und 375 px, Skip-Link, Theme, 404)
- [ ] **Step 6: App ansehen** – `corepack pnpm dev`, `/`, `/money`, `/auth/login` hell/dunkel, 375 px und 1280 px; Bottom-Bar überdeckt keinen Inhalt (`pb-24` auf `main`), Fokusreihenfolge Skip-Link → Marke → Navigation.
- [ ] **Step 7: Commit** – `git commit -m "feat(shell): unify preview, account and auth shells"`

### Task 7: Vorschauseiten und globale Zustände

**Files:**

- Modify: `src/features/home/home-overview.tsx`, `src/features/home/preview-switcher.tsx`, `src/app/(preview)/money/page.tsx`, `src/app/(preview)/plan/page.tsx`, `src/app/(preview)/goals/page.tsx`, `src/app/(preview)/ai/page.tsx`, `src/components/module-placeholder.tsx`, `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/account/loading.tsx`, `src/app/account/error.tsx`, `src/app/auth/error.tsx`
- Reference: Spec-Anhang „Shell und Vorschau“; `tests/e2e/dashboard.spec.ts`, `tests/e2e/shell.spec.ts`

- [ ] **Step 1: Testvertrag lesen** (beide Specs) und Liste der zu erhaltenden Namen in den Commit-Text übernehmen.
- [ ] **Step 2: Migrieren** – `PageHeader` für alle Köpfe; `AreaLink` durch `TextLink tone="primary" icon={ArrowUpRight}` ersetzen; „Ein Blick lohnt sich“ als `Callout tone="warning" icon={Flag}` mit `aria-labelledby` wie heute; Leer-Hero als `rounded-xl bg-accent` Fläche; Umschalter-Buttons `min-h-11`, aktiv `bg-card text-foreground border-input-border`, inaktiv `text-muted-foreground`; `ModulePlaceholder` mit `PageHeader`/`Card`/`Badge`/`ButtonLink`; Vorschau-Modulseiten und Platzhalter als `mx-auto w-full max-w-4xl space-y-8`; `not-found.tsx` rendert `<AppShell mode="minimal">` mit `PageHeader` (Eyebrow „404“, Titel „Diese Seite gibt es nicht.“) und `ButtonLink href="/"` „Zur Startseite“; `error.tsx` bleibt ohne Shell (wird in `account/error.tsx` und `auth/error.tsx` innerhalb der Layouts re-exportiert): `div role="alert"` → `Card` mit `PageHeader titleAs="h1"` (Text „Das hat gerade nicht geklappt.“) und `Button onClick={reset}` „Erneut versuchen“; Ladeseiten behalten `role="status"` und Skelette, `rounded-2xl` → `rounded-lg`.
- [ ] **Step 3: Prüfen** – `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test && corepack pnpm build && corepack pnpm test:e2e` → PASS (enthält den 404-Fall mit Status 404 und Link „Zur Startseite“)
- [ ] **Step 4: Commit** – `git commit -m "feat(preview): migrate public pages to Klarer Kompass primitives"`

### Task 8: Auth, Profil, Onboarding

**Files:**

- Modify: `src/features/auth/auth-screen.tsx`, `src/features/auth/auth-form.tsx`, `src/features/auth/sign-out-button.tsx`, `src/features/profile/profile-screen.tsx`, `src/features/profile/profile-form.tsx`, `src/features/onboarding/onboarding-screen.tsx`, `src/features/onboarding/onboarding-form.tsx`, `src/features/onboarding/onboarding-field.tsx`, `src/features/onboarding/onboarding-tasks-fields.tsx`, `src/features/onboarding/onboarding-tasks-summary.tsx`, `src/features/onboarding/financial-summary.tsx`, `src/features/onboarding/overview-screen.tsx`, `src/app/account/page.tsx`, `src/app/account/password/page.tsx`
- Reference: `tests/auth-e2e/account.spec.ts`, `tests/auth-e2e/onboarding.spec.ts`, `tests/auth-e2e/session-boundaries.spec.ts`, `tests/auth-e2e/csp.spec.ts`, `tests/auth-e2e/action-ownership.spec.ts`

- [ ] **Step 1: Testvertrag lesen** – Spec-Anhang „Auth und Profil“ und „Onboarding“; zusätzlich die fünf Specs öffnen und jede Abweichung in den Commit-Text schreiben. Besonders: genau ein `role=status` auf `/account` („Dein Profil wurde gespeichert.“, heutige Aufteilung zwischen `profile-form`/`profile-screen` beibehalten), Step-Nav `aria-current="step"` in `<ol>`, übersprungene Aufgabenfelder `hidden` + `disabled`, „Weitere Aufgabe hinzufügen“ deaktiviert ab 3.
- [ ] **Step 2: Migrieren** – `Field` für jedes Steuerelement (IDs/Namen unverändert), `Button size="lg"` für Submits, `FormAlert` (`tone="info"` für Hinweise wie „Prüfe dein Postfach“, sonst `destructive`; `role="status"` nur dort, wo heute `status` steht), `TextLink` für Sekundärlinks, `Card` um Formulare, Auswahlkarten als `ConfirmCheckbox type="radio"`, Fixkosten-/Aufgabengruppen als `fieldset` in `Card` mit `Button variant="secondary"` für Hinzufügen/Entfernen; Onboarding-Schritte mit `PageHeader` ohne neue Texte, Step-Nav als `nav > ol` mit `Badge`-Optik für den aktuellen Schritt; Zusammenfassungen als `dl` in `Card`; Fehlertexte über `Field` (`text-destructive`).
- [ ] **Step 3: Vertragsliste gegen den Diff prüfen** (jeder Name/Label/Href findet sich wörtlich im neuen Code: `grep -F` je Eintrag).
- [ ] **Step 4: Prüfen** – `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS; `corepack pnpm dev` → `/auth/login`, `/auth/signup`, `/auth/confirm` ansehen (Fehlerzustand durch leeres Absenden), 375 px und Desktop, hell/dunkel.
- [ ] **Step 5: Commit** – `git commit -m "feat(auth): migrate auth, profile and onboarding screens"`

### Task 9: Privates Home

**Files:**

- Modify: `src/features/home/personal-home.tsx`, `src/features/home/attention.tsx`, `src/features/home/personal-goals.tsx`, `src/features/home/ai-insight.tsx`
- Reference: Spec-Anhang „Home“; `tests/auth-e2e/home.spec.ts`, `tests/auth-e2e/home-ai.spec.ts`, `src/features/home/ai-insight.test.tsx`, `tests/home-study/prepare.spec.ts`

- [ ] **Step 1: Vertrag lesen** (Anhang + Specs), insbesondere: Region „Heute“ genau 3 `listitem`, Region „Deine Ziele“ Ziele als `li` und keine weiteren `li`, `data-testid="home-available"` auf dem Wert-Element, IDs `home-goals`/`home-ai`, `HomeAiPreview` bleibt `async`.
- [ ] **Step 2: Migrieren** – Kopf `PageHeader` (h1 „Hallo, {Name}.“ unverändert), Monatsformular mit `Field`+`Input type="month"`+`Button`, Kennzahl „Verbleibend“ als `Stat testId="home-available"` in `Card`, „Heute“ und „Dein Monat“ als `Card` in `grid gap-6 lg:grid-cols-[1.15fr_1fr]` (einziges Grid-Template; als Utility `.grid-dashboard` in `globals.css` anlegen statt Arbitrary-Wert in der Komponente), „Ein Blick lohnt sich“ als `Callout tone={hinweise ? "warning" : "neutral"}` mit `ul` wie heute, Zielkarten `li` mit `Progress` und `Badge tone="destructive"` für „Zieldatum überschritten“ (Text bleibt im Badge), `Pagination label="Dashboard-Zielseiten" unit="Ziele" nextLabel="Nächste Zielseite" previousLabel="Vorherige Zielseite"`, Life-AI-Bereich als `Card` mit `SegmentedNav`-Optik für die drei `aria-current="true"`-Links (bestehende Attribute beibehalten, nur Klassen).
- [ ] **Step 3: Prüfen** – `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test && corepack pnpm build && corepack pnpm test:e2e` → PASS. Privates Home kann lokal ohne Supabase nicht angezeigt werden; Vertragsliste gegen Diff prüfen (`grep -F`).
- [ ] **Step 4: Commit** – `git commit -m "feat(home): migrate personal dashboard to Klarer Kompass"`

### Task 10: Money

**Files:**

- Modify: `src/features/money/money-screen.tsx`, `budget-card.tsx`, `transaction-form.tsx`, `transaction-screen.tsx`, `plan-form.tsx`, `plan-screen.tsx`, `fixed-costs-screen.tsx`, `budget-goals-screen.tsx`, `src/app/account/money/**/page.tsx` (nur falls Klassen dort liegen)
- Reference: Spec-Anhang „Money“; `tests/auth-e2e/money.spec.ts`, `plans.spec.ts`, `goal-budget-links.spec.ts`

- [ ] **Step 1: Vertrag lesen.** `month-available`, `budget-usage`, `budget-remaining` (fehlt ohne Budget), `id="budget"`, Datumsformat „30.9.2026 · Lebensmittel“ in einem Element, „200,00 € geplant“ exakt, `aria-label`s der Zeilenlinks.
- [ ] **Step 2: Migrieren** – Kopf `PageHeader` (Eyebrow „Money · {display_name}“ wie heute), Monatsformular `Field`+`Input`+`Button variant="secondary"`, Seitenwurzel `mx-auto w-full max-w-4xl space-y-8`, Summenkarte `Card` mit `dl` und „Verbleibend“ als `Stat testId="month-available"` und `BudgetCard` mit `Progress` zusammen in `grid gap-6 lg:grid-cols-2` (Karte `id="budget"` bleibt), `Badge tone="destructive"` um „Budget überschritten“, Einträge als Listenkarten mit `SectionHeading action={<ButtonLink>…hinzufügen</ButtonLink>}`, lokale `Pages`-Komponente durch `Pagination label="Einnahmen Seiten"|"Ausgaben Seiten" unit="Einträge insgesamt"` ersetzen (Zähltext bleibt „Seite N · M Einträge insgesamt“), Fixkosten-Paginierung `label="Fixkosten Seiten" unit="Einträge"`, Budget-Ziele `label="Verknüpfte Ziele Seiten" unit="Verknüpfungen"`, Formulare mit `Field`, `ConfirmCheckbox`, `FormAlert recoveryHref`, `Button size="lg"` (`destructive` für „Jetzt löschen“, „Budget löschen“, „Fixkosten beenden“), `TextLink` „Abbrechen und zurück“.
- [ ] **Step 3: Vertragsliste gegen Diff** (`grep -F` jeder Name) und `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS
- [ ] **Step 4: Commit** – `git commit -m "feat(money): migrate money screens to Klarer Kompass"`

### Task 11: Goals

**Files:**

- Modify: alle Dateien in `src/features/goals/` außer `link-pages.tsx`
- Delete: `src/features/goals/link-pages.tsx` (nach Ersetzung in `goal-budgets-section.tsx`, `goal-plan-links-screen.tsx`, `src/features/money/budget-goals-screen.tsx`, `src/features/plan/plan-goals-screen.tsx`; `grep -r LinkPages src` muss leer sein)
- Reference: Spec-Anhang „Goals“; `tests/auth-e2e/goals.spec.ts`, `milestones.spec.ts`, `personal-goals.spec.ts`, `goal-budget-links.spec.ts`, `goal-plan-links.spec.ts`, `ai-goal.spec.ts`

- [ ] **Step 1: Vertrag lesen**, insbesondere `data-testid`s (`goal-balance`, `goal-progress`, `goal-forecast`, `goal-deadline`, `milestone-count`), `summary` „So wird die Prognose berechnet“ nativ, Regionen „Deine Meilensteine“/„Verknüpfte Monatsbudgets“, alle `nav`-Labels.
- [ ] **Step 2: Migrieren** – `PageHeader`, Zielarten als `SegmentedNav label="Zielarten"`, Ziel-Plan-Ansicht als `SegmentedNav label="Ziel-Plan-Ansicht"`, Listen als Karten, `Pagination` überall (Labels/Units aus heutigem Text: „Sparziele Seiten“/„Persönliche Ziele Seiten“ `unit="Ziele"`, „Einzahlungen Seiten“ `unit="Einträge"`, „Meilensteine Seiten“ `unit="Meilensteine"`, „Auswahlseiten“ `unit="Einträge"`, „Verknüpfungsseiten“/„Verknüpfte Budgets Seiten“ `unit="Verknüpfungen"`; `reload` dort, wo heute `<a>` verwendet wird), Formulare mit `Field`/`ConfirmCheckbox`/`FormAlert`/`Button`, Sparstand als `Stat testId="goal-balance"` plus `Progress`, „Ziel erreicht“ als `Badge tone="success"`, Prognosekarte als `Card` mit nativen `details/summary`, „Zieldatum überschritten“ als `Badge tone="destructive"`.
- [ ] **Step 3: Vertragsliste gegen Diff**, `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS
- [ ] **Step 4: Commit** – `git commit -m "feat(goals): migrate goal screens and remove LinkPages"`

### Task 12: Plan

**Files:**

- Modify: alle Dateien in `src/features/plan/`
- Reference: Spec-Anhang „Plan“; `tests/auth-e2e/tasks.spec.ts`, `calendar.spec.ts`, `goal-plan-links.spec.ts`

- [ ] **Step 1: Vertrag lesen** – h1 „Deine Aufgaben“/„Dein Kalender“, Termintitel h3 in Region „Termine am …“, `role=status` exakt „26 Termine im Zeitraum · 25 auf dieser Seite“, `nav`-Labels „Aufgabenstatus“/„Aufgabenansicht“/„Kalenderansicht“, „· Überfällig“ Text.
- [ ] **Step 2: Migrieren** – `PageHeader`, Filter als `SegmentedNav` (Status, Ansicht, Kalenderansicht), Zeitraumformular `Field`+`Input type="date"`+`Button variant="secondary"` („Zeitraum anzeigen“), Aufgabenkarten mit `Badge tone="destructive"` um „Überfällig“ (sichtbarer Text „· Überfällig“ bleibt als Textinhalt erhalten), Kompaktbuttons „Als erledigt markieren: …“ als `Button variant="secondary"` (`aria-label` unverändert), Paginierung `Pagination label="Aufgabenseiten" unit="Aufgaben"` bzw. `label="Kalenderseiten" unit="Termine"`, Kalendertage als `section aria-label` mit `SectionHeading as="h2"`, Formulare `Field`/`ConfirmCheckbox`/`FormAlert`/`Button`, Occurrence-Selects über `Field` mit `aria-describedby` auf die DST-Erklärung.
- [ ] **Step 3: Vertragsliste gegen Diff**, `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS
- [ ] **Step 4: Commit** – `git commit -m "feat(plan): migrate task and calendar screens"`

### Task 13: Life AI, Wochenrückblick, Hinweise

**Files:**

- Modify: alle Dateien in `src/features/ai/`, `src/features/review/`, `src/features/notifications/`
- Reference: Spec-Anhang „Life AI“; `src/features/ai/*.test.tsx`, `tests/auth-e2e/ai*.spec.ts`, `weekly-review.spec.ts`, `notifications.spec.ts`

- [ ] **Step 1: Vertrag lesen** – Spec-Anhang „Life AI“, „Wochenrückblick“, „Hinweise“: `FormData` exakt (keine neuen benannten Inputs), genau eine Checkbox, ein `role=status`, Regionen-Namen, Links „Quelle: …“; Hinweise: jeder Hinweis genau ein `<article aria-labelledby>` und sonst kein `article`, Filter als `SegmentedNav label="Hinweise filtern"`, Paginierung `Pagination label="Hinweisseiten" unit="Hinweise" firstLabel="Zur ersten Seite"` (heutigen Zähltext in `notifications-screen.tsx` prüfen und beibehalten), Erfolgsmeldung `FormAlert role="status" tone="success"`, Konflikt `role="alert"` mit `recoveryLabel="Aktuellen Stand neu laden"`; Wochenrückblick: `data-testid="review-week-spent"` auf einem `Stat`-Wert, Region „Datenstand“ (`aria-label`), `details/summary` „Zuletzt gespeicherte Wochen“, `nav` „Gespeicherte Rückblicke“, Panels mit `aria-labelledby` auf `review-*`-IDs.
- [ ] **Step 2: Migrieren** – `ExplanationForm`: das `fieldset` behält `disabled`, verliert aber `disabled:opacity-60`; gedimmt werden nur die Steuerelemente über ihre eigenen `disabled:opacity-60`-Klassen aus `Input`/`Textarea`/`Checkbox`/`Button` (`:disabled` greift auch innerhalb eines deaktivierten `fieldset`), sodass Legende, Datenhinweis und der OpenAI-Link lesbar bleiben, Zustimmung als `ConfirmCheckbox` (ID/Name/`aria-describedby` unverändert), Status/Alert als `Callout role="status"|"alert"`, Faktenkarten `Card` + `dl`, Quellenlinks `TextLink`, Seitenköpfe `PageHeader`, Zielseiten-Paginierung `Pagination label="KI-Zielseiten" pageSize={6} unit="Ziele" nextLabel="Nächste Zielseite" previousLabel="Vorherige Zielseite" firstLabel="Zur ersten Zielseite"`; Wochenrückblick-Kennzahlen als `Stat`, Hinweisliste als Karten mit `Badge` für Lesestatus (Texte unverändert).
- [ ] **Step 3: Vertragsliste gegen Diff**, `corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test` → PASS (Vitest der AI-Formulare prüft `FormData` und Namen)
- [ ] **Step 4: Commit** – `git commit -m "feat(ai): migrate Life AI, weekly review and notifications screens"`

### Task 14: Dokumentation, Pre-Delivery-Checkliste, Gesamtprüfung

**Files:**

- Modify: `docs/design/DESIGN_SYSTEM.md`, `design-system/lifeos/MASTER.md`, `docs/DEVELOPMENT.md` (Abschnitt Schriften/Build-Download), `docs/HOME_COMPREHENSION_TEST.md` (Hinweis: Aufnahmen neu erzeugen), `CLAUDE.md`
- Reference: `references/pro-rules.md` des ui-ux-pro-max-Skills (Pre-Delivery-Checkliste)

- [ ] **Step 1: Restverstöße suchen** – `grep -rnE "rounded-2xl|/(40|50|60)\b|tracking-\[|grid-cols-\[|text-\[|min-h-10\b" src --include=*.tsx` → nur erlaubte Treffer in `globals.css`-Utilities; `grep -rn "AccountShell\|LinkPages\|AreaLink" src` → leer.
- [ ] **Step 2: Gesamtprüfung** – `corepack pnpm format` dann `corepack pnpm format:check && corepack pnpm lint && corepack pnpm typecheck && corepack pnpm test && corepack pnpm test:tooling && corepack pnpm build && corepack pnpm test:e2e` → alle PASS; Ergebnis mit Zahlen in den Commit-Text.
- [ ] **Step 3: Pre-Delivery-Checkliste** aus `pro-rules.md` durchgehen (Icons nur SVG, Hover 150–300 ms, Kontrast hell 4,5:1, Fokus sichtbar, reduced motion, 375/768/1024/1440 px) und Ergebnis in `docs/design/DESIGN_SYSTEM.md` als Tabelle festhalten.
- [ ] **Step 4: Doku** – `DESIGN_SYSTEM.md` neu schreiben (Richtung, Tokens, Primitives-Tabelle, Shell, Prüfstand, Verweis auf MASTER.md), `MASTER.md` mit echten Tokens, `DEVELOPMENT.md` Absatz: Schriften werden beim Build geladen (Netz nötig), `CLAUDE.md` knapp aktualisieren (Stand, Entscheidungen inkl. Design, Branch, offene Punkte, Start). Auth-E2E lokal nicht ausführbar: als offener Nachweis eintragen.
- [ ] **Step 5: Commit** – `git commit -m "docs: record Klarer Kompass design system and verification"`
- [ ] **Step 6: Branch in die D:-Kopie spiegeln** – `git -C D:/Luca/LifeIO fetch C:/Users/lucae/LifeIO claude/redesign-klarer-kompass:claude/redesign-klarer-kompass` (kein Checkout nötig; dort wird nicht gebaut).
