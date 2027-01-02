/**
 * Which addresses have a real page, and which menu links still get a temporary page (EKSEMPELTEKST). Used by
 * src/pages/[...side].astro, which makes the temporary pages, and by the overview in /admin/.
 */
import { alleLenkjer, type Lenkje } from '../site.config';
import { getSider } from './content';

export async function sideoversikt(): Promise<{ filsider: string[]; mellombelse: Lenkje[] }> {
  // Every static file in src/pages (dynamic routes with [..] are skipped) and every «Side» in Keystatic.
  // Derived automatically, so a new page in src/pages replaces its temporary page without editing this file.
  const filsider = Object.keys(import.meta.glob('/src/pages/**/*.astro'))
    .filter((f) => !f.includes('['))
    .map((f) => f.replace(/^\/src\/pages/, '').replace(/(index)?\.astro$/, ''))
    .map((f) => (f.endsWith('/') ? f : `${f}/`));
  const finst = new Set([...filsider, ...(await getSider()).map((s) => s.href)]);
  return { filsider, mellombelse: alleLenkjer().filter((l) => l.href.startsWith('/') && !finst.has(l.href)) };
}
