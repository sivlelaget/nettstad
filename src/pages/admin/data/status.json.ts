/**
 * The state of the site at build time, for the board's overview (/admin/): figures, what is missing in the content,
 * and page titles for the statistics. On Netlify the file is only delivered to people with access
 * (netlify/edge-functions/admin-data.ts). Still, never put anything confidential here: the content comes from the
 * repository, which is public. Confidential things belong in Supabase.
 */
import type { APIRoute } from 'astro';
import {
  formatDate, getArrangement, getArtikler, getBiletgalleri, getHerobileta, getOmtalar, getPlanlagdeAktivitetar,
  getPlanlagdeArtiklar, getSider, getTekster, getUtgivelser, reader, reinTekst,
} from '../../../lib/content';
import { sideoversikt } from '../../../lib/sideoversikt';

export type Punkt = { namn: string; href?: string; note?: string };
export type Mangel = { id: string; tittel: string; forklaring: string; av: number; punkt: Punkt[]; lenkje?: { namn: string; href: string } };
export type Status = {
  bygd: string;
  versjon: string;
  tal: { namn: string; tal: number }[];
  herobilete: number;
  planlagt: Punkt[];
  manglar: Mangel[];
  titlar: Record<string, string>;
};

/** Keystatic Cloud uses branch addresses; local mode does not. */
const rediger = (samling: string, slug: string) =>
  import.meta.env.PROD ? `/keystatic/branch/main/collection/${samling}/item/${slug}` : `/keystatic/collection/${samling}/item/${slug}`;

export const GET: APIRoute = async () => {
  const [artiklar, tekstar, utgjevingar, omtalar, sider, bilete, hendingar, kalender, hero] = await Promise.all([
    getArtikler(), getTekster(), getUtgivelser(), getOmtalar(), getSider(), getBiletgalleri(),
    reader.collections.tidslinje.all(), getArrangement(), getHerobileta(),
  ]);
  const { mellombelse } = await sideoversikt();
  const planlagde = [
    ...(await getPlanlagdeArtiklar()).map((p) => ({ ...p, samling: 'artikler', slag: 'Artikkel' })),
    ...(await getPlanlagdeAktivitetar()).map((p) => ({ ...p, samling: 'kalender', slag: 'Kalender' })),
  ].sort((a, b) => a.publiserFraa.localeCompare(b.publiserFraa));

  // Content files that still hold placeholder text. The address in Keystatic follows from the file path.
  const filer = import.meta.glob('/src/content/**/*.{mdoc,json}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const plasshaldarar = Object.entries(filer)
    .filter(([, tekst]) => tekst.includes('EKSEMPELTEKST'))
    .map(([sti]): Punkt => {
      const [, samling, slug] = sti.match(/content\/([^/]+)\/(.+)\.\w+$/) ?? [];
      return samling ? { namn: `${samling}: ${slug}`, href: rediger(samling, slug) } : { namn: sti.replace(/^.*\/|\.json$/g, '') };
    });
  const utanAlt = bilete.filter((b) => !b.alt.trim());

  const status: Status = {
    bygd: new Date().toISOString(),
    versjon: (process.env.COMMIT_REF ?? '').slice(0, 7),
    tal: [
      { namn: 'Artiklar', tal: artiklar.length },
      { namn: 'Tekstar', tal: tekstar.length },
      { namn: 'Utgjevingar', tal: utgjevingar.length },
      { namn: 'Omtalar', tal: omtalar.length },
      { namn: 'Bilete', tal: bilete.length },
      { namn: 'Komande aktivitetar', tal: kalender.komande.length },
    ],
    herobilete: hero.length,
    planlagt: planlagde.map((p) => ({ namn: p.title, href: rediger(p.samling, p.slug), note: `${p.slag}, ${formatDate(p.publiserFraa)}` })),
    manglar: [
      {
        id: 'korrektur', tittel: 'Tekstar utan stadfesta korrektur', av: tekstar.length,
        forklaring: 'Tekstar der «Kontrollert mot kjelde» ikkje er kryssa av i Keystatic.',
        punkt: tekstar.filter((t) => !t.verified).sort((a, b) => a.title.localeCompare(b.title, 'nb')).map((t) => ({ namn: t.title, href: `/dikt/${t.slug}/` })),
      },
      {
        id: 'plasshaldarar', tittel: 'Innhald med eksempeltekst', av: Object.keys(filer).length,
        forklaring: 'Filer der det framleis står EKSEMPELTEKST.', punkt: plasshaldarar,
      },
      {
        id: 'sider', tittel: 'Menylenkjer utan eiga side', av: mellombelse.length + sider.length,
        forklaring: 'Lenkjer i menyen og botnteksten som går til ei mellombels side.',
        punkt: mellombelse.map((l) => ({ namn: l.label, href: l.href })),
      },
      {
        id: 'bilete', tittel: 'Bilete utan alternativ tekst', av: bilete.length,
        forklaring: 'Blinde og svaksynte får ikkje vite kva biletet viser.',
        punkt: utanAlt.map((b) => ({ namn: b.namn, href: rediger('bilete', b.slug) })),
        lenkje: { namn: 'Arbeidslista for bilete', href: '/redaksjon/bilete/' },
      },
      {
        id: 'ingress', tittel: 'Artiklar utan ingress', av: artiklar.length,
        forklaring: 'Ingressen vert òg vist når artikkelen vert delt.',
        punkt: artiklar.filter((a) => !reinTekst(a.summary).trim()).map((a) => ({ namn: a.title, href: rediger('artikler', a.slug) })),
      },
      {
        id: 'tema', tittel: 'Tekstar utan tema', av: tekstar.length,
        forklaring: 'Tekstane finst ikkje på temasidene i det digitale biblioteket.',
        punkt: tekstar.filter((t) => !t.tema.length && !t.original).map((t) => ({ namn: t.title, href: rediger('tekster', t.slug) })),
      },
      {
        id: 'tidslinje', tittel: 'Skjulte hendingar på tidslinja', av: hendingar.length,
        forklaring: 'Hendingar som må avklarast før dei vert viste.',
        punkt: hendingar.filter((h) => h.entry.skjult).map((h) => ({ namn: h.slug, href: rediger('tidslinje', h.slug) })),
      },
    ],
    titlar: Object.fromEntries([
      ['/', 'Framsida'], ['/en/', 'Framsida på engelsk'],
      ...artiklar.map((a) => [`/artiklar/${a.slug}/`, a.title]),
      ...tekstar.map((t) => [`/dikt/${t.slug}/`, t.title]),
      ...utgjevingar.map((u) => [`/utgjevingar/${u.slug}/`, u.title]),
      ...omtalar.map((o) => [o.href, o.title]),
      ...sider.map((s) => [s.href, s.title]),
    ]),
  };
  return new Response(JSON.stringify(status), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
