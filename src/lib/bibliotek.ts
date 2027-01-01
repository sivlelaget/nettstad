/**
 * Digital library (/dikt/): alphabetical index, theme pages and first-line index.
 *
 * Data model:
 *  - Themes are the Keystatic collection «tema» (src/content/tema/*.json).
 *  - A text points to its themes with the multi-relationship `tema` (one text, many themes).
 *  - «Dikt» and «Forteljingar» are built-in themes derived from `type`, not stored (novels count as stories).
 *  - Authors are the Keystatic collection «forfattarar». The library opens on Per Sivle (/dikt/); other authors
 *    have static pages (/dikt/forfattar/<forfattar>/), so the filter works without JavaScript.
 *    Authors without «Eige val i forfattarfilteret» share the filter «Andre forfattarar».
 *  - Poems in «Omtalar og minneord» are listed too, linked to their page there, so nothing is stored twice.
 *  - Translations (`original` set) are listed with their original, not as separate entries.
 */
import {
  forfattarnamn, getForfattarar, getOmtalar, getTekster, LANG_ATTR, PER_SIVLE, reader, TEKSTTYPE, UTGAVE,
  type RikTekst, type Teksttype,
} from './content';

/** A text in the library: from «Dikt og forteljingar», or a poem from «Omtalar og minneord». */
export interface Tekst {
  slug: string;
  title: string;
  href: string;
  lang: string;
  type: Teksttype;
  utgave: string;
  original: string | null;
  tema: readonly string[];
  strofer: string[][];
  forfattar: string;
  /** Value in the author filter: the author's slug, or ANDRE. */
  filter: string;
}

/** Filter values that are not authors (reserved addresses under /dikt/forfattar/). */
export const ANDRE = 'andre';
export const ALLE = 'alle';

/** All texts in the library, by every author. */
export async function getBibliotek(): Promise<Tekst[]> {
  const forfattarar = await getForfattarar();
  for (const f of forfattarar.filter((f) => f.slug === ANDRE || f.slug === ALLE)) {
    console.warn(`[bibliotek] Forfattaren «${f.namn}» har adressa «${f.slug}», som er reservert. Gje han ei anna adresse.`);
  }
  const eige = new Set(forfattarar.filter((f) => f.eigeFilter).map((f) => f.slug));
  const filter = (slug: string | null) => (slug && eige.has(slug) ? slug : ANDRE);

  const tekstar = (await getTekster()).map(async (t) => ({
    slug: t.slug,
    title: t.title,
    href: `/dikt/${t.slug}/`,
    lang: LANG_ATTR[t.language],
    type: t.type,
    utgave: t.utgave,
    original: t.original,
    tema: t.tema ?? [],
    strofer: t.strofer,
    forfattar: await forfattarnamn(t.forfattar),
    filter: filter(t.forfattar),
  }));
  const hyllest = (await getOmtalar())
    .filter((o) => o.type === 'dikt')
    .map((o) => ({
      // Prefixed, so it never matches the slug of a text (`original`).
      slug: `omtale:${o.slug}`,
      title: o.title,
      href: o.href,
      lang: 'nn',
      type: 'dikt' as const,
      utgave: '',
      original: null,
      tema: [],
      strofer: [],
      forfattar: o.namn,
      filter: filter(o.forfattar),
    }));
  return [...(await Promise.all(tekstar)), ...hyllest];
}

/** Texts for one filter value. */
export const filtrer = (alle: Tekst[], filter: string) => (filter === ALLE ? alle : alle.filter((t) => t.filter === filter));

/** Address of a library page. Per Sivle is the default and has the short addresses. */
export function bibliotekHref(filter: string, tema?: string): string {
  return `/dikt/${filter === PER_SIVLE ? '' : `forfattar/${filter}/`}${tema ? `tema/${tema}/` : ''}`;
}

export interface Forfattarval {
  slug: string;
  title: string;
}

/** The author filter: authors with texts, then «Andre forfattarar» and «Alle forfattarar». Per Sivle is always first. */
export async function getForfattarval(tekstar: Tekst[]): Promise<Forfattarval[]> {
  const brukt = new Set(tekstar.map((t) => t.filter));
  const namngjevne = (await getForfattarar()).filter((f) => brukt.has(f.slug) && f.slug !== ANDRE && f.slug !== ALLE);
  return [
    ...namngjevne.filter((f) => f.slug === PER_SIVLE),
    ...namngjevne.filter((f) => f.slug !== PER_SIVLE),
  ]
    .map((f): Forfattarval => ({ slug: f.slug, title: f.namn }))
    .concat(brukt.has(ANDRE) ? { slug: ANDRE, title: 'Andre forfattarar' } : [], { slug: ALLE, title: 'Alle forfattarar' });
}

/** Letters in the jump bar, in Norwegian order. «#» collects titles that start with a digit. */
export const ALFABET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ'];

/** Norwegian collation: æ, ø, å last, and «aa» sorts as «å» (as on the old library page). */
const sorterar = new Intl.Collator('nb', { numeric: true, sensitivity: 'base' });

/** Title without leading quotes and punctuation, used for sorting and the first letter. */
export function sorteringsform(tittel: string): string {
  return tittel.replace(/^[^\p{L}\p{N}]+/u, '');
}

export function sammenlikn(a: string, b: string): number {
  return sorterar.compare(sorteringsform(a), sorteringsform(b));
}

/** First letter for grouping. Foreign letters fall back to their base letter (É → E, Ä → Æ, Ö → Ø). */
export function forbokstav(tittel: string): string {
  const c = sorteringsform(tittel).charAt(0).toLocaleUpperCase('nb');
  if (!c || /\p{N}/u.test(c)) return '#';
  if (ALFABET.includes(c)) return c;
  if (c === 'Ä') return 'Æ';
  if (c === 'Ö') return 'Ø';
  const base = c.normalize('NFD').replace(/\p{M}/gu, '');
  return ALFABET.includes(base) ? base : '#';
}

/** One line in a library list. */
export interface Oppforing {
  tittel: string;
  href: string;
  lang: string;
  /** Small badge after the title, e.g. «Forteljing». */
  merke?: string;
  /** Badge for the version of the text, e.g. «Modernisert språk». */
  utgave?: string;
  /** Muted text after the title, e.g. the poem title on the first-line page. */
  merknad?: string;
  merknadLang?: string;
  /** Translations, shown as language badges after the title. */
  omsetjingar?: { href: string; kode: string; namn: string; lang: string }[];
}

export interface Bokstavgruppe {
  bokstav: string;
  id: string;
  oppforingar: Oppforing[];
}

/** Anchor id for a letter. Letters outside a–z get readable ids. */
export function bokstavId(bokstav: string): string {
  const ekstra: Record<string, string> = { '#': 'tal', Æ: 'ae', Ø: 'oe', Å: 'aa' };
  return `bokstav-${ekstra[bokstav] ?? bokstav.toLowerCase()}`;
}

export function grupper(oppforingar: Oppforing[]): Bokstavgruppe[] {
  const sorterte = [...oppforingar].sort((a, b) => sammenlikn(a.tittel, b.tittel));
  return ALFABET.map((bokstav) => ({
    bokstav,
    id: bokstavId(bokstav),
    oppforingar: sorterte.filter((o) => forbokstav(o.tittel) === bokstav),
  })).filter((g) => g.oppforingar.length > 0);
}

const SPRAAKKODE: Record<string, { kode: string; namn: string }> = {
  en: { kode: 'EN', namn: 'engelsk' },
  de: { kode: 'DE', namn: 'tysk' },
  zh: { kode: 'ZH', namn: 'kinesisk' },
  uk: { kode: 'UK', namn: 'ukrainsk' },
};

/** Index entries for texts. Translations are attached to their original. `visForfattar` names everyone but Per Sivle. */
export function tilOppforingar(tekstar: Tekst[], alle: Tekst[], visForfattar = false): Oppforing[] {
  const finst = new Set(alle.map((t) => t.slug));
  return tekstar
    .filter((t) => !(t.original && finst.has(t.original)))
    .map((t) => ({
      tittel: t.title,
      href: t.href,
      lang: t.lang,
      merke: t.type !== 'dikt' ? TEKSTTYPE[t.type] : undefined,
      utgave: UTGAVE[t.utgave],
      merknad: visForfattar && t.filter !== PER_SIVLE ? t.forfattar : undefined,
      omsetjingar: alle
        .filter((o) => o.original === t.slug)
        .map((o) => {
          const { lang } = o;
          const s = SPRAAKKODE[lang] ?? { kode: lang.toUpperCase(), namn: lang };
          return { href: o.href, kode: s.kode, namn: `${s.namn} omsetjing`, lang };
        }),
    }));
}

export interface Tema {
  slug: string;
  title: string;
  titleEn?: string;
  beskriving?: RikTekst;
  /** Texts in the theme (translations included; tilOppforingar groups them). */
  tekstar: Tekst[];
  /** Built-in theme derived from `type`. */
  innebygd?: boolean;
}

/** All themes with their texts among `alle`: the built-in Dikt/Forteljingar first, then the collection in editor order. */
export async function getTema(alle: Tekst[]): Promise<Tema[]> {
  const rader = await reader.collections.tema.all();
  const lagra = rader
    .map(({ slug, entry }) => ({
      slug,
      title: entry.title,
      titleEn: entry.titleEn || undefined,
      beskriving: entry.beskriving,
      rekkefolge: entry.rekkefolge ?? Number.MAX_SAFE_INTEGER,
      tekstar: alle.filter((t) => t.tema.includes(slug)),
    }))
    .sort((a, b) => a.rekkefolge - b.rekkefolge || sammenlikn(a.title, b.title))
    .map(({ rekkefolge: _, ...t }) => t);

  const innebygde: Tema[] = [
    { slug: 'dikt', title: 'Dikt', titleEn: 'Poems', tekstar: alle.filter((t) => t.type === 'dikt'), innebygd: true },
    {
      slug: 'forteljingar',
      title: 'Forteljingar',
      titleEn: 'Stories',
      tekstar: alle.filter((t) => t.type === 'fortelling' || t.type === 'roman'),
      innebygd: true,
    },
  ];
  // A stored theme with a reserved slug would get the same address: the built-in one wins, with a warning.
  const reservert = new Set(innebygde.map((t) => t.slug));
  for (const t of lagra.filter((t) => reservert.has(t.slug))) {
    console.warn(`[bibliotek] Temaet «${t.title}» har adressa «${t.slug}», som er reservert. Gje det ei anna adresse.`);
  }
  return [...innebygde, ...lagra.filter((t) => !reservert.has(t.slug))];
}

/** Number of index entries in a theme (translations count with their original). */
export function talOppforingar(tema: Tema, alle: Tekst[]): number {
  return tilOppforingar(tema.tekstar, alle).length;
}

/** First-line index: poems only (stories start with prose), translations left out. */
export function forsteLinjer(alle: Tekst[]): Oppforing[] {
  return alle
    .filter((t) => t.type === 'dikt' && !t.original)
    .map((t) => ({ t, linje: (t.strofer[0]?.[0] ?? '').trim().replace(/[,;:–-]+$/, '') }))
    .filter(({ linje }) => linje)
    .map(({ t, linje }) => ({
      tittel: linje,
      href: t.href,
      lang: t.lang,
      utgave: UTGAVE[t.utgave],
      merknad: `«${t.title}»`,
      merknadLang: t.lang,
    }));
}
