/** Names and choices in the board's overview (/admin/), shared by the page and its script. Ids match supabase/migrations/. */
/** What a role may do. The roles themselves (styreleiar, kasserar …) are rows in the table admin_roller. */
export const NIVA = {
  les: 'kan lese', bidra: 'kan ta oppgåver, endre status og skrive merknader', rediger: 'kan lese og endre arbeidslista', admin: 'kan alt, òg styre tilgang',
} as const;
export type Niva = keyof typeof NIVA;

export const ARBEID = {
  etikett: { status: 'Status', kategori: 'Type', fase: 'Når' },
  status: { open: 'Ikkje starta', arbeid: 'I arbeid', ventar: 'Ventar på svar', ferdig: 'Ferdig' },
  kategori: { korrektur: 'Korrektur', innhald: 'Innhald', rettar: 'Rettar og kjelder', bilete: 'Bilete', teknisk: 'Teknisk', anna: 'Anna' },
  fase: { for: 'Før lansering', etter: 'Kan vente til etter lansering' },
} as const;

/** Channels in the statistics (netlify/edge-functions/tel-vising.ts). */
export const KANAL: Record<string, string> = {
  facebook: 'Facebook', instagram: 'Instagram', epost: 'E-post', kopi: 'Kopiert lenkje', delemeny: 'Delemenyen på telefonen',
  sok: 'Søkemotorar', direkte: 'Direkte', andre: 'Andre nettstader',
};

export const PERIODAR = [
  { dagar: 7, namn: 'Siste 7 dagar' },
  { dagar: 30, namn: 'Siste 30 dagar' },
  { dagar: 90, namn: 'Siste 90 dagar' },
  { dagar: 365, namn: 'Siste 12 månader' },
];

export const ADMINLENKJER = [
  { namn: 'Keystatic', href: '/keystatic', tekst: 'Redigere artiklar, dikt, bilete og kalender' },
  { namn: 'Arbeidsliste for bilete', href: '/redaksjon/bilete/', tekst: 'Bilete som manglar alternativ tekst eller fotograf' },
  { namn: 'Google Search Console', href: 'https://search.google.com/search-console', tekst: 'Søkeord og plassering i Google' },
  { namn: 'Ahrefs', href: 'https://app.ahrefs.com/', tekst: 'Lenkjer til nettstaden og søkeord' },
  { namn: 'Netlify', href: 'https://app.netlify.com/', tekst: 'Bygging, drift og domene' },
  { namn: 'Supabase', href: 'https://supabase.com/dashboard/project/rrdzzryeciyeewxvzzcq', tekst: 'Herobilete, kontoar og statistikk' },
  { namn: 'GitHub', href: 'https://github.com/sivlelaget/nettstad', tekst: 'Kode og endringar' },
  { namn: 'Facebook: delingskontroll', href: 'https://developers.facebook.com/tools/debug/', tekst: 'Sjå korleis ei side ser ut når ho vert delt' },
];
