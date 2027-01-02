/**
 * Share links for articles, poems and stories (Deling.astro). Ordinary links: no scripts, buttons or counters
 * from the platforms, so nothing is sent to them before the visitor clicks.
 *
 * Every shared address says which channel it was shared in (`utm_source`), so visits can be counted per
 * channel. Nothing about the person who shares. The values are also used by the visitor statistics
 * (admin dashboard): do not rename one without changing it there too.
 */
export const KANALAR = ['facebook', 'epost', 'instagram', 'kopi', 'delemeny'] as const;
export type Kanal = (typeof KANALAR)[number];

/** The address with the channel it is shared in. Canonical and og:url stay without it. */
export function delingsadresse(url: string, kanal: Kanal): string {
  const u = new URL(url);
  u.searchParams.set('utm_source', kanal);
  return u.href;
}

export const facebookHref = (url: string) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(delingsadresse(url, 'facebook'))}`;

/** Opens the visitor's own mail program with subject and text filled in. Line breaks are CRLF (RFC 6068). */
export const epostHref = (url: string, emne: string, tekst: string) =>
  `mailto:?subject=${encodeURIComponent(emne)}&body=${encodeURIComponent(`${tekst}\r\n\r\n${delingsadresse(url, 'epost')}\r\n`)}`;
