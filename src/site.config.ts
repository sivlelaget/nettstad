/**
 * Felles innstillinger for nettstedet. Endre navn, meny og standardspråk her,
 * ikke rundt om i malene. Grensesnittet er på nynorsk (stilguiden v2.2).
 *
 * Menyen følgjer stilguiden §6.2 (toppmeny med nedtrekk) og §6.4 (bunntekst med seks kolonnar).
 * Lenkjer til sider som ikkje finst enno, får ei mellombels side (src/pages/[...side].astro).
 * Når ei side vert laga, trengst ingen endring her.
 */
/** label: nynorsk, en: engelsk (framlegg, stilguiden §10 for hovudpunkta). */
export type Lenkje = { label: string; en?: string; href: string };
export type Menygruppe = {
  id: string;
  label: string;
  en?: string;
  /** Direkte lenkje i toppmenyen (utan nedtrekk), til dømes «For skular». */
  href?: string;
  /** false: ikkje i toppmenyen på store skjermar (men i hamburgarmenyen, bunnteksten og sidekartet). */
  iToppmeny?: boolean;
  lenkjer: Lenkje[];
};

const meny: Menygruppe[] = [
  {
    id: 'per-sivle',
    label: 'Per Sivle', en: 'Per Sivle',
    lenkjer: [
      { label: 'Liv og virke', en: 'Life and work', href: '/per-sivle/liv-og-virke/' },
      { label: 'Tidslinje', en: 'Timeline', href: '/per-sivle/tidslinje/' },
      { label: 'Skrivebordet', en: 'The writing desk', href: '/per-sivle/skrivebordet/' },
      { label: 'Omtalar og minneord', en: 'Reviews and obituaries', href: '/per-sivle/omtalar/' },
    ],
  },
  {
    id: 'bibliotek',
    label: 'Bibliotek', en: 'Library',
    lenkjer: [
      { label: 'Bibliografi', en: 'Bibliography', href: '/utgivelser/' },
      { label: 'Digitalt Bibliotek', en: 'Digital library', href: '/dikt/' },
      { label: 'Sitat', en: 'Quotes', href: '/bibliotek/sitat/' },
      { label: 'Musikk', en: 'Music', href: '/bibliotek/musikk/' },
      { label: 'Lydklipp', en: 'Audio clips', href: '/bibliotek/lydklipp/' },
      { label: 'Film & Video', en: 'Film & video', href: '/bibliotek/film-og-video/' },
      { label: 'Bilete', en: 'Pictures', href: '/bibliotek/bilete/' },
      { label: 'Andre referansar', en: 'Other references', href: '/bibliotek/andre-referansar/' },
    ],
  },
  {
    id: 'minnesmerke',
    label: 'Minnesmerke', en: 'Memorials',
    lenkjer: [
      { label: 'Kart', en: 'Map', href: '/minnesmerke/' },
      { label: 'Alle minnesmerka', en: 'All memorials', href: '/minnesmerke/alle/' },
      { label: 'Før og no', en: 'Then and now', href: '/minnesmerke/for-og-no/' },
    ],
  },
  {
    id: 'aktuelt',
    // Ligg i sidefana på heroen i staden for i toppmenyen (SideFane.astro).
    iToppmeny: false,
    label: 'Aktuelt', en: 'News',
    lenkjer: [
      { label: 'Nyheiter og artiklar', en: 'News and articles', href: '/artikler/' },
      { label: 'Aktivitetskalender', en: 'Events calendar', href: '/aktuelt/kalender/' },
      { label: 'Månadens dikt', en: 'Poem of the month', href: '/aktuelt/manadens-dikt/' },
      { label: 'Gamla-Marta', en: 'Gamla-Marta', href: '/aktuelt/gamla-marta/' },
    ],
  },
  {
    id: 'for-skular',
    label: 'For skular', en: 'For schools',
    href: '/for-skular/',
    lenkjer: [
      { label: 'UnderVis med Per Sivle', en: 'UnderVis with Per Sivle', href: '/for-skular/' },
      { label: 'Opplegg', en: 'Teaching plans', href: '/for-skular/opplegg/' },
      { label: 'Kahoot og quiz', en: 'Kahoot and quizzes', href: '/for-skular/kahoot-og-quiz/' },
    ],
  },
  {
    id: 'sivle-laget',
    label: 'Sivle-laget', en: 'About us',
    lenkjer: [
      { label: 'Om laget', en: 'About the society', href: '/om/' },
      { label: 'Styret og valnemnd', en: 'Board and nomination committee', href: '/sivle-laget/styret/' },
      { label: 'Bli medlem', en: 'Join', href: '/bli-medlem/' },
      { label: 'Gje gåve og Grasrotandel', en: 'Donate and Grasrotandel', href: '/stott-oss/' },
      { label: 'Kontakt', en: 'Contact', href: '/sivle-laget/kontakt/' },
    ],
  },
];

/** Juridisk rad i bunnteksten (stilguiden §6.4). */
const juridisk: Lenkje[] = [
  { label: 'Sidekart', en: 'Sitemap', href: '/sidekart/' },
  { label: 'Personvern', en: 'Privacy', href: '/personvern/' },
  { label: 'Informasjonskapslar', en: 'Cookies', href: '/informasjonskapslar/' },
  { label: 'Tilgjenge', en: 'Accessibility', href: '/tilgjenge/' },
  { label: 'Vilkår', en: 'Terms', href: '/vilkar/' },
  { label: 'Opphavsrett', en: 'Copyright', href: '/opphavsrett/' },
];

export const site = {
  name: 'Sivle-laget',
  description: 'Vi tek vare på og formidlar diktinga og livet til Per Sivle.',
  /** Standardspråk for sidene. Hver artikkel og tekst overstyrer dette. */
  lang: 'nn' as 'nb' | 'nn',
  meny,
  juridisk,
  /** Ekstra sider som ikkje står i menyen, men som andre lenkjer peikar til. */
  andreSider: [
    { label: 'Sivle-laget 25 år', en: 'Sivle-laget 25 years', href: '/jubileum/' },
    { label: 'Familie og omgangskrets', en: 'Family and circle', href: '/per-sivle/familie-og-omgangskrets/' },
    { label: 'Dikta: topp 10', en: 'Poems: top 10', href: '/dikt/topp-10/' },
    { label: 'Dikta: topp 20', en: 'Poems: top 20', href: '/dikt/topp-20/' },
    { label: 'Quiz: tidslinje – forfattarskap', en: 'Quiz: timeline – works', href: '/quiz/tidslinje-forfattarskap/' },
    { label: 'Quiz: tidslinje – liv og virke', en: 'Quiz: timeline – life and work', href: '/quiz/tidslinje-liv-og-virke/' },
    { label: 'Quiz: utgjeving vs. tekstar', en: 'Quiz: publications vs. texts', href: '/quiz/utgjeving-og-tekstar/' },
    { label: 'Vedtekter', en: 'Statutes', href: '/sivle-laget/vedtekter/' },
    { label: 'Historia til laget', en: 'History of the society', href: '/sivle-laget/historia/' },
    { label: 'Arbeidsprogram', en: 'Work programme', href: '/sivle-laget/arbeidsprogram/' },
    { label: 'Medlemsfordelar', en: 'Member benefits', href: '/sivle-laget/medlemsfordelar/' },
    { label: 'Presentasjonar', en: 'Presentations', href: '/sivle-laget/presentasjonar/' },
    { label: 'Følg med på laget', en: 'Follow the society', href: '/nyheitsbrev/' },
  ] as Lenkje[],
  bliMedlem: { label: 'Bli medlem', en: 'Join', href: '/bli-medlem/' } as Lenkje,
};

/** Alle lenkjer i menyen, bunnteksten og andre stader, utan duplikat. */
export function alleLenkjer(): Lenkje[] {
  const alle = [...site.meny.flatMap((g) => g.lenkjer), ...site.juridisk, ...site.andreSider];
  return [...new Map(alle.map((l) => [l.href, l])).values()];
}

/** Menygruppa som er aktiv for ei adresse (lengste treff vinn). */
export function aktivGruppe(pathname: string): string | undefined {
  const p = pathname.endsWith('/') ? pathname : `${pathname}/`;
  let best: { id: string; len: number } | undefined;
  for (const g of site.meny) {
    for (const l of [...g.lenkjer, ...(g.href ? [{ href: g.href }] : [])]) {
      if (p === l.href || p.startsWith(l.href)) {
        if (!best || l.href.length > best.len) best = { id: g.id, len: l.href.length };
      }
    }
  }
  return best?.id;
}

/** Label of a menu group in the given language (English falls back to Nynorsk). */
export function gruppePaa(g: Menygruppe, locale: 'nn' | 'en'): string {
  return locale === 'en' ? (g.en ?? g.label) : g.label;
}

/** The menu group a link belongs to (used by the temporary pages for breadcrumbs and neighbours). */
export function gruppeFor(href: string): Menygruppe | undefined {
  return site.meny.find((g) => g.lenkjer.some((l) => l.href === href));
}

/** Etikett og adresse for eit menypunkt på eit gitt språk. */
export function lenkjePaa(l: { label: string; en?: string; href: string }, locale: 'nn' | 'en') {
  const href = locale === 'en' && l.href.startsWith('/') ? `/en${l.href}` : l.href;
  return { label: locale === 'en' ? (l.en ?? l.label) : l.label, href };
}
