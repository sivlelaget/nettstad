/**
 * Ordbok for grensesnittet (stilguiden §10). Nynorsk er standard; engelsk under /en/.
 * Nøklane frå stilguiden §10 er ordrette. Resten av dei engelske tekstane er framlegg og bør lesast
 * gjennom før den engelske versjonen vert lansert.
 *
 * Innhald (artiklar, dikt, sider) vert ikkje omsett her. Engelske sider utan innhald viser ei melding
 * og lenkje til den norske sida.
 */
export const LOCALES = ['nn', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'nn';

const ui = {
  nn: {
    'lang.name': 'Nynorsk',
    'skip': 'Hopp til innhaldet',
    'home.aria': 'til framsida',
    'search.label': 'Søk i heile nettstaden',
    'search.short': 'Søk',
    'search.placeholder': 'Søk i tekstane – til dømes «Tord Foleson»',
    'search.region': 'Søk i toppmenyen',
    'nav.main': 'Hovudmeny',
    'nav.mobile': 'Hovudmeny (mobil)',
    'nav.footer': 'Bunnmeny',
    'nav.legal': 'Juridisk informasjon',
    'nav.lang': 'Språk',
    'menu.open': 'Meny',
    'menu.close': 'Lukk menyen',
    'news.label': 'Nyheitslinje',
    'news.eyebrow': 'Nytt frå laget',
    'cta.join': 'Bli medlem',
    'cta.newsletter': 'Nyheitsbrev',
    'footer.tagline': 'Vi tek vare på og formidlar diktinga og livet til Per Sivle.',
    'footer.follow': 'Følg oss',
    'footer.top': 'Til toppen ↑',
    'footer.updated': 'Sist oppdatert',
    'footer.editor': 'Ansvarleg redaktør',
    'footer.orgnr': 'Org.nr.',
    'theme.label': 'Fargetema',
    'theme.klassisk': 'Klassisk',
    'theme.natur': 'Natur',
    'theme.poetisk': 'Poetisk',
    'theme.poetisk2': 'Poetisk 2',
    'theme.reset': 'Tilbakestill til standard',
    'theme.resetDone': 'Visninga er tilbakestilt',
    'mode.toDark': 'Byt til mørk modus',
    'mode.toLight': 'Byt til lys modus',
    'quote.eyebrow': 'Vekas sitat',
    'poem.eyebrow': 'Månadens dikt',
    'audio.listen': 'Høyr opplesing',
    'snippet.new': 'Ny smakebit',
    'stub.lede': 'Denne sida er under arbeid.',
    'stub.body': 'EKSEMPELTEKST. Innhaldet på sida kjem seinare.',
    'stub.others': 'Andre sider under',
    'en.missing': '',
    'en.readNn': '',
  },
  en: {
    'lang.name': 'English',
    'skip': 'Skip to content',
    'home.aria': 'to the front page',
    'search.label': 'Search the whole site',
    'search.short': 'Search',
    'search.placeholder': 'Search the texts – e.g. «Tord Foleson»',
    'search.region': 'Search in the header',
    'nav.main': 'Main menu',
    'nav.mobile': 'Main menu (mobile)',
    'nav.footer': 'Footer menu',
    'nav.legal': 'Legal information',
    'nav.lang': 'Language',
    'menu.open': 'Menu',
    'menu.close': 'Close menu',
    'news.label': 'News bar',
    'news.eyebrow': 'News',
    'cta.join': 'Join',
    'cta.newsletter': 'Newsletter',
    'footer.tagline': 'We preserve and share the writing and life of Per Sivle.',
    'footer.follow': 'Follow us',
    'footer.top': 'Back to top ↑',
    'footer.updated': 'Last updated',
    'footer.editor': 'Editor',
    'footer.orgnr': 'Org. no.',
    'theme.label': 'Colour theme',
    'theme.klassisk': 'Classic',
    'theme.natur': 'Nature',
    'theme.poetisk': 'Poetic',
    'theme.poetisk2': 'Poetic 2',
    'theme.reset': 'Reset to default',
    'theme.resetDone': 'Display reset to default',
    'mode.toDark': 'Switch to dark mode',
    'mode.toLight': 'Switch to light mode',
    'quote.eyebrow': 'Quote of the week',
    'poem.eyebrow': 'Poem of the month',
    'audio.listen': 'Listen',
    'snippet.new': 'New excerpt',
    'stub.lede': 'This page is being prepared.',
    'stub.body': 'The content will be added later.',
    'stub.others': 'Other pages under',
    'en.missing': 'This page is not yet available in English.',
    'en.readNn': 'Read the Norwegian page',
  },
} as const;

export type UiKey = keyof (typeof ui)['nn'];

export function t(locale: Locale, key: UiKey): string {
  return ui[locale][key] || ui.nn[key];
}

/** Språket ut frå adressa: /en/… er engelsk, alt anna nynorsk. */
export function localeFromUrl(url: URL): Locale {
  return url.pathname === '/en' || url.pathname.startsWith('/en/') ? 'en' : 'nn';
}

/** Adresse for same side på eit anna språk (utan omsetjing: framsida for språket). */
export function localizedPath(path: string, locale: Locale): string {
  const utan = path.replace(/^\/en(?=\/|$)/, '') || '/';
  return locale === 'en' ? (utan === '/' ? '/en/' : `/en${utan}`) : utan;
}
