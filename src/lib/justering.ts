/**
 * Text alignment from the editors («Midtstilt», «Høgrestilt», src/components/keystatic/Formatering.tsx).
 * The editor stores alignment on the text inside a paragraph, and splits it at line breaks. When everything in a
 * paragraph is aligned, the whole paragraph gets the class instead. Shared by Markdoc.astro and Poem.astro.
 */
import type { RenderableTreeNode, Tag } from '@markdoc/markdoc';

export const erTag = (n: RenderableTreeNode): n is Tag =>
  typeof n === 'object' && n !== null && !Array.isArray(n) && 'name' in n;

export const JUSTERING: Record<string, string | undefined> = { midtstilt: 'tekst-midt', hogrestilt: 'tekst-hogre' };

/** The alignment class for a paragraph's or heading's content, and the content without the alignment tags. */
export function justering(born: RenderableTreeNode[]): { klasse?: string; born: RenderableTreeNode[] } {
  const innhald = born.filter((n) => !(typeof n === 'string' && !n.trim()) && !(erTag(n) && n.name === 'br'));
  const forste = innhald[0];
  if (!forste || !erTag(forste) || !JUSTERING[forste.name]) return { born };
  const namn = forste.name;
  if (!innhald.every((n) => erTag(n) && n.name === namn)) return { born };
  const ut = born.flatMap((n) => (erTag(n) && n.name === namn ? n.children : [n]));
  // Both buttons pressed: the innermost one counts, as in the editor.
  const indre = justering(ut);
  return { klasse: indre.klasse ?? JUSTERING[namn], born: indre.born };
}
