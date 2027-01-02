/** Categories and periods of the timeline (Keystatic «Tidslinje», front page section, /per-sivle/tidslinje/). */
export const TIDSLINJEKATEGORIAR = [
  { value: 'liv', label: 'Liv og virke' },
  { value: 'utgjeving', label: 'Utgjevingar' },
  { value: 'samtid', label: 'Samtida' },
  { value: 'minne', label: 'Minne og ettermæle' },
  { value: 'kultur', label: 'Musikk og film' },
] as const;

/** Headings on the full page. `fraa` is the first year of the period; it lasts until the next one. */
export const PERIODAR = [
  { id: 'barndom-og-ungdom', namn: 'Barndom og ungdom', fraa: 0 },
  { id: 'dei-forste-dikta', namn: 'Dei første dikta', fraa: 1877 },
  { id: 'gjennombrotet', namn: 'Gjennombrotet og redaktørtida', fraa: 1887 },
  { id: 'nasjonalskalden', namn: 'Nasjonalskalden', fraa: 1894 },
  { id: 'ettermaelet', namn: 'Ettermælet', fraa: 1905 },
] as const;

export function periodeFor(ar: number) {
  return PERIODAR.findLast((p) => ar >= p.fraa) ?? PERIODAR[0];
}
