# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/lifeos/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** LifeOS
**Generated:** 2026-11-27 (ui-ux-pro-max `--design-system --persist`, anschließend auf die gewählte Richtung „Klarer Kompass“ gesetzt)
**Direction:** A „Klarer Kompass“ – ruhig, editorial, großzügig
**Design Dials:** Variance 3/10 (centered, minimal) | Motion 2/10 (subtle) | Density 4/10 (standard)
**Style basis:** Minimalism & Swiss Style (clean, spacious, grid-based) with an editorial serif for titles and figures
**Spec:** `docs/superpowers/specs/2026-11-27-redesign-klarer-kompass-design.md`

---

## Global Rules

### Color Palette

Source of truth: `src/app/globals.css` (`:root` / `.dark`). Contrast pairs are verified by `src/app/globals.test.ts`.

| Role                 | Light                 | Dark                  | CSS Variable                          |
| -------------------- | --------------------- | --------------------- | ------------------------------------- |
| Background           | `#F7F5F0`             | `#121715`             | `--background`                        |
| Foreground           | `#1C2321`             | `#ECEFEA`             | `--foreground`                        |
| Card                 | `#FFFFFF`             | `#1A201D`             | `--card`                              |
| Card Foreground      | `#1C2321`             | `#ECEFEA`             | `--card-foreground`                   |
| Muted                | `#ECE9E1`             | `#262D29`             | `--muted`                             |
| Muted Foreground     | `#5C6661`             | `#A3ADA6`             | `--muted-foreground`                  |
| Accent               | `#E6EFE9`             | `#1F3328`             | `--accent`                            |
| Accent Foreground    | `#1A4A38`             | `#CFE8D8`             | `--accent-foreground`                 |
| Primary              | `#1F5C45`             | `#8FD3AE`             | `--primary`                           |
| Primary Foreground   | `#FFFFFF`             | `#0E2A1F`             | `--primary-foreground`                |
| Border (decorative)  | `#E2DED5`             | `#2E3935`             | `--border`                            |
| Input Border (≥ 3:1) | `#7D8781`             | `#6B7872`             | `--input-border`                      |
| Ring                 | `#1F5C45`             | `#8FD3AE`             | `--ring`                              |
| Success / Soft       | `#216E4E` / `#E6EFE9` | `#8FD3AE` / `#1F3328` | `--success`, `--success-soft`         |
| Warning / Soft       | `#8A5A00` / `#FBF1DC` | `#E3B35A` / `#2E2614` | `--warning`, `--warning-soft`         |
| Destructive / Soft   | `#B3261E` / `#FBE9E7` | `#F2938A` / `#3A1F1C` | `--destructive`, `--destructive-soft` |

**Color Notes:** Warm paper instead of pure white, ink instead of black. Green is the only brand accent; amber and red appear only with meaning (warning, error, exceeded). Never convey meaning by color alone (always text or icon as well). No alpha tints of tokens; use the `*-soft` surfaces.

### Typography

- **Display Font:** Fraunces (variable; `next/font/google`, self-hosted at build; CSS var `--font-fraunces`, Tailwind `font-display`). Only for page titles (h1), key figures and the wordmark.
- **Body Font:** Inter (variable; `next/font/google`; CSS var `--font-inter`, Tailwind `font-sans`). Everything else.
- **Mood:** calm, trustworthy, editorial, precise.
- **Scale:** `.text-display` (h1) · `.text-stat` (figures) · h2 `text-lg font-semibold tracking-tight` · h3 `text-base font-semibold` · body `text-base` · secondary `text-sm text-muted-foreground` · fine print `text-xs leading-relaxed text-muted-foreground` · `.eyebrow` (uppercase, 0.12em tracking, primary).
- Figures always `tabular-nums`; minus sign is U+2212.
- No external font requests at runtime (CSP `font-src 'self'`).

### Spacing Variables

_Density: 4/10 — Standard (Tailwind scale)_

| Token                         | Value         | Usage                           |
| ----------------------------- | ------------- | ------------------------------- |
| `gap-1` / `gap-2`             | 4 / 8 px      | Icon gaps, chips                |
| `gap-4` / `space-y-4`         | 16 px         | Inside sections                 |
| `p-4`                         | 16 px         | List item cards, callouts       |
| `p-5 sm:p-6`                  | 20 / 24 px    | Cards                           |
| `space-y-8`                   | 32 px         | Page rhythm                     |
| `px-6 py-8 lg:px-10 lg:py-10` | 24–40 px      | Main content padding            |
| `max-w-6xl` / `max-w-2xl`     | 1152 / 672 px | Dashboard / form & detail pages |
| `max-w-4xl`                   | 896 px        | Übersichts-/Listenseiten        |

### Radius and Depth

| Token        | Value | Usage                                                   |
| ------------ | ----- | ------------------------------------------------------- |
| `rounded-sm` | 6 px  | Badges, chips                                           |
| `rounded-md` | 8 px  | Buttons, inputs, nav items                              |
| `rounded-lg` | 12 px | Cards, panels, callouts                                 |
| `rounded-xl` | 16 px | Hero surface, icon tiles                                |
| Shadows      | none  | Only `--shadow-overlay` on the mobile bottom navigation |

### Motion

`transition-colors duration-150` on interactive elements. Nothing else. `prefers-reduced-motion` is honored globally.

---

## Component Specs

All primitives live in `src/components/ui`. Variants are plain class maps + `cn()`; no extra dependency.

- **Button / ButtonLink:** `primary` (bg-primary), `secondary` (border-input-border, bg-card), `ghost` (text-primary, hover bg-accent), `destructive`; sizes `md` 44 px, `lg` 48 px. `ButtonLink` renders `next/link` or `<a>` (`reload`).
- **TextLink:** underlined, `min-h-11`, tones `default | muted | destructive | primary`, optional icon.
- **Field + Input/Textarea/Select/Checkbox:** 48 px controls, `border-input-border bg-card`, label above, help/error wired via `aria-describedby`, errors in `text-destructive` with sr-only „Fehler:“ prefix. `ConfirmCheckbox` for destructive confirmations.
- **Card:** `rounded-lg border bg-card p-5 sm:p-6`, no shadow. `CardTitle` is an `h2`.
- **PageHeader:** eyebrow · display title · description · actions.
- **SectionHeading:** h2/h3 with optional action link.
- **Callout / Badge:** tones `neutral | info | success | warning | destructive` on soft surfaces with icon.
- **Stat / KpiCard:** figure in `.text-stat`.
- **Pagination:** `<nav aria-label>` · „Seite N · M {unit}“ · prev/next text links; no `ul/li`.
- **SegmentedNav:** `<nav aria-label>` with `aria-current="page"` → `bg-accent`.
- **EmptyState, Progress (native `<progress>`), FormAlert (`role="alert" | "status"`).**

## Shell

One `AppShell` with modes `preview | account | auth`. Desktop: 240 px sidebar (`bg-card`), top bar, `main#main-content`. Mobile: top bar + fixed bottom navigation (5 areas, 56 px, `.safe-bottom`, effective only with `viewport-fit=cover`). Skip link „Zum Inhalt springen“ is always the first focusable element.

## Accessibility Targets

- Text ≥ 4.5:1 (tested), input borders and focus ring ≥ 3:1 (tested).
- Touch targets ≥ 44 px (links/buttons), 48 px (form controls), 56 px (bottom nav).
- Visible focus: `outline: 2px solid var(--ring); outline-offset: 2px`.
- Errors: text + color + `aria-invalid` + `aria-describedby`; alerts `role="alert"`.
- Icons `aria-hidden`; icon-only links carry `sr-only` text.
- No horizontal overflow at 375 px.

## Avoid (Anti-patterns)

- Pure white page background, pure black text.
- Raw hex or arbitrary values in components; alpha tints of tokens.
- Shadows on cards, decorative gradients, AI purple/pink gradients.
- Playful or rounded-pill UI (that is direction C, not chosen).
- Meaning by color alone; hover-only information.

## Pre-Delivery Checklist

Verified at commit `76c1c45` (27.11.2026), touch targets at `2b8540a`, width tests and safe-area ruling on 28.11.2026; details and cosmetic leftovers in `docs/design/DESIGN_SYSTEM.md` („Prüfstand“).

- [x] No emojis as icons (Lucide SVG only) — search in `src`: emojis only in domain test data.
- [x] `cursor-pointer` / native semantics on all clickable elements — primitives render native `<button>`, `next/link` or `<a>`.
- [x] Hover states with 150–300 ms transitions — `transition-colors duration-150` on buttons, navigation, SegmentedNav; nothing longer.
- [x] Light mode text contrast ≥ 4.5:1 (unit test), dark mode too — Vitest `src/app/globals.test.ts`, 21 pairs × light/dark.
- [x] Focus states visible for keyboard navigation — global `:focus-visible` in `globals.css`; Playwright `shell.spec.ts` skip link.
- [x] `prefers-reduced-motion` respected — global rule in `globals.css`; skeletons `motion-reduce:animate-none`.
- [ ] Responsive: 375, 768, 1024, 1440 px without horizontal scroll — Playwright covers 375 px and 1280 px; since `b28ca00` (28.11.2026) also 768, 1024 and 1440 px. Both parts automated: public in `tests/e2e/shell.spec.ts` (five preview routes, runs locally), private in `tests/auth-e2e/layout-widths.spec.ts` (eight account pages, needs Docker, passed in CI run 46940808856 on 02.12.2026). Rated "teilweise" in docs/design/DESIGN_SYSTEM.md.
- [x] Touch targets ≥ 44 px — `min-h-11`/`min-h-14` in `app-navigation.tsx`; Prüfung im Dev-Server.
- [ ] Bottom navigation honors the safe area — `.safe-bottom` (`src/app/globals.css:90`) only takes effect with `viewport-fit=cover`, which `src/app/layout.tsx` deliberately does not set: without `cover` the browser keeps content out of the unsafe area; with `cover` the top bar and side paddings would need insets too, untestable without a device. iPhone check still open.
- [x] Private `/account/*` pages visually checked — done on 30.12.2026 with 206 pictures of the hosted test environment, see docs/design/DESIGN_SYSTEM.md („Sichtprüfung der privaten Seiten am 30.12.2026“).
