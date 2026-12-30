# Sivle-laget – Style Guide and Build Brief for Astro + Keystatic

**Version 2.2** – theme choice is remembered between visits (`localStorage`, 12 months) with "Tilbakestill til standard"; no cookie banner in phase 1. v2.1 added §14 Visual reference. Structure aligned with the PDF "Sivle-laget – framside lys og mørk – 3 alternativ"; three user-selectable colour themes (Klassisk, Natur, Poetisk), each in light and dark mode.

> **For the AI receiving this document:** You are building the new website for Sivle-laget with **Astro** (static output) and **Keystatic** (Git-based CMS). Appearance must be implemented in **hand-written CSS** using the custom properties defined in §2. Follow this guide literally. All UI copy in quotes is **Nynorsk** and must be used verbatim. Values in `[[...]]` are placeholders filled in by editors via Keystatic — never invent them.

---

## 0. Ground rules for the code

| Rule | Detail |
|---|---|
| Styling | Plain CSS. `src/styles/tokens.css` (all six theme token sets), `src/styles/base.css` (reset, typography, utilities). Component styles in scoped `<style>` blocks in `.astro` files. **No Tailwind, no CSS-in-JS, no UI kit.** |
| Colours | Components use **semantic tokens only** (`var(--color-accent)` etc.). No hex values outside `tokens.css`. This is what makes the theme switch work. |
| JavaScript | Zero by default. Allowed islands: theme/mode switcher, mobile menu, search dialog, "Ny smakebit", library filter, map, audio/video players, Skrivebordet hotspots. Vanilla `<script>` in Astro components. |
| Units | `rem` for type and spacing, `px` only for borders. Fluid type via `clamp()`. |
| Images | `astro:assets` (`<Image>` / `<Picture>`), AVIF/WebP, explicit width/height, lazy except hero. |
| Fonts | Self-hosted via Fontsource. No Google Fonts CDN (GDPR). |
| Accessibility | WCAG 2.1 AA in **all six** theme/mode combinations. Visible focus, skip link, landmarks, `lang` per locale. |
| Content | All editable text and media live in Keystatic (§9). UI microcopy in the i18n dictionary (§10). |
| Out of scope (phase 1) | "Logg inn", personal reading desk ("eigen pult i lesesalen"), member-only content, cookie banner / consent management. See §12. |

---

## 1. Brand and tone

- **Identity:** a living literary organisation. Calm, editorial, content-first: the site invites visitors to *read Sivle*, *meet the man* and *visit the places*.
- **Imagery:** a monthly landscape photo in the hero ("Bilete for [månad]"), with a layered SVG mountain illustration as fallback and as decoration on place cards. Illustration colours follow the active theme.
- **Audiences:** members, casual visitors, teachers, pupils/students 13+.
- **Primary actions:** read/search texts, "Bli medlem". **Secondary:** newsletter, teaching material, gifts/Grasrotandel.
- **Voice:** short, plain sentences. Guillemets « » for quotes and titles in running text.

---

## 2. Colour themes

### 2.1 Model
Two independent axes set on `<html>`:

| Attribute | Values | Default |
|---|---|---|
| `data-palette` | `klassisk` · `natur` · `poetisk` | `klassisk` |
| `data-mode` | `light` · `dark` | follows `prefers-color-scheme` until the user picks one |

= 6 token sets. All six have been contrast-checked: every text/background pair below is ≥ 4.5:1 (lowest: 4.8:1, Klassisk dark).

### 2.2 Semantic tokens (used by components)

| Token | Purpose |
|---|---|
| `--color-bg` | Page background |
| `--color-surface` | Cards |
| `--color-surface-alt` | Bands (quote band, school section, footer of cards) |
| `--color-tint` | Hero background / hero glass card base |
| `--color-feature` | Strong blocks: "Månadens dikt" card, video card, "Bli medlem" CTA card |
| `--color-on-feature` | Text on feature blocks |
| `--color-text` | Headings and body |
| `--color-text-muted` | Secondary text, captions, metadata |
| `--color-accent` | Primary buttons ("Bli medlem", "Søk"), timeline years, stat numbers, quote text, calendar dates, logo wordmark |
| `--color-accent-hover` | Hover/active state of accent |
| `--color-on-accent` | Text on accent buttons |
| `--color-link` | Inline links and "→" links |
| `--color-border` | Card and divider lines |
| `--color-footer-bg` / `--color-footer-text` / `--color-footer-muted` | Footer (always dark in every theme) |
| `--color-focus` | Focus ring |
| `--illus-sky`, `--illus-far`, `--illus-mid`, `--illus-near`, `--illus-sun` | SVG mountain illustration layers |

### 2.3 `src/styles/tokens.css`

**Endra (avvik frå v2.2):** Natur har nye fargar (skoggrøn og fjordblå, ingen raud aksent), og eit fjerde tema, Poetisk 2, er lagt til (lys modus etter palett A978C9 · D393D3 · FCAEDD · F3BED6 · E9CDCE; mørk modus som Poetisk). Gjeldande verdiar står i `src/styles/tokens.css`.

```css
/* ================= Shared (non-colour) ================= */
:root {
  --font-display: "Playfair Display Variable", "Playfair Display", Georgia, serif;
  --font-body:    "Source Sans 3 Variable", "Source Sans 3", system-ui, sans-serif;

  --fs-hero:  clamp(3rem, 1.8rem + 4.6vw, 5rem);
  --fs-h1:    clamp(2.25rem, 1.6rem + 2.4vw, 3.5rem);
  --fs-h2:    clamp(1.75rem, 1.45rem + 1.2vw, 2.5rem);
  --fs-h3:    clamp(1.125rem, 1.05rem + .35vw, 1.375rem);
  --fs-quote: clamp(1.5rem, 1.2rem + 1.4vw, 2.25rem);
  --fs-stat:  clamp(2rem, 1.6rem + 1.6vw, 2.75rem);
  --fs-lead:  1.1875rem;
  --fs-body:  1.0625rem;
  --fs-small: .875rem;
  --fs-micro: .75rem;
  --lh-tight: 1.1;
  --lh-body:  1.6;
  --tracking-eyebrow: .16em;

  --space-1: .25rem; --space-2: .5rem; --space-3: .75rem; --space-4: 1rem;
  --space-5: 1.5rem; --space-6: 2rem;  --space-7: 3rem;   --space-8: 4rem; --space-9: 6rem;
  --section-pad: clamp(3.5rem, 2rem + 5vw, 6rem);
  --container: 75rem;
  --container-narrow: 45rem;
  --gutter: clamp(1.25rem, .5rem + 3vw, 2rem);

  --radius-card: .75rem;
  --radius-pill: 999px;
  --shadow-card: 0 1px 2px rgba(0,0,0,.04), 0 4px 16px rgba(0,0,0,.04);
  --glass-blur: 14px;

  --ease: cubic-bezier(.2,.7,.2,1);
  --dur-fast: 150ms;
  --dur: 400ms;
  --header-h: 4rem;
  --newsbar-h: 2.25rem;
}

/* ================= KLASSISK ================= */
:root,
[data-palette="klassisk"] {
  --color-bg: #F6F5F0;  --color-surface: #FFFFFF; --color-surface-alt: #EEEBE2; --color-tint: #E6EBE7;
  --color-feature: #2C4A42; --color-on-feature: #FFFFFF;
  --color-text: #1D242B; --color-text-muted: #5A6166;
  --color-accent: #9D2A2B; --color-accent-hover: #842223; --color-on-accent: #FFFFFF;
  --color-link: #2C4A42; --color-border: #E2DFD6; --color-focus: #9D2A2B;
  --color-footer-bg: #1C232B; --color-footer-text: #F6F5F0; --color-footer-muted: #A9B0B5;
  --illus-sky: #E6EBE7; --illus-far: #C3D1C9; --illus-mid: #9DB3A8; --illus-near: #2C4A42; --illus-sun: #F3EFE4;
  color-scheme: light;
}
[data-palette="klassisk"][data-mode="dark"] {
  --color-bg: #13161B;  --color-surface: #1C232B; --color-surface-alt: #171C22; --color-tint: #161B21;
  --color-feature: #21322C; --color-on-feature: #E9E5DF;
  --color-text: #E9E5DF; --color-text-muted: #A3A59F;
  --color-accent: #DF6A55; --color-accent-hover: #E8806D; --color-on-accent: #13161B;
  --color-link: #93BFA9; --color-border: #2A323B; --color-focus: #DF6A55;
  --color-footer-bg: #0F1217; --color-footer-text: #E9E5DF; --color-footer-muted: #A3A59F;
  --illus-sky: #161B21; --illus-far: #232C33; --illus-mid: #2E3B38; --illus-near: #3F6656; --illus-sun: #2A3036;
  color-scheme: dark;
}

/* ================= NATUR ================= */
[data-palette="natur"] {
  --color-bg: #F4F6F5;  --color-surface: #FFFFFF; --color-surface-alt: #E7ECEF; --color-tint: #E2EAED;
  --color-feature: #1E4C59; --color-on-feature: #FFFFFF;
  --color-text: #1A252B; --color-text-muted: #56616A;
  --color-accent: #A2302A; --color-accent-hover: #882722; --color-on-accent: #FFFFFF;
  --color-link: #1E4C59; --color-border: #DCE3E6; --color-focus: #A2302A;
  --color-footer-bg: #15222A; --color-footer-text: #F4F6F5; --color-footer-muted: #A3B1B8;
  --illus-sky: #E2EAED; --illus-far: #C9D6DA; --illus-mid: #9FB4BC; --illus-near: #2F5D4A; --illus-sun: #F1EFE6;
  color-scheme: light;
}
[data-palette="natur"][data-mode="dark"] {
  --color-bg: #0E1619;  --color-surface: #182329; --color-surface-alt: #131C21; --color-tint: #111A21;
  --color-feature: #16313A; --color-on-feature: #E7EBEC;
  --color-text: #E7EBEC; --color-text-muted: #9AA7AD;
  --color-accent: #DE705C; --color-accent-hover: #E7856F; --color-on-accent: #0E1619;
  --color-link: #86BCCB; --color-border: #24333B; --color-focus: #DE705C;
  --color-footer-bg: #091114; --color-footer-text: #E7EBEC; --color-footer-muted: #9AA7AD;
  --illus-sky: #111A21; --illus-far: #1E2B33; --illus-mid: #263A43; --illus-near: #2E5A4C; --illus-sun: #26313A;
  color-scheme: dark;
}

/* ================= POETISK ================= */
[data-palette="poetisk"] {
  --color-bg: #F7F6FB;  --color-surface: #FFFFFF; --color-surface-alt: #F0EDF8; --color-tint: #E4DFF3;
  --color-feature: #4C1C94; --color-on-feature: #FFFFFF;
  --color-text: #1B1531; --color-text-muted: #5E5779;
  --color-accent: #6C27D8; --color-accent-hover: #5A1FB8; --color-on-accent: #FFFFFF;
  --color-link: #4C1C94; --color-border: #E3DEF0; --color-focus: #6C27D8;
  --color-footer-bg: #2D1064; --color-footer-text: #F7F6FB; --color-footer-muted: #C4B5FB;
  --illus-sky: #E4DFF3; --illus-far: #CFC5EC; --illus-mid: #A897DE; --illus-near: #4C1C94; --illus-sun: #F4F1FB;
  color-scheme: light;
}
[data-palette="poetisk"][data-mode="dark"] {
  --color-bg: #100D20;  --color-surface: #1B1531; --color-surface-alt: #161128; --color-tint: #191432;
  --color-feature: #231B40; --color-on-feature: #EDE9F7;
  --color-text: #EDE9F7; --color-text-muted: #A9A1C8;
  --color-accent: #A68AFA; --color-accent-hover: #B9A2FB; --color-on-accent: #100D20;
  --color-link: #C4B5FB; --color-border: #2A2245; --color-focus: #A68AFA;
  --color-footer-bg: #20193A; --color-footer-text: #EDE9F7; --color-footer-muted: #A9A1C8;
  --illus-sky: #191432; --illus-far: #241C45; --illus-mid: #33285E; --illus-near: #5B3FB0; --illus-sun: #2A2348;
  color-scheme: dark;
}

/* Dark mode without explicit choice: follow the OS */
@media (prefers-color-scheme: dark) {
  :root:not([data-mode]) { /* the head script always sets data-mode; this is only a no-JS fallback for Klassisk */
    --color-bg: #13161B; --color-surface: #1C232B; --color-text: #E9E5DF; --color-text-muted: #A3A59F;
    --color-accent: #DF6A55; --color-on-accent: #13161B; --color-link: #93BFA9; --color-border: #2A323B;
    color-scheme: dark;
  }
}

@media (prefers-reduced-motion: reduce) {
  :root { --dur: 0ms; --dur-fast: 0ms; }
}
```

### 2.4 Rules for all themes
- Dark sections stay dark in dark mode (no inversion). Footer is always dark.
- Smooth theme change: `html { transition: background-color var(--dur-fast), color var(--dur-fast); }` — only on these two properties, never `transition: all`.
- Photos do not change with theme. The hero overlay is `color-mix(in srgb, var(--color-bg) var(--hero-veil), transparent)`: `--hero-veil` is `0%` in light mode (clear photo) and `40%` in dark mode (veil).
- `<meta name="theme-color">` is updated by the switcher script to the current `--color-bg`.

---

## 3. Theme switcher (behaviour)

### 3.1 UI
Header, right cluster, between search and language switch:
1. **Mode toggle** – icon button (moon in light / sun in dark). `aria-label`: "Byt til mørk modus" / "Byt til lys modus", `aria-pressed`.
2. **Palette selector** – icon button (three small overlapping colour dots showing the three themes' accents) with `aria-label="Fargetema"`, `aria-haspopup="true"`, `aria-expanded`. Opens a small popover:

```
Fargetema
(●) Klassisk   [swatch: cream · green · red]
( ) Natur      [swatch: grey · petrol · red]
( ) Poetisk    [swatch: lilac · violet]
──────────────
↺ Tilbakestill til standard      (only shown when a choice is stored)
```
- Implemented as `role="radiogroup"` with `role="radio"` items, arrow-key navigation, `Esc` closes, focus returns to trigger.
- **"Tilbakestill til standard"** is a plain `<button>` below a divider, outside the radiogroup. It sets Klassisk, lets light/dark follow the OS again, and deletes the stored entry. Hidden when nothing is stored. After reset, announce "Visninga er tilbakestilt" in an `aria-live="polite"` region and return focus to the trigger.
- Each item shows a 3-segment swatch rendered from that theme's tokens (hard-code only inside the swatch component's CSS via `[data-swatch="natur"]` selectors that reference the same values as `tokens.css`).
- Mobile: both controls appear at the bottom of the overlay menu as a segmented row ("Klassisk · Natur · Poetisk") plus the mode toggle and, when relevant, a text link "Tilbakestill til standard".
- The mode toggle stays two-state (light/dark). There is no separate "Følg systemet" option: reset covers it.
- EN labels: "Colour theme", "Classic", "Nature", "Poetic", "Reset to default", "Switch to dark mode" / "Switch to light mode".

### 3.2 State handling and storage

**Storage:** one `localStorage` entry, key `sivle-tema`, JSON value:
```json
{ "palette": "natur", "mode": "dark", "savedAt": "2026-12-06" }
```
- `palette` and `mode` are each **optional**: only the setting the user actually changed is stored. A user who picks Natur but never touches the mode toggle keeps following the OS.
- `savedAt` = date of last change (local date, `YYYY-MM-DD`). Entries older than **12 months** are deleted on load.
- **Nothing is written on first visit** or on page load. Defaults (Klassisk + OS mode) are never stored.
- "Tilbakestill til standard", or re-selecting Klassisk while `mode` is not stored, deletes the entry.
- No other data in the entry; nothing that identifies the user. No cookie is set.
- Theme choice is independent of language and kept when switching NN ↔ EN.

**Legal basis (to be confirmed before launch):** the entry is stored only after an explicit user choice and only to deliver that choice, which is assumed to fall under the "strictly necessary" exception in ekomloven § 3-15. It is documented on the Informasjonskapslar page (§8.1). No consent banner in phase 1.

**No-flash script** (inline, blocking, first thing in `<head>` of `BaseLayout.astro`):

```html
<script is:inline>
  (function () {
    var d = document.documentElement, t = null, KEY = 'sivle-tema', MAX = 365 * 864e5;
    try {
      t = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (t && (!t.savedAt || Date.now() - new Date(t.savedAt).getTime() > MAX)) {
        localStorage.removeItem(KEY); t = null;
      }
    } catch (e) { t = null; }
    var p = t && t.palette, m = t && t.mode;
    d.dataset.palette = (p === 'natur' || p === 'poetisk') ? p : 'klassisk';
    d.dataset.mode = (m === 'dark' || m === 'light') ? m
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  })();
</script>
```

**Module `src/scripts/theme.ts`** (all storage access goes through here):

| Function | Behaviour |
|---|---|
| `getStored()` | Reads and validates the entry; returns `null` on error, invalid value or expiry |
| `setPalette(p)` | Sets `data-palette`; stores `palette` (deletes the key if result is default with no `mode`) ; updates `savedAt` |
| `setMode(m)` | Sets `data-mode`; stores `mode`; updates `savedAt` |
| `reset()` | Removes the entry, sets Klassisk, re-applies OS mode, updates switcher UI |
| `hasStored()` | Controls visibility of "Tilbakestill til standard" |

- While `mode` is not stored, listen to `matchMedia('(prefers-color-scheme: dark)')` changes and follow them live.
- Wrap all storage access in `try/catch`; blocked storage (private mode, browser settings) must only mean "not remembered", never a broken page.
- Update `<meta name="theme-color">` after every change.

---

## 4. Typography

| Element | Font | Size | Weight | Notes |
|---|---|---|---|---|
| Hero name "Per Sivle" | display | `--fs-hero` | 400 | Tight tracking `-0.01em` |
| H1 page | display | `--fs-h1` | 400 | |
| H2 section | display | `--fs-h2` | 400 | Left-aligned, with right-aligned "→" link on same baseline |
| H3 card | display | `--fs-h3` | 500 | |
| Quote ("Vekas sitat") | display italic | `--fs-quote` | 400 | Colour `--color-accent`, centred, guillemets |
| Poem excerpt / smakebit | display italic | `--fs-body` | 400 | `white-space: pre-line` |
| Body | body | `--fs-body` | 400 | max 65ch |
| Eyebrow | body | `--fs-micro` | 600 | Uppercase, `--tracking-eyebrow`, `--color-text-muted` (on feature: `--color-on-feature` at 75 %) |
| Stat / timeline year / calendar date | display | `--fs-stat` / `1.25rem` | 400 | `--color-accent`, `font-variant-numeric: oldstyle-nums` |
| Nav / buttons | body | `.9375rem` | 500 / 600 | |

---

## 5. Layout

- Container `max-width: var(--container)`, centred, `padding-inline: var(--gutter)`.
- Section padding `var(--section-pad)`. Sections separated by background change (`--color-bg` ↔ `--color-surface-alt`), not by heavy rules.
- Grids: CSS Grid. Breakpoints 640 / 900 / 1200 px, mobile-first.
- Cards: `--color-surface`, 1px `--color-border`, `--radius-card`, `--shadow-card`. Image/illustration area at top in `--color-surface-alt`.
- Motion: fade-up 12px on first view (IntersectionObserver); hover lifts card 2px. No carousels, no parallax.
  - **Endra (avvik frå v2.2):** sitatet øvst på herobiletet har parallakse (rein CSS, av ved redusert rørsle), etter ynske frå brukaren.
  - **Endra (avvik frå v2.2):** heroen vekslar mellom fleire bilete kvart 30. sekund (teksten tonar ut før biletet vert bytt, og ny tekst tonar inn), med piler, stoppknapp (WCAG 2.2.2) og knapp som skjuler sitatet, etter ynske frå brukaren.

---

## 6. Global components

### 6.1 `NewsBar.astro` (top strip, above header)
- **Endra (avvik frå v2.2):** ingen nyheitslinje. I staden ei sidefane øvst til venstre på heroen (`SideFane.astro`): lukka berre ei pil, open eit glaspanel med «Nytt frå laget» og «Aktuelt» som kvar kan ekspanderast. «Aktuelt ▾» er flytta frå toppmenyen hit.
- Height `--newsbar-h`, background `--color-surface-alt`, `--fs-micro`, horizontally scrollable on mobile (no auto-scroll/marquee).
- Content from Keystatic (`heim.newsBar`): eyebrow "NYTT FRÅ LAGET" · latest article "[dato] · [Tittel] →" · "Neste arrangement: [dato] [arrangement]" · "Sivle-laget 25 år · Jubileumsåret 2027 →" · "Tema: [[Tema]]".
- Latest article and next event filled automatically from collections; static items editable.

### 6.2 `Header.astro` (sticky)
- **Endra (avvik frå v2.2):** «Verka ▾» heiter «Bibliotek ▾» med undermenyen Bibliografi · Digitalt Bibliotek · Sitat · Musikk · Lydklipp · Film & Video · Bilete · Andre referansar. «Sitat» er flytta frå «Per Sivle». «Per Sivle på andre språk» er fjerna frå menyen.
- **Endra (avvik frå v2.2):** glas med skugge (`--shadow-header`), gøymer seg ved rulling nedover og kjem att ved rulling oppover. Språkval som to små flagg mellom søkefeltet og modusknappen. Hamburgarmeny under 1152px.
- Background `--color-bg` at 92 % + blur; 1px bottom border.
- **Left:** wordmark "Sivle-laget" in display font, `--color-accent`; small pill badge "25 år" (`--color-border` outline) linking to the jubilee page — badge visibility controlled by Keystatic toggle.
- **Nav:** Per Sivle ▾ · Verka ▾ · Minnesmerke ▾ · Aktuelt ▾ · For skular · Sivle-laget ▾. Dropdown contents = footer groups (§6.4).
- **Right cluster:** search icon · mode toggle · palette selector · language links "Nynorsk | English" (active in `--color-accent`, weight 600) · accent pill button "Bli medlem".
- **No "Logg inn"** in phase 1.
- < 1100px: hamburger → full-screen `<dialog>` menu.

### 6.3 Search
- Header icon opens `<dialog>`; also the **hero search field** ("Søk i tekstane – til dømes «Tord Foleson»" + accent button "Søk").
- Pagefind, index per locale, result type badges: Dikt / Forteljing / Artikkel / Minnesmerke / Side. Fallback page `/sok`.

### 6.4 `Footer.astro`
- Background `--color-footer-bg`.
- Top row: "Sivle-laget" (display) + "Vi tek vare på og formidlar diktinga og livet til Per Sivle." · buttons "Bli medlem" (accent) and "Nyheitsbrev" (outline, footer text colour).
- Six link columns:

| Per Sivle | Verka | Minnesmerke | Aktuelt | For skular | Sivle-laget |
|---|---|---|---|---|---|
| Liv og virke | Biblioteket | Kart | Nyheiter og artiklar | UnderVis med Per Sivle | Om laget |
| Tidslinje | Bibliografi | Alle minnesmerka | Aktivitetskalender | Opplegg | Styret og valnemnd |
| Skrivebordet | Musikk, film og lydklipp | Før og no | Månadens dikt | Kahoot og quiz | Bli medlem |
| Sitat | Per Sivle på andre språk | | Gamla-Marta | | Gje gåve og Grasrotandel |
| Omtalar og minneord | | | | | Kontakt |

- Row: "Følg oss" Facebook · Instagram · YouTube | "Nynorsk | English".
- Legal row: Sidekart · Personvern · Informasjonskapslar · Tilgjenge · Vilkår · Opphavsrett · "Til toppen ↑".
- Bottom line `--fs-micro`, `--color-footer-muted`: "Sist oppdatert [build-dato] · Ansvarleg redaktør: [[namn]] · Sivle-laget · Org.nr. 998320968 · post@sivlelaget.no". "Sist oppdatert" = build date, generated automatically.

### 6.5 Buttons and links
- `Button.astro` variants: `accent` (filled `--color-accent` / `--color-on-accent`), `outline` (1px `currentColor`), `on-feature` (filled `--color-on-feature`, text `--color-feature`). Pill, min-height 2.75rem.
- Text links with "→": `--color-link`, weight 600, arrow moves 3px on hover.

---

## 7. Home page (`/`, `/en/`) – sections in order

1. **NewsBar** (§6.1) + **Header**.

2. **Hero** – full width, height ~80vh, background `--color-tint` with monthly photo (Keystatic `heim.monthlyImage`) or SVG mountain illustration (layers coloured by `--illus-*`, sun disc `--illus-sun`).
   - **Endra (avvik frå v2.2):** heroen viser berre biletet, utan glaskort. Innhaldet som stod i kortet ligg i ein eigen intro-seksjon (`Band`) rett under heroen. Fleire bilete vekslar kvart 30. sekund (sjå §6).
   - (Opphavleg) Left-aligned **glass card** (max 34rem): `background: color-mix(in srgb, var(--color-surface) 70%, transparent); backdrop-filter: blur(var(--glass-blur)); border: 1px solid var(--color-border); border-radius: 1rem`.
   - Intro content (now in its own section below the hero): round portrait thumbnail (Sivle) + eyebrow "DIKTAR · FORTELJAR · 1857–1904" + small accent pill "170 år sidan han vart fødd · 2027" (Keystatic toggle) → H1 "Per Sivle" → lead "Les dikta og forteljingane hans, møt mannen bak dei, og finn stadene der minnet om han lever vidare." → search field + "Søk" → links "Utforsk dikta og livet hans →" · "Månadens dikt: [Tittel] →".
   - Bottom-right caption pill: "Bilete for [månad]: [[Stad]] · Foto: [[fotograf]] · Til minnesmerket i [[stad]] →".
   - **Bygd no:** skildring og «© [fotograf], attgjeve med løyve» på to linjer, utan merke, med mjuk mørk skugge berre bak teksten. Bileta er ei samling i Keystatic (`herobilete`) med månader, standardbilete, stad (eige `lang`), stad på engelsk og fotograf. Byggjet vel biletet for månaden; ein GitHub Action byggjer på nytt den 1. «Bilete for [månad]» og lenkje til minnesmerke er ikkje bygd.

3. **Vekas sitat** – band `--color-surface-alt`, centred: eyebrow "VEKAS SITAT", quote in display italic accent: «Merket, det må stå, um mannen han fell.», source line "Frå «Tord Foleson» · Les heile diktet".

4. **Oppdag Per Sivle** – H2 + right link "Sjå alt innhald →". Bento grid (desktop 4 columns, 2 rows):
   - **Månadens dikt** (tall card, spans 2 rows, `--color-feature`): illustration top, eyebrow "MÅNADENS DIKT · [MÅNAD]", H3 title, first stanza (italic, original spelling), links "Les diktet →" + "Høyr opplesing" (play icon, native `<audio>`).
   - **Liv og virke** card: line icon (person), eyebrow, H3 "Frå Flåm til heile landet", "Biografien i korte kapittel, med bilete og kjelder."
   - **Skrivebordet** card: line icon (desk), H3 "Set deg ved pulten hans", "Klikk deg inn i liv, brev og gjenstandar."
   - **Biblioteket** card: line icon (books), H3 "Les tekstane frå A til Å", "Dikt og forteljingar i original, med søk."
   - **Vekas video** card (`--color-feature` media area): poster + round play button, small pill "Lyd av · 0:15 smakebit", eyebrow "VEKAS VIDEO", H3 title, link "Fleire videoar, musikk og lydklipp →". No autoplay; preview plays only on user action.
   - **Smakebit** card: eyebrow "SMAKEBIT", italic excerpt (3–4 lines, ends "…"), "Frå «[Tittel]»", "Les heile teksten →", small outline button "Ny smakebit" (swaps to another random excerpt client-side from an embedded JSON list of ~20; without JS the button is hidden).

5. **Stader å besøkje** – H2 + lead "Minnesmerke og landskap knytte til Per Sivle." + right link "Opne kartet →". 4 cards: illustration/photo top (mountains in `--illus-*`), title + "[type] · [kort tekst]": Flåm (Fødestaden) · Stalheim (Minnesmerke) · Voss (Minnesmerke) · Oppheim («Mor si grav»). From collection `minnesmerke` where `featured`.

6. **Livet på ei tidslinje** – H2 + right link "Opne heile tidslinja →". Horizontal timeline: thin line with dots (filled accent for first/last, muted for others), 5 stops: year (display, accent) + event below. 1857 Fødd i Flåm · [år] [Hending] · [år] [Første utgjeving] · [år] [Hending] · 1904 Døydde, 47 år gammal. Mobile: becomes vertical. Semantic `<ol>`.

7. **For skular – UnderVis med Per Sivle** – band `--color-surface-alt`, two columns: left eyebrow "FOR SKULAR", H2 "UnderVis med Per Sivle", "Gratis undervisningsopplegg til norskfaget, med tekstar, oppgåver, refleksjonsspørsmål og Kahoot.", outline button "Til undervisningsopplegga"; right 3 cards (image top, small tag "[Trinn]", H3 "[Opplegg]", "[Kort skildring]"). **Open content – no access code.**

8. **Aktuelt** – *(endra desember 2026, brukarens val: fire artiklar, den første stor med tekst på biletet og tre små ved sida av, inntil to festa først, lenkja «Alle artiklar →»; aktivitetar berre i kalenderen, inntil fem)* – H2 + right link "Alle nyheiter og aktivitetskalenderen →". Grid: 2 post cards (image top, meta "Arrangement · [dato]" / "Artikkel · [dato]", H3) + side panel "NESTE I KALENDEREN" listing 3 events: date "[dd]" in accent display + title + "[Stad · klokkeslett]".

9. **Stats** – 4 columns, numbers in accent display (`--fs-stat`): "[tal] medlemer i Sivle-laget" · "[tal] digitaliserte tekstar" (auto-count from `verk`) · "[tal] minnesmerke på kartet" (auto-count) · "[tal] artiklar og arrangement siste 12 månader" (auto-count). Top border 1px.

10. **Bli medlem + Nyheitsbrev** – two cards side by side:
    - Left (`--color-feature`): H3 "Bli medlem i Sivle-laget", "Ver med og ta vare på arven etter Per Sivle. Medlemer får Gamla-Marta og invitasjon til arrangement.", button `on-feature` "Meld deg inn" → `/bli-medlem`.
      *(Phase 1 copy omits "eigen pult i lesesalen".)*
    - Right (`--color-surface`): H3 "Få nyheitsbrevet", "Månadens dikt, nye artiklar og arrangement, rett i innboksen. Ingen spam.", label "E-postadresse", input + accent "Meld på", consent line linking to Personvern.

11. **Footer** (§6.4).

---

## 8. Other templates

| Route | Content |
|---|---|
| `/per-sivle/liv-og-virke` | Biography in short chapters (chapter nav at side on desktop), images with credits, source notes. |
| `/per-sivle/tidslinje` | Full vertical timeline, filter by category (liv / utgjeving / samtid). |
| `/per-sivle/skrivebordet` | Large desk image with numbered hotspots (`<button>` positioned in %, each opens a side panel with text/image/letter scan). Also rendered as an ordered list below the image for keyboard/screen readers and no-JS. |
| `/per-sivle/sitat`, `/per-sivle/omtalar` | Lists; sitat as quote cards. |
| `/verka/biblioteket` | Hero (page) → genre pills (Alle · Dikt · Forteljingar · Roman · Vossa-stubbar · Omsetjingar) → A–Z index (A–Z Æ Ø Å, empty letters disabled) → list grouped by letter (genre tag + title + one-line blurb) → featured works grid. |
| `/verka/[slug]` | Reading layout, `--container-narrow`. Poems: display font 1.1875rem / 1.75, `pre-line`, stanza spacing. Audio player if recording exists. Prev/next alphabetical. |
| `/verka/bibliografi`, `/verka/media`, `/verka/andre-sprak` | Lists; media page = video/audio cards. |
| `/minnesmerke` (Kart) | Map (Leaflet + OpenStreetMap tiles) with markers from `minnesmerke`; list view beside/below the map is the primary accessible version. Map loads only on user click ("Vis kart") to avoid third-party requests on page load. |
| `/minnesmerke/[slug]` | Photo, text, address, directions link, "Før og no" image comparison (two images side by side; slider optional). |
| `/aktuelt`, `/aktuelt/[slug]` | Articles + events, filter Alle / Artiklar / Arrangement; single = reading layout. |
| `/aktuelt/kalender` | Upcoming events list grouped by month. |
| `/aktuelt/manadens-dikt` | Archive of monthly poems. |
| `/aktuelt/gamla-marta` | Member magazine info and back issues (covers + table of contents; full PDFs only if openly published). |
| `/for-skular`, `/for-skular/[slug]` | UnderVis landing; opplegg filterable by trinn; each opplegg: goals, texts, tasks, reflection questions, downloadable PDF, Kahoot link. Open access. |
| `/sivle-laget/*` | Om laget, Styret og valnemnd (portrait cards), Kontakt. |
| `/bli-medlem` | Three membership cards: Person · Familie (featured) · Organisasjon with `[[NOK]] per år` and benefits; footnote on use of fees; sign-up via external form/system. |
| `/stott-oss` (= "Gje gåve og Grasrotandel") | Gift options, Grasrotandel instructions, sponsor packages (Partnar · Forsterkande givar · Kultursponsor), partner logos, contact. |
| `/jubileum` | Sivle-laget 25 år / Jubileumsåret 2027 (time-limited, toggle in Keystatic). |
| `/sok`, `404` | Search fallback; 404 "Sida finst ikkje" with search. |
| Legal | Personvern, Informasjonskapslar, Tilgjenge (accessibility statement), Vilkår, Opphavsrett, Sidekart. |

### 8.1 Informasjonskapslar page – required content (phase 1)
Heading "Informasjonskapslar og lagring". Body text (editable in Keystatic, Nynorsk):

> Sivle-laget brukar ikkje informasjonskapslar til sporing, statistikk eller marknadsføring.
>
> Vi lagrar éin ting i nettlesaren din, og berre dersom du sjølv vel det:
>
> | Namn | Føremål | Lagringstid |
> |---|---|---|
> | `sivle-tema` | Hugsar fargetemaet og lys/mørk modus du har valt | 12 månader frå siste endring, eller til du vel «Tilbakestill til standard» |
>
> Når du spelar av ein video eller opnar kartet, hentar du innhald frå ein annan teneste (YouTube / OpenStreetMap). Det skjer berre når du klikkar, og vi fortel deg det før du gjer det.

EN version on `/en/cookies` with the same table.

**Click-to-load notice** (shown on video and map placeholders before first click):
- Video: "Ved å spele av hentar du innhald frå YouTube, som kan lagre informasjonskapslar." / "Playing this loads content from YouTube, which may store cookies."
- Map: "Kartet vert henta frå OpenStreetMap når du opnar det." / "The map is loaded from OpenStreetMap when you open it."

---

## 9. Keystatic content model

Storage: `github` mode in production, `local` in development. Locale folders per collection (`.../nn/*`, `.../en/*`) linked by `translationKey`.

### Collections
| Collection | Key fields |
|---|---|
| `verk` | title, translationKey, genre (dikt, forteljing, roman, vossa-stubbar, omsetjing), year, blurb (≤160), body (markdoc, line breaks kept), firstStanza, audio (file) + reader, featured, `inRotation` (eligible for Månadens dikt / Smakebit), excerpts (array of short passages for Smakebit) |
| `sitat` | text, source (relationship → verk), sourceLabel, `inRotation` |
| `media` | title, type (video, lyd, musikk), file or URL, poster + alt, duration, previewClip, related verk |
| `minnesmerke` | name, slug, type (fødestad, minnesmerke, grav, stad), shortText, body, lat, lng, address, image + alt + credit, beforeImage/afterImage (Før og no), featured, order |
| `tidslinje` | year, text, category, highlight (bool) |
| `artiklar` | title, date, category, excerpt, image + alt (required) + credit, body |
| `arrangement` | title, start, end, place, excerpt, image + alt, body |
| `opplegg` | title, trinn (select), description, goals, body, attachments (files), kahootUrl |
| `styret` | name, role (styret / valnemnd), photo + alt, order |
| `partnarar` | name, logo, url, order |
| `gamlaMarta` | issue, year, cover + alt, contents, pdf (optional) |

### Singletons
| Singleton | Fields |
|---|---|
| `innstillingar` | org name, address, e-mail, org.nr, responsible editor, social URLs, newsletter endpoint, membership form URL |
| `heim` (per locale) | newsBar items (static), jubilee badge toggle, "170 år" pill toggle + text, hero lead, monthlyImage + place + photographer + link, Oppdag card texts, school section texts, CTA texts |
| `skrivebordet` | image + alt, hotspots: array {x %, y %, label, title, body, image} |
| `medlemskap` | tiers array {name, price, featured, benefits[], ctaLabel}, footnote |
| `stott` | gift text, Grasrotandel text + org.nr, sponsor packages array |

### Rotation (Vekas sitat, Månadens dikt, Vekas video, Smakebit)
- Selected **at build time** deterministically: index = ISO week number (or month) modulo number of items with `inRotation = true`. Editors can override with a `pinned` field.
- A **scheduled rebuild** runs every Monday 03:00 (CI cron or host deploy hook) so the weekly/monthly items change without anyone editing.
- Smakebit initial item is build-time; "Ny smakebit" picks randomly client-side.

---

## 10. Internationalisation

- Astro i18n: `defaultLocale: "nn"`, `locales: ["nn","en"]`, `prefixDefaultLocale: false`. `<html lang="nn">` / `lang="en"`; `hreflang` alternates + `x-default`.
- Language links go to the equivalent page via `translationKey`; fallback = locale home.
- Dictionary `src/i18n/ui.ts` (excerpt):

| Key | nn | en |
|---|---|---|
| nav.perSivle | Per Sivle | Per Sivle |
| nav.works | Verka | Works |
| nav.memorials | Minnesmerke | Memorials |
| nav.news | Aktuelt | News |
| nav.schools | For skular | For schools |
| nav.society | Sivle-laget | About us |
| cta.join | Bli medlem | Join |
| search.placeholder | Søk i tekstane – til dømes «Tord Foleson» | Search the texts – e.g. «Tord Foleson» |
| theme.label | Fargetema | Colour theme |
| theme.klassisk | Klassisk | Classic |
| theme.natur | Natur | Nature |
| theme.poetisk | Poetisk | Poetic |
| theme.reset | Tilbakestill til standard | Reset to default |
| theme.resetDone | Visninga er tilbakestilt | Display reset to default |
| mode.toDark | Byt til mørk modus | Switch to dark mode |
| mode.toLight | Byt til lys modus | Switch to light mode |
| quote.eyebrow | Vekas sitat | Quote of the week |
| poem.eyebrow | Månadens dikt | Poem of the month |
| audio.listen | Høyr opplesing | Listen |
| snippet.new | Ny smakebit | New excerpt |

- Poem texts are always shown in the original; the EN site gives English metadata and, where available, a translation in a separate tab.

---

## 11. Technical constraints (phase 1)

| Feature | Implementation |
|---|---|
| Theme state | `localStorage` key `sivle-tema`, written only on user choice, 12-month expiry (§3.2). No cookies set by the site in phase 1. |
| Consent banner | None in phase 1 — only strictly necessary, user-requested storage. Third-party content (video, map) is click-to-load with a notice (§8.1). |
| Search | Pagefind post-build; `data-pagefind-ignore` on header, footer, newsbar. |
| Newsletter / membership forms | External provider / form backend; honeypot; no payment data on the site. |
| Map | Leaflet loaded on demand; OSM tile requests only after user clicks "Vis kart" (mention in Personvern). |
| Video | Self-hosted MP4 or privacy-enhanced embed (youtube-nocookie) behind a click-to-load poster. |
| Audio | Native `<audio controls preload="none">`. |
| Analytics | Cookieless or none. |
| Scheduled rebuild | Weekly cron for rotation + "Sist oppdatert". |
| Redirects | 301 map from old sivlelaget.no URLs. |

---

## 12. Deferred to phase 2 (do not build now)

| Item | Note for later |
|---|---|
| "Logg inn" and "eigen pult i lesesalen" | Requires user accounts → Astro SSR adapter on affected routes + auth provider. Keep header layout space-neutral so a "Logg inn" link can be added later. |
| Cookie banner / consent management | Needed if the site introduces analytics that store data in the browser, marketing pixels, or third-party scripts that load without a click. Then: a consent dialog meeting GDPR (equal "Godta" / "Avvis", no pre-ticked boxes, easy withdrawal from the footer). The theme entry `sivle-tema` stays outside consent as strictly necessary. |
| Theme storage on the server | Only if server rendering is introduced (e.g. with login): a first-party preference cookie can then replace `localStorage` inside `theme.ts`, so the server can render the right theme. |
| Member-only content | Depends on the login solution. |

---

## 13. Acceptance criteria

- All six palette × mode combinations pass WCAG 2.1 AA for text (≥ 4.5:1) and UI components (≥ 3:1). Test each with axe or similar.
- Changing palette or mode: no reload, no layout shift, no flash of the wrong theme on page load; the choice persists across pages, tabs and new visits.
- Storage: nothing is written before the user makes a choice (verify in DevTools → Application → Local Storage on a fresh profile); only changed settings are stored; entries with `savedAt` older than 12 months are removed on load; "Tilbakestill til standard" removes the entry and restores Klassisk + OS mode; with storage blocked, the switcher still works for the current page.
- No cookies are set by the site's own code (verify: DevTools → Application → Cookies is empty after using the whole site without playing video or opening the map).
- Zero hex colour values in `src/components/**` (grep `#[0-9a-fA-F]{3,6}\b` — only swatch component allowed).
- Theme switcher and mode toggle fully operable by keyboard and announced correctly by screen readers.
- Lighthouse ≥ 95 (mobile) on Heim, Biblioteket, one verk, one minnesmerke.
- JS on Heim < 20 kB gzipped excluding on-demand Pagefind, Leaflet and media.
- Every page usable with JavaScript disabled (Klassisk + OS mode, search via `/sok`, map list view, Skrivebordet list).
- Editors can change all home-page texts, images, rotation pools, places and toggles in Keystatic without code changes.

---

## 14. Visual reference

### 14.1 Sources (use together with this text)
| Source | What it shows | How to use it |
|---|---|---|
| Live prototype: https://claude.ai/artifact/PRPvHcZKzSJdwRfEE1WUQf (`sivlelaget-stilguide-visuell.html` in the package) | Palette overview of all six sets + complete home page; the theme switcher, mode toggle and "Tilbakestill til standard" work and are remembered as in §3.2 | **Reference implementation.** Its `<style>` blocks use exactly the tokens in §2.3 and can be split into Astro components 1:1 |
| `00-fargeoversikt.png` | The six token sets side by side (bg, alt, feature, accent, text, footer) with button, quote, link, feature surface and footer sample | Colour check |
| `01-toppmeny-fargeval.png` | News bar, header, open "Fargetema" popover | Header layout and switcher look |
| `framside-{klassisk,natur,poetisk}-{light,dark}.png` | Full home page, 1440 px wide, in each of the six combinations | Section order, spacing, card styling |
| `oversikt-6.png` | Top of the home page in all six combinations (3 × 2 grid) | Quick comparison |
| `09-bunntekst.png` | Footer | Footer layout |
| `mobil-klassisk-light.png` | 390 px wide (iPhone), top of page | Mobile header and hero |

If an image and this text disagree, **this text wins**. Content in the prototype (titles, dates, excerpts, middle timeline years) is sample content only.

### 14.2 Wireframes (desktop, 1200 px container)

**News bar + header**
```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ NYTT FRÅ LAGET  14.11 · [Artikkel] →  ·  Neste arrangement: …  ·  25 år …  · Tema │  surface-alt, 36px
├────────────────────────────────────────────────────────────────────────────────────┤
│ Sivle-laget (25 år)   Per Sivle▾ Verka▾ Minnesmerke▾ Aktuelt▾ For skular Sivle-laget▾│
│                                              [⌕] [☾] [●●●]  Nynorsk|English (Bli medlem)│  bg 92% + blur, 64px, sticky
└────────────────────────────────────────────────────────────────────────────────────┘
                                                   [●●●] opens:  ┌ FARGETEMA ─────────┐
                                                                 │ (●) Klassisk ▮▮▮   │
                                                                 │ ( ) Natur    ▮▮▮   │
                                                                 │ ( ) Poetisk  ▮▮▮   │
                                                                 │ ────────────────── │
                                                                 │ ↺ Tilbakestill til │
                                                                 │   standard         │
                                                                 └────────────────────┘
```

**Hero**
```
┌────────────────────────────────────────────────────────────────────────────────────┐
│  illus-sky background, sun disc (illus-sun), 3 mountain layers far/mid/near         │
│   ┌──────────────── glass card, max 34rem ───────┐                    ◯             │
│   │ (◯) DIKTAR · FORTELJAR · 1857–1904           │              /\    /\            │
│   │     [170 år sidan han vart fødd · 2027]      │        /\   /  \  /  \           │
│   │ Per Sivle                     (fs-hero)      │       /  \_/    \/    \          │
│   │ Les dikta og forteljingane hans, …           │  ____/                 \____     │
│   │ [ Søk i tekstane – til dømes «Tord Foleson» ](Søk)                              │
│   │ Utforsk dikta og livet hans →  Månadens dikt: … →                               │
│   └──────────────────────────────────────────────┘     (Bilete for [månad] · Foto …)│
└────────────────────────────────────────────────────────────────────────────────────┘
```

**Home page sections (order and grid)**
```
[ VEKAS SITAT ]              band surface-alt · centred italic quote in accent
[ Oppdag Per Sivle      → ]  4-col bento:
   ┌──────────┐┌────────┐┌────────┐┌────────┐
   │MÅNADENS  ││Liv og  ││Skrive- ││Biblio- │
   │DIKT      ││virke   ││bordet  ││teket   │
   │(feature, │├────────┤├────────┤└────────┘
   │ 2 rows)  ││VIDEO   ││SMAKEBIT│
   └──────────┘└────────┘└────────┘
[ Stader å besøkje      → ]  4 cards: Flåm · Stalheim · Voss · Oppheim (illustration top)
[ Livet på ei tidslinje → ]  horizontal line, 5 dots (first/last accent), year above event
[ FOR SKULAR ]               band surface-alt · text column 1fr | 3 opplegg cards 1.6fr
[ Aktuelt               → ]  2 post cards | "Neste i kalenderen" panel (3 events)
[ 4 stats ]                  top border, numbers in accent display font
[ Bli medlem | Nyheitsbrev ] feature card | surface card with e-mail form
[ FOOTER ]
```

**Footer**
```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ Sivle-laget                                               (Bli medlem) (Nyheitsbrev)│
│ Vi tek vare på og formidlar diktinga og livet til Per Sivle.                        │
├────────────────────────────────────────────────────────────────────────────────────┤
│ PER SIVLE   VERKA        MINNESMERKE  AKTUELT       FOR SKULAR      SIVLE-LAGET     │
│ Liv og virke Biblioteket Kart        Nyheiter og …  UnderVis med …  Om laget        │
│ …            …           …           …              …               …               │
├────────────────────────────────────────────────────────────────────────────────────┤
│ Følg oss Facebook Instagram YouTube                              Nynorsk | English  │
│ Sidekart Personvern Informasjonskapslar Tilgjenge Vilkår Opphavsrett   Til toppen ↑ │
│ Sist oppdatert … · Ansvarleg redaktør: … · Org.nr. 998320968 · post@sivlelaget.no   │
└────────────────────────────────────────────────────────────────────────────────────┘
```

**Mobile (< 1100 px)**: nav and language links move into the hamburger menu; header keeps logo, search, mode, palette dots, "Bli medlem", hamburger. Grids collapse 4 → 2 → 1 columns; timeline turns vertical below 700 px.

### 14.3 Lessons from building the prototype (apply in Astro)
- Keep component class names unique or rely on Astro's scoped styles. In the prototype a nav class `.dd` clashed with the calendar-date class and rendered the menu in the display font.
- The global rule `* { min-width: 0 }` makes flex items shrink. Items in horizontally scrolling rows (news bar, filter pills) need `flex: none`, or the text overlaps on mobile.
- The prototype loads fonts from the jsDelivr CDN for preview only. The production site must self-host them via Fontsource (§0).
- Nested `data-palette` / `data-mode` attributes work: the token selectors in §2.3 are attribute selectors, so a preview card can show another theme than the page. Use this for the swatches in the palette selector.
