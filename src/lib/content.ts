import { createReader } from '@keystatic/core/reader';
import Markdoc, { type Node as MarkdocNode } from '@markdoc/markdoc';
import type { ImageMetadata } from 'astro';
import { fields } from '@keystatic/core';
import type { RenderableTreeNode } from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config';
import { editorval, lagBlokker, type Samling } from './blokker';

/** Leser innholdet redaktørene har lagret via Keystatic. Kjører bare ved bygging. */
export const reader = createReader(process.cwd(), keystaticConfig);

// ---------------------------------------------------------------------------
// Språkform: Keystatic-verdi -> HTML lang-attributt og visningsnavn
// ---------------------------------------------------------------------------
export type Spraakform = 'nn' | 'nb' | 'riksmal-eldre' | 'nynorsk-eldre';

export const LANG_ATTR: Record<Spraakform, 'nn' | 'nb'> = {
  nn: 'nn',
  nb: 'nb',
  'riksmal-eldre': 'nb',
  'nynorsk-eldre': 'nn',
};

export const LANG_LABEL: Record<Spraakform, string> = {
  nn: 'Nynorsk',
  nb: 'Bokmål',
  'riksmal-eldre': 'Eldre riksmål',
  'nynorsk-eldre': 'Eldre nynorsk',
};

// ---------------------------------------------------------------------------
// Datoformat. Datoene er faste tekstverdier (ÅÅÅÅ-MM-DD), aldri filsystemdatoer.
// ---------------------------------------------------------------------------
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('nn-NO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// ---------------------------------------------------------------------------
// Bilder: originalene ligger i src/assets/artikler (Keystatic legg nye i undermappe
// per artikkel: artikler/<slug>/cover.jpg). Astro lager WebP-varianter
// ved bygging, så originalene (JPEG) bevares uendret.
// ---------------------------------------------------------------------------
const images = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/artikler/**/*.{jpg,jpeg,png,webp}',
  { eager: true },
);

export function coverImage(path: string | null | undefined): ImageMetadata | undefined {
  return path ? images[path]?.default : undefined;
}

// ---------------------------------------------------------------------------
// Markdoc -> HTML
// ---------------------------------------------------------------------------
// Markdoc -> tre som src/components/Markdoc.astro teiknar (utan set:html).
const markdocConfig = (samling: Samling) => {
  const komponentar = lagBlokker(samling);
  return fields.markdoc.createMarkdocConfig({
    components: komponentar,
    options: editorval(samling),
    // Gi kvar blokk namnet sitt i treet, så Markdoc.astro kjenner han att.
    render: { tags: Object.fromEntries(Object.keys(komponentar).map((k) => [k, k])) },
  });
};

export async function markdocTre(
  content: () => Promise<{ node: unknown }>,
  samling: Samling,
): Promise<RenderableTreeNode[]> {
  const { node } = await content();
  // Keystatic bruker sin egen kopi av Markdoc-typene, så vi må caste her.
  const tre = Markdoc.transform(node as MarkdocNode, markdocConfig(samling) as never);
  if (tre && typeof tre === 'object' && !Array.isArray(tre) && 'children' in tre) return tre.children as RenderableTreeNode[];
  return Array.isArray(tre) ? tre : [tre as RenderableTreeNode];
}

// Bilete inne i Markdoc-tekst. Nye ligg i src/assets/<samling>/<oppføring>/. Eldre bilete frå
// det innebygde biletet i editoren ligg ved innhaldsfila: src/content/<samling>/<oppføring>/content/.
export type BileteKontekst = { samling: Samling; slug: string };
const innhaldsbileter = import.meta.glob<{ default: ImageMetadata }>(
  ['/src/assets/{artikler,sider}/**/*.{jpg,jpeg,png,webp,gif}', '/src/content/**/*.{jpg,jpeg,png,webp,gif}'],
  { eager: true },
);

export function innhaldsbilete(src: string | undefined, ctx: BileteKontekst): ImageMetadata | undefined {
  if (!src) return undefined;
  const kandidatar = src.startsWith('/')
    ? [src]
    : [`/src/content/${ctx.samling}/${ctx.slug}/content/${src}`, `/src/assets/${ctx.samling}/${ctx.slug}/${src}`];
  for (const k of kandidatar) {
    const funne = innhaldsbileter[decodeURI(k)] ?? innhaldsbileter[k];
    if (funne) return funne.default;
  }
  console.warn(`[bilete] Fann ikkje biletet «${src}» i ${ctx.samling}/${ctx.slug}.`);
  return undefined;
}

// ---------------------------------------------------------------------------
// Samlinger
// ---------------------------------------------------------------------------
/** Publiserte artiklar: utan «Publiser frå», eller med datoen i dag eller tidlegare (norsk tid). */
export async function getArtikler() {
  const idag = idagOslo();
  const all = await reader.collections.artikler.all();
  return all
    .filter(({ entry }) => !entry.publiserFraa || entry.publiserFraa <= idag)
    .map(({ slug, entry }) => ({ slug, ...entry }))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

/** Planlagde artiklar (ikkje publiserte enno), sorterte etter publiseringsdato. Berre til bruk i byggjeloggen. */
export async function getPlanlagdeArtiklar() {
  const idag = idagOslo();
  return (await reader.collections.artikler.all())
    .filter(({ entry }) => entry.publiserFraa && entry.publiserFraa > idag)
    .map(({ slug, entry }) => ({ slug, title: entry.title, publiserFraa: entry.publiserFraa! }))
    .sort((a, b) => a.publiserFraa.localeCompare(b.publiserFraa) || a.title.localeCompare(b.title, 'nb'));
}

export async function getTekster() {
  const all = await reader.collections.tekster.all();
  return all
    .map(({ slug, entry }) => ({ slug, ...entry }))
    .sort(
      (a, b) =>
        (a.forstUtgittAr ?? 9999) - (b.forstUtgittAr ?? 9999) ||
        a.title.localeCompare(b.title, 'nb'),
    );
}

export async function getUtgivelser() {
  const all = await reader.collections.utgivelser.all();
  return all.map(({ slug, entry }) => ({ slug, ...entry })).sort((a, b) => (a.ar ?? 0) - (b.ar ?? 0));
}

// ---------------------------------------------------------------------------
// Herobilete: biletet for månaden vert valt når nettstaden vert bygd.
// Dette er visingslogikk, ikkje ein innhaldsdato (regel 3 i CLAUDE.md gjeld ikkje).
// Ein planlagd GitHub Action byggjer nettstaden på nytt den 1. kvar månad.
//
// Testmånad (overstyrer dagens månad):
//  - lokalt:   HERO_MANAD=3 npm run build
//  - Netlify:  build hook med teksten «manad=3» (GitHub Action «Månadens herobilete», køyr manuelt)
// ---------------------------------------------------------------------------
const herobilder = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/herobilete/**/*.{jpg,jpeg,png,webp}',
  { eager: true },
);

function gyldigManad(v: string | undefined): number | undefined {
  return v && /^(?:[1-9]|1[0-2])$/.test(v.trim()) ? Number(v.trim()) : undefined;
}

export function aktivManad(now = new Date()): { manad: number; test: boolean } {
  let hook = process.env.INCOMING_HOOK_BODY ?? '';
  try {
    hook = decodeURIComponent(hook.replace(/\+/g, ' '));
  } catch {
    /* ugyldig koding: ignorer */
  }
  const test = gyldigManad(process.env.HERO_MANAD) ?? gyldigManad(/(?:^|[&\s])manad=(\d{1,2})\b/.exec(hook)?.[1]);
  if (test) return { manad: test, test: true };
  const manad = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', month: 'numeric' }).format(now));
  return { manad, test: false };
}

export async function getHerobilete() {
  const { manad, test } = aktivManad();
  const all = (await reader.collections.herobilete.all())
    .filter((e) => e.entry.bilete && herobilder[e.entry.bilete])
    .sort((a, b) => a.slug.localeCompare(b.slug, 'nb'));
  const forManad = all.filter((e) => e.entry.manader.includes(String(manad)));
  if (forManad.length > 1) {
    console.warn(
      `[herobilete] ${forManad.length} bilete er valde for månad ${manad} (${forManad.map((e) => e.slug).join(', ')}). Brukar «${forManad[0].slug}».`,
    );
  }
  const valt = forManad[0] ?? all.find((e) => e.entry.standard) ?? all[0];
  if (!valt) return undefined;
  console.info(`[herobilete] månad ${manad}${test ? ' (testmånad)' : ''}: «${valt.slug}»`);
  return {
    slug: valt.slug,
    manad,
    test,
    image: herobilder[valt.entry.bilete!].default,
    alt: valt.entry.alt,
    stad: valt.entry.stad,
    stadLang: valt.entry.stadLang,
    stadEn: valt.entry.stadEn,
    fotograf: valt.entry.fotograf,
    tekstPaaBiletet: valt.entry.tekstPaaBiletet ?? '',
  };
}

// ---------------------------------------------------------------------------
// Singletons: framsida/nyheitslinja og innstillingar
// ---------------------------------------------------------------------------
export async function getHeim() {
  return (await reader.singletons.heim.read()) ?? { nyheitslinje: [], jubileumsmerke: false };
}

export async function getInnstillingar() {
  const i = await reader.singletons.innstillingar.read();
  return {
    epost: i?.epost ?? '',
    orgnr: i?.orgnr ?? '',
    ansvarlegRedaktor: i?.ansvarlegRedaktor ?? '',
    nyheitsbrevUrl: i?.nyheitsbrevUrl ?? null,
    innmeldingUrl: i?.innmeldingUrl ?? null,
    sosiale: [
      { label: 'Facebook', href: i?.facebook ?? null },
      { label: 'Instagram', href: i?.instagram ?? null },
      { label: 'YouTube', href: i?.youtube ?? null },
    ].filter((s): s is { label: string; href: string } => Boolean(s.href)),
  };
}

/** Byggjedato for «Sist oppdatert» i bunnteksten (stilguiden §6.4). Visingslogikk, ikkje innhaldsdato. */
export const BYGGJEDATO = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Framsida: utval og rotasjon (stilguiden §9 «Rotation»). Vel ved bygging; planlagd bygging
// kvar måndag og den 1. i månaden (.github/workflows/manadsbilete.yml). Visingslogikk, ikkje innhaldsdato.
// ---------------------------------------------------------------------------
const MANADSNAMN = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];

/** Dagens dato i norsk tid som YYYY-MM-DD. */
export function idagOslo(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(now);
}

/** ISO-vekenummer for ein dato (YYYY-MM-DD). */
export function isoVeke(dato: string): number {
  const d = new Date(`${dato}T12:00:00Z`);
  const dag = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dag + 3);
  const forsteTorsdag = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - forsteTorsdag.getTime()) / 864e5 - 3 + ((forsteTorsdag.getUTCDay() + 6) % 7)) / 7);
}

const velFraa = <T,>(liste: T[], n: number) => (liste.length ? liste[((n % liste.length) + liste.length) % liste.length] : undefined);

export async function getVekasSitat() {
  const alle = (await reader.collections.sitat.all()).sort((a, b) => a.slug.localeCompare(b.slug, 'nb'));
  const festa = alle.find((s) => s.entry.festa);
  const pool = alle.filter((s) => s.entry.iRotasjon);
  const valt = festa ?? velFraa(pool.length ? pool : alle, isoVeke(idagOslo()));
  return valt ? { slug: valt.slug, ...valt.entry } : undefined;
}

/** Tekstar i utvalet til framsida; utan avkryssa tekstar vert alle brukte. */
async function rotasjonsTekstar() {
  const alle = await getTekster();
  const valde = alle.filter((t) => t.iRotasjon);
  return (valde.length ? valde : alle).sort((a, b) => a.slug.localeCompare(b.slug, 'nb'));
}

export async function getManadensDikt() {
  const heim = await reader.singletons.heim.read();
  const idag = idagOslo();
  const manad = Number(idag.slice(5, 7));
  const tekstar = await rotasjonsTekstar();
  const dikt = tekstar.filter((t) => t.type === 'dikt');
  const festa = heim?.manadensDikt ? (await getTekster()).find((t) => t.slug === heim.manadensDikt) : undefined;
  const valt = festa ?? velFraa(dikt, Number(idag.slice(0, 4)) * 12 + manad);
  if (!valt) return undefined;
  return { ...valt, manadsnamn: MANADSNAMN[manad - 1], forsteStrofe: splitBlocks(valt.body)[0] ?? [] };
}

export async function getSmakebit() {
  const tekstar = await rotasjonsTekstar();
  const dikt = await getManadensDikt();
  // Ikkje same tekst som Månadens dikt når det finst andre.
  const pool = tekstar.length > 1 ? tekstar.filter((t) => t.slug !== dikt?.slug) : tekstar;
  const valt = velFraa(pool, isoVeke(idagOslo()));
  if (!valt) return undefined;
  const linjer = valt.body.replace(/\r\n/g, '\n').trim().split('\n').filter((l) => l.trim()).slice(0, 4);
  // Fjern teikn på slutten av siste linje, så «…» ikkje vert «.…».
  if (linjer.length) linjer[linjer.length - 1] = linjer[linjer.length - 1].replace(/[\s.,;:!?–-]+$/, '');
  return { slug: valt.slug, title: valt.title, language: valt.language, linjer };
}

const blandaBilete = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/{minnesmerke,arrangement,opplegg}/**/*.{jpg,jpeg,png,webp}',
  { eager: true },
);
export const seksjonsbilete = (path: string | null | undefined) => (path ? blandaBilete[path]?.default : undefined);

export const MINNESMERKE_TYPE: Record<string, string> = {
  fodestad: 'Fødestaden',
  minnesmerke: 'Minnesmerke',
  grav: 'Grav',
  stad: 'Stad',
};

export async function getStader() {
  const alle = await reader.collections.minnesmerke.all();
  const framheva = alle
    .filter((m) => m.entry.framheva)
    .sort((a, b) => (a.entry.rekkjefolgje ?? 999) - (b.entry.rekkjefolgje ?? 999) || a.slug.localeCompare(b.slug, 'nb'))
    .slice(0, 4);
  return { tal: alle.length, framheva: framheva.map((m) => ({ slug: m.slug, ...m.entry })) };
}

// Arrangement: årlege arrangement vert gjentekne på same dato (29. februar vert 28. februar i vanlege år).
export type Forekomst = {
  slug: string;
  id: string;
  tittel: string;
  dato: string;
  sluttDato: string | null;
  klokkeslett: string;
  stad: string;
  ingress: string;
  bilete: string | null;
  alt: string;
  arleg: boolean;
};

const erSkotaar = (aar: number) => (aar % 4 === 0 && aar % 100 !== 0) || aar % 400 === 0;
function flyttTilAar(dato: string, aar: number): string {
  let md = dato.slice(5);
  if (md === '02-29' && !erSkotaar(aar)) md = '02-28';
  return `${aar}-${md}`;
}
function dagarMellom(a: string, b: string) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
}
function leggTilDagar(dato: string, n: number) {
  const d = new Date(`${dato}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Alle forekomstar mellom fra og til (begge med), sorterte etter dato. */
export async function getForekomstar(fra: string, til: string): Promise<Forekomst[]> {
  const alle = await reader.collections.arrangement.all();
  const ut: Forekomst[] = [];
  for (const { slug, entry: e } of alle) {
    const lengd = e.slutt && e.slutt > e.start ? dagarMellom(e.start, e.slutt) : 0;
    const arleg = e.gjentak === 'arleg';
    const forsteAar = Number(e.start.slice(0, 4));
    const aar = arleg
      ? Array.from({ length: Number(til.slice(0, 4)) - forsteAar + 1 }, (_, i) => forsteAar + i).filter(
          (y) => !e.gjentakTil || y <= e.gjentakTil,
        )
      : [forsteAar];
    for (const y of aar) {
      const dato = arleg ? flyttTilAar(e.start, y) : e.start;
      const sluttDato = lengd ? leggTilDagar(dato, lengd) : null;
      if ((sluttDato ?? dato) < fra || dato > til) continue;
      ut.push({
        slug,
        id: `${slug}-${dato}`,
        tittel: e.tittel,
        dato,
        sluttDato,
        klokkeslett: e.klokkeslett ?? '',
        stad: e.stad ?? '',
        ingress: e.ingress ?? '',
        bilete: e.bilete ?? null,
        alt: e.alt ?? '',
        arleg,
      });
    }
  }
  return ut.sort((a, b) => a.dato.localeCompare(b.dato) || a.tittel.localeCompare(b.tittel, 'nb'));
}

/** Komande arrangement (inkludert pågåande) dei neste 12 månadene, og forekomstar siste 12 månader. */
export async function getArrangement() {
  const idag = idagOslo();
  const omEitAar = `${Number(idag.slice(0, 4)) + 1}${idag.slice(4)}`;
  const eittAarSidan = `${Number(idag.slice(0, 4)) - 1}${idag.slice(4)}`;
  const [komande, siste] = await Promise.all([getForekomstar(idag, omEitAar), getForekomstar(eittAarSidan, idag)]);
  return { komande, siste: siste.filter((f) => f.dato <= idag) };
}

export async function getOpplegg() {
  return (await reader.collections.opplegg.all())
    .filter((o) => o.entry.framheva)
    .sort((a, b) => a.slug.localeCompare(b.slug, 'nb'))
    .slice(0, 3)
    .map(({ slug, entry }) => ({ slug, ...entry }));
}

export const TRINN: Record<string, string> = { '1-4': '1.–4. trinn', '5-7': '5.–7. trinn', '8-10': '8.–10. trinn', vgs: 'Vidaregåande' };

/** Tal til seksjonen «tal». Artiklar og arrangement siste 12 månader frå byggjedatoen. */
export async function getTal() {
  const idag = idagOslo();
  const eittAarSidan = `${Number(idag.slice(0, 4)) - 1}${idag.slice(4)}`;
  const [tekstar, stader, artiklar, arr, heim] = await Promise.all([
    reader.collections.tekster.list(),
    reader.collections.minnesmerke.list(),
    getArtikler(),
    getArrangement(),
    reader.singletons.heim.read(),
  ]);
  const siste = [...artiklar.map((a) => a.publishedAt), ...arr.siste.map((a) => a.dato)].filter(
    (d): d is string => Boolean(d) && d! >= eittAarSidan && d! <= idag,
  ).length;
  return { medlemer: heim?.medlemstal ?? null, tekstar: tekstar.length, stader: stader.length, siste };
}

export async function getSider() {
  const all = await reader.collections.sider.all();
  return all.map(({ slug, entry }) => ({ slug, ...entry }));
}

/** Innholdet i en utgivelse, i den rekkefølgen tekstene har i akkurat denne utgivelsen. */
export async function getInnholdIUtgivelse(utgivelseSlug: string) {
  const tekster = await getTekster();
  return tekster
    .flatMap((t) =>
      t.utgivelser
        .filter((u) => u.utgivelse === utgivelseSlug)
        .map((u) => ({ tekst: t, rekkefolge: u.rekkefolge ?? 0, side: u.side, hovedkilde: u.hovedkilde })),
    )
    .sort((a, b) => a.rekkefolge - b.rekkefolge);
}

/** Deler en tekst i blokker (strofer/avsnitt) og linjer. Bevarer linjeskift i dikt. */
export function splitBlocks(body: string): string[][] {
  return body
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.split('\n'));
}
