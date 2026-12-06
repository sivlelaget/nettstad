/**
 * Felles innstillinger for nettstedet. Endre navn, meny og standardspråk her,
 * ikke rundt om i malene. Grensesnittet er på nynorsk (stilguiden v2.2).
 */
export const site = {
  name: 'Sivle-laget',
  description: 'Vi tek vare på og formidlar diktinga og livet til Per Sivle.',
  /** Standardspråk for sidene. Hver artikkel og tekst overstyrer dette. */
  lang: 'nn' as 'nb' | 'nn',
  nav: [
    { id: 'artikler', href: '/artikler/', label: 'Artiklar' },
    { id: 'dikt', href: '/dikt/', label: 'Dikt og forteljingar' },
    { id: 'utgivelser', href: '/utgivelser/', label: 'Utgjevingar' },
    { id: 'om', href: '/om/', label: 'Om laget' },
  ],
  /**
   * Herobiletet på framsida. Vert flytta til Keystatic når «månadens bilete» vert bygd.
   * stad.tekst: vist nedst til høgre på biletet. stad.lang: språket teksten er skriven på.
   * stad.en: engelsk utgåve, til den engelske versjonen (stilguiden §10). Tom til han finst.
   */
  hero: {
    alt: 'Utsikt over Nærøydalen',
    stad: {
      tekst: 'Utsikten mot Nærøydalen fra Stalheim, Vossestrand, Voss',
      lang: 'nb',
      en: '',
    },
  },
} as const;

export type NavId = (typeof site.nav)[number]['id'] | 'sok';
