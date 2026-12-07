/**
 * Theme switcher logic (style guide §3.2). All use of localStorage goes through this file.
 *
 * - One key: `sivle-tema` = { palette?, mode?, savedAt } (see src/lib/tema.ts).
 * - Only what the visitor actually changed is stored. The default (Klassisk + OS mode) is never stored.
 * - Entries older than 12 months are deleted on load (also done by the script in <head>).
 * - Blocked storage (private mode etc.) only means «not remembered», never a broken page.
 */

import { erPalette, STANDARD_PALETTE, TEMA_MAKS_ALDER, TEMA_NOKKEL, type Palette } from '../lib/tema';

export type { Palette };
export type Mode = 'light' | 'dark';
type Stored = { palette?: Palette; mode?: Mode; savedAt: string };

const KEY = TEMA_NOKKEL;
const MAX_AGE = TEMA_MAKS_ALDER;
const root = document.documentElement;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getStored(): Stored | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!t || typeof t !== 'object' || !t.savedAt) return null;
    if (Date.now() - new Date(t.savedAt).getTime() > MAX_AGE) {
      localStorage.removeItem(KEY);
      return null;
    }
    const out: Stored = { savedAt: t.savedAt };
    if (erPalette(t.palette)) out.palette = t.palette;
    if (t.mode === 'light' || t.mode === 'dark') out.mode = t.mode;
    return out.palette || out.mode ? out : null;
  } catch {
    return null;
  }
}

export function hasStored(): boolean {
  return getStored() !== null;
}

function write(patch: Partial<Omit<Stored, 'savedAt'>>): void {
  const next: Partial<Stored> = { ...(getStored() ?? {}), ...patch };
  delete next.savedAt;
  if (next.palette === STANDARD_PALETTE) delete next.palette; // the default is not stored
  try {
    if (!next.palette && !next.mode) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ ...next, savedAt: today() }));
  } catch {
    /* storage blocked: the choice applies to this page only */
  }
}

function osMode(): Mode {
  return darkQuery.matches ? 'dark' : 'light';
}

function updateThemeColor(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--color-bg').trim();
}

export function setPalette(p: Palette): void {
  root.dataset.palette = p;
  write({ palette: p });
  updateThemeColor();
}

export function setMode(m: Mode): void {
  root.dataset.mode = m;
  write({ mode: m });
  updateThemeColor();
}

export function reset(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to delete */
  }
  root.dataset.palette = STANDARD_PALETTE;
  root.dataset.mode = osMode();
  updateThemeColor();
}

/** Follow the OS light/dark setting as long as the visitor has not chosen a mode. */
export function followSystem(onChange: () => void): void {
  darkQuery.addEventListener('change', () => {
    if (!getStored()?.mode) {
      root.dataset.mode = osMode();
      updateThemeColor();
      onChange();
    }
  });
}

export function currentPalette(): Palette {
  const p = root.dataset.palette;
  return erPalette(p) ? p : STANDARD_PALETTE;
}

export function currentMode(): Mode {
  return root.dataset.mode === 'dark' ? 'dark' : 'light';
}

updateThemeColor();
