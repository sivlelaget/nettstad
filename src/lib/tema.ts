/**
 * The colour themes (palettes) and the storage settings for the theme switcher, in one place.
 *
 * Used by:
 *  - src/layouts/Base.astro: the inline script in <head> (passed in with define:vars), which applies
 *    a stored choice before the page is painted
 *  - src/scripts/theme.ts: reading and writing the visitor's choice
 *  - src/components/ThemeSwitcher.astro and src/pages/stilguide.astro: the list of themes
 *
 * A new theme also needs tokens in src/styles/tokens.css and a name «theme.<id>» in src/i18n/ui.ts.
 */
export const PALETTES = ['klassisk', 'natur', 'poetisk', 'poetisk2'] as const;
export type Palette = (typeof PALETTES)[number];

/** Default theme. Never stored: without a stored choice the visitor gets this plus the OS light/dark mode. */
export const STANDARD_PALETTE: Palette = 'klassisk';

/** The only localStorage key the site uses (style guide §3.2). */
export const TEMA_NOKKEL = 'sivle-tema';

/** A stored choice older than this (12 months, in milliseconds) is deleted on load. */
export const TEMA_MAKS_ALDER = 365 * 864e5;

export const erPalette = (p: unknown): p is Palette => PALETTES.includes(p as Palette);

/**
 * The bell in the header (Varsel.astro): what the visitor has already seen, as a list of ids.
 * Written only after the visitor opens the bell (an active choice), never on an ordinary page view.
 */
export const VARSEL_NOKKEL = 'sivle-sett';
/** A stored list older than this is deleted, the same as the theme choice. */
export const VARSEL_MAKS_ALDER = TEMA_MAKS_ALDER;
