/**
 * Interface dictionary (style guide §10). Nynorsk is the default; English under /en/.
 * The keys from style guide §10 are verbatim. The other English texts are suggestions and should be
 * proofread before the English version launches.
 *
 * Content (articles, poems, pages) is not translated here. English pages without content show a message
 * and a link to the Norwegian page.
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
    'search.open': 'Opne søk',
    'search.heading': 'Kva er du nysgjerrig på i dag?',
    'search.hint': 'Søk i tekstane, i historia eller etter personar',
    'search.examples': 'Til dømes «Tord Foleson», «Askov» eller «Wenche Sivle»',
    'search.quick': 'Mykje søkt',
    'bell.label': 'Nytt på nettstaden',
    'bell.heading': 'Nytt frå laget',
    'bell.count': 'nye, ulesne',
    'bell.article': 'Artikkel',
    'bell.event': 'Aktivitet',
    'bell.page': 'Side',
    'bell.publication': 'Utgiving',
    'bell.poem': 'Dikt',
    'bell.story': 'Forteljing',
    'bell.unread': 'Ulesen',
    'bell.sinceLast': 'Nytt sidan sist',
    'bell.latest': 'Siste frå laget',
    'bell.nothingNew': 'Ingenting nytt sidan sist du var innom.',
    'bell.empty': 'Ingenting nytt enno.',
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
    'bilete.foto': 'Foto',
    // The user's own wording (Bokmål, shown with lang="nb" in the hero).
    'hero.loyve': 'gjengitt med tillatelse',
    'hero.forrige': 'Førre bilete',
    'hero.neste': 'Neste bilete',
    'hero.pause': 'Stopp biletvekslinga',
    'hero.spel': 'Start biletvekslinga',
    'hero.skjulSitat': 'Skjul sitatet',
    'hero.visSitat': 'Vis sitatet',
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
    'search.open': 'Open search',
    'search.heading': 'What are you curious about today?',
    'search.hint': 'Search the texts, the history or for people',
    'search.examples': 'For example «Tord Foleson», «Askov» or «Wenche Sivle»',
    'search.quick': 'Popular searches',
    'bell.label': 'New on the site',
    'bell.heading': 'News from the society',
    'bell.count': 'new, unread',
    'bell.article': 'Article',
    'bell.event': 'Event',
    'bell.page': 'Page',
    'bell.publication': 'Publication',
    'bell.poem': 'Poem',
    'bell.story': 'Story',
    'bell.unread': 'Unread',
    'bell.sinceLast': 'New since your last visit',
    'bell.latest': 'Latest from the society',
    'bell.nothingNew': 'Nothing new since your last visit.',
    'bell.empty': 'Nothing new yet.',
    'nav.main': 'Main menu',
    'nav.mobile': 'Main menu (mobile)',
    'nav.footer': 'Footer menu',
    'nav.legal': 'Legal information',
    'nav.lang': 'Language',
    'menu.open': 'Menu',
    'menu.close': 'Close menu',
    'news.label': 'News bar',
    'news.eyebrow': 'News',
    'cta.join': 'Join us',
    'cta.newsletter': 'Newsletter',
    'footer.tagline': 'We preserve and share the writing and life of Per Sivle.',
    'footer.follow': 'Follow us',
    'footer.top': 'Back to top ↑',
    'footer.updated': 'Last updated',
    'footer.editor': 'Editor',
    'footer.orgnr': 'Org. no.',
    'theme.label': 'Colour theme',
    'bilete.foto': 'Photo',
    'hero.loyve': 'used with permission',
    'hero.forrige': 'Previous image',
    'hero.neste': 'Next image',
    'hero.pause': 'Pause the image rotation',
    'hero.spel': 'Start the image rotation',
    'hero.skjulSitat': 'Hide the quote',
    'hero.visSitat': 'Show the quote',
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

/** Language from the address: /en/… is English, everything else Nynorsk. */
export function localeFromUrl(url: URL): Locale {
  return url.pathname === '/en' || url.pathname.startsWith('/en/') ? 'en' : 'nn';
}

/** Address of the same page in another language (the path is the same; only the /en prefix differs). */
export function localizedPath(path: string, locale: Locale): string {
  const utan = path.replace(/^\/en(?=\/|$)/, '') || '/';
  return locale === 'en' ? (utan === '/' ? '/en/' : `/en${utan}`) : utan;
}
