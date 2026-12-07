/**
 * Temavelger (stilguiden §3.2). All bruk av localStorage går gjennom denne fila.
 *
 * - Én nøkkel: `sivle-tema` = { palette?, mode?, savedAt }.
 * - Bare det brukeren faktisk har endret, lagres. Standard (Klassisk + systemets modus) lagres aldri.
 * - Oppføringer eldre enn 12 månader slettes ved lasting (gjøres også i skriptet i <head>).
 * - Blokkert lagring (privat modus o.l.) betyr bare «ikke husket», aldri en ødelagt side.
 */

export type Palette = 'klassisk' | 'natur' | 'poetisk' | 'poetisk2';
export type Mode = 'light' | 'dark';
type Stored = { palette?: Palette; mode?: Mode; savedAt: string };

const KEY = 'sivle-tema';
const MAX_AGE = 365 * 864e5;
const PALETTES: Palette[] = ['klassisk', 'natur', 'poetisk', 'poetisk2'];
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
    if (PALETTES.includes(t.palette)) out.palette = t.palette;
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
  if (next.palette === 'klassisk') delete next.palette; // standard lagres ikke
  try {
    if (!next.palette && !next.mode) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ ...next, savedAt: today() }));
  } catch {
    /* lagring blokkert: valget gjelder bare denne siden */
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
    /* ingenting å slette */
  }
  root.dataset.palette = 'klassisk';
  root.dataset.mode = osMode();
  updateThemeColor();
}

/** Følg systemets lys/mørk så lenge brukeren ikke har valgt modus selv. */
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
  const p = root.dataset.palette as Palette;
  return PALETTES.includes(p) ? p : 'klassisk';
}

export function currentMode(): Mode {
  return root.dataset.mode === 'dark' ? 'dark' : 'light';
}

updateThemeColor();
