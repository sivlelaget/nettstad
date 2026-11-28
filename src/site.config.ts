/**
 * Felles innstillinger for nettstedet. Endre navn, meny og standardspråk her,
 * ikke rundt om i malene. Målform for grensesnittet (nb/nn) er ikke avgjort ennå.
 */
export const site = {
  name: 'Sivle-laget',
  description: 'Nettstedet til Sivle-laget.',
  /** Standardspråk for sidene. Hver artikkel og tekst overstyrer dette. */
  lang: 'nb' as 'nb' | 'nn',
  nav: [
    { id: 'artikler', href: '/artikler/', label: 'Artikler' },
    { id: 'dikt', href: '/dikt/', label: 'Dikt og fortellinger' },
    { id: 'utgivelser', href: '/utgivelser/', label: 'Utgivelser' },
    { id: 'om', href: '/om/', label: 'Om' },
    { id: 'sok', href: '/sok/', label: 'Søk' },
  ],
} as const;

export type NavId = (typeof site.nav)[number]['id'];
