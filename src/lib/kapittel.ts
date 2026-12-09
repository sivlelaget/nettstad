/**
 * Chapters on pages: anchors for h2 headings and the table of contents built from them.
 * Shared by Markdoc.astro (ids on the headings) and SideInnhald.astro (the list), so both always agree.
 */
import type { RenderableTreeNode, Tag } from '@markdoc/markdoc';

const isTag = (n: RenderableTreeNode): n is Tag =>
  typeof n === 'object' && n !== null && !Array.isArray(n) && 'name' in n;

/** Plain text of a node and its children. */
export function tekstAv(n: RenderableTreeNode | RenderableTreeNode[]): string {
  if (Array.isArray(n)) return n.map(tekstAv).join('');
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  return isTag(n) ? tekstAv(n.children) : '';
}

/** Anchor for a heading: «Den traumatiske fødselen» → «den-traumatiske-fodselen». */
export function anker(tekst: string): string {
  return tekst
    .toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** The h2 headings of a render tree, in order, as {tittel, id}. */
export function kapittel(tre: RenderableTreeNode[]): { tittel: string; id: string }[] {
  return tre.filter((n): n is Tag => isTag(n) && n.name === 'h2').map((h) => {
    const tittel = tekstAv(h.children).trim();
    return { tittel, id: anker(tittel) };
  }).filter((k) => k.id);
}
