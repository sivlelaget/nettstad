import { createReader } from '@keystatic/core/reader';
import Markdoc, { type Node as MarkdocNode } from '@markdoc/markdoc';
import type { ImageMetadata } from 'astro';
import { fields } from '@keystatic/core';
import type { RenderableTreeNode } from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config';
import { editorval, formatering, lagBlokker, rikTekstval, sikreLinjestart, tekstblokker, tekstval, type Samling } from './blokker';
import { erTag } from './justering';
import { tekstAv } from './kapittel';
import { MANADSNAMN } from './manader';
import { sameDato, sameVekedag } from './gjentaking';
import { plattformNamn } from './plattformer';
import { t, type Locale } from '../i18n/ui';
import { vekasSitat } from './sitatrotasjon';

/** Reads the content editors have saved via Keystatic. Runs at build time only. */
export const reader = createReader(process.cwd(), keystaticConfig);

// ---------------------------------------------------------------------------
// Language form: Keystatic value -> HTML lang attribute and display name
// ---------------------------------------------------------------------------
export type Spraakform = 'nn' | 'nb' | 'riksmal-eldre' | 'nynorsk-eldre' | 'en' | 'de' | 'zh' | 'uk';

export const LANG_ATTR: Record<Spraakform, 'nn' | 'nb' | 'en' | 'de' | 'zh' | 'uk'> = {
  nn: 'nn',
  nb: 'nb',
  'riksmal-eldre': 'nb',
  'nynorsk-eldre': 'nn',
  en: 'en',
  de: 'de',
  zh: 'zh',
  uk: 'uk',
};

export const LANG_LABEL: Record<Spraakform, string> = {
  nn: 'Nynorsk',
  nb: 'Bokmål',
  'riksmal-eldre': 'Eldre riksmål',
  'nynorsk-eldre': 'Eldre nynorsk',
  en: 'Engelsk',
  de: 'Tysk',
  zh: 'Kinesisk',
  uk: 'Ukrainsk',
};

/** Slug of Per Sivle in the collection «Forfattarar»: the default in the library and the only author in the front-page rotation. */
export const PER_SIVLE = 'per-sivle';

// ---------------------------------------------------------------------------
// Date format. Dates are fixed text values (YYYY-MM-DD), never file-system dates.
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
// Images. One lookup table for every image Keystatic can reference: uploads in src/assets/<collection>/
// and older inline images stored next to the content file in src/content/. Astro generates WebP
// variants at build time; the originals are kept unchanged.
// ---------------------------------------------------------------------------
const alleBilete = import.meta.glob<{ default: ImageMetadata }>(
  ['/src/assets/**/*.{jpg,jpeg,png,webp,gif}', '/src/content/**/*.{jpg,jpeg,png,webp,gif}'],
  { eager: true },
);

/** Image metadata for a path stored by Keystatic (e.g. /src/assets/bilete/x/fil.jpg), or undefined. */
export function finnBilete(path: string | null | undefined): ImageMetadata | undefined {
  return path ? alleBilete[path]?.default : undefined;
}

/** Wraps an async loader so it runs once per build; later calls share the same promise. */
function eiGong<T>(last: () => Promise<T>): () => Promise<T> {
  let lova: Promise<T> | undefined;
  return () => (lova ??= last());
}

// ---------------------------------------------------------------------------
// Markdoc -> HTML
// ---------------------------------------------------------------------------
// Markdoc -> tree that src/components/Markdoc.astro renders (without set:html).
const markdocConfig = (samling: Samling) => {
  const komponentar = lagBlokker(samling);
  return fields.markdoc.createMarkdocConfig({
    components: komponentar,
    options: editorval(samling),
    // Give each block its name in the tree, so Markdoc.astro can recognise it.
    render: { tags: Object.fromEntries(Object.keys(komponentar).map((k) => [k, k])) },
  });
};

export async function markdocTre(
  content: () => Promise<{ node: unknown }>,
  samling: Samling,
): Promise<RenderableTreeNode[]> {
  const { node } = await content();
  // Keystatic uses its own copy of the Markdoc types, so a cast is needed here.
  const tre = Markdoc.transform(node as MarkdocNode, markdocConfig(samling) as never);
  if (tre && typeof tre === 'object' && !Array.isArray(tre) && 'children' in tre) return tre.children as RenderableTreeNode[];
  return Array.isArray(tre) ? tre : [tre as RenderableTreeNode];
}

// The shared text formatting (underline, colour, alignment), named in the tree for Markdoc.astro.
const formateringsval = {
  components: formatering,
  render: { tags: Object.fromEntries(Object.keys(formatering).map((k) => [k, k])) },
};

// Poems and stories («tekster»): text formatting and images from the library.
const tekstConfig = fields.markdoc.createMarkdocConfig({
  options: tekstval,
  components: tekstblokker,
  render: { tags: Object.fromEntries(Object.keys(tekstblokker).map((k) => [k, k])) },
});

/** Render tree for a poem or story. Paragraph = stanza, `br` = line break inside a stanza. */
export async function tekstTre(content: () => Promise<{ node: unknown }>): Promise<RenderableTreeNode[]> {
  const { node } = await content();
  const tre = Markdoc.transform(node as MarkdocNode, tekstConfig as never);
  if (tre && typeof tre === 'object' && !Array.isArray(tre) && 'children' in tre) return tre.children as RenderableTreeNode[];
  return Array.isArray(tre) ? tre : [tre as RenderableTreeNode];
}

/** Value of a `rikTekst` field (src/lib/blokker.ts), or plain text with the same syntax. */
export type RikTekst = string | { node: unknown } | null | undefined;

const rikTekstBase = fields.markdoc.createMarkdocConfig({ options: rikTekstval, ...formateringsval });
// A single line break is shown as one, as in the editor.
const rikTekstConfig = { ...rikTekstBase, nodes: { ...rikTekstBase.nodes, softbreak: { transform: () => new Markdoc.Tag('br') } } };

/** Render tree for a short text (RikTekst.astro). Empty list when there is no text. */
export function rikTekstTre(tekst: RikTekst): RenderableTreeNode[] {
  if (!tekst) return [];
  const node = typeof tekst === 'string' ? Markdoc.parse(sikreLinjestart(tekst)) : tekst.node;
  const rot = Markdoc.transform(node as MarkdocNode, rikTekstConfig as never);
  const tre = rot && typeof rot === 'object' && !Array.isArray(rot) && 'children' in rot ? (rot.children as RenderableTreeNode[]) : [];
  return tekstAv(tre).trim() ? tre : [];
}

/** A short text without formatting, on one line: meta descriptions and structured data. */
export function reinTekst(tekst: RikTekst): string {
  const gaa = (noder: RenderableTreeNode[]): string =>
    noder
      .map((n) => {
        if (typeof n === 'string') return n;
        if (!erTag(n)) return '';
        return n.name === 'br' ? ' ' : gaa(n.children) + (/^(p|h[1-6])$/.test(n.name) ? ' ' : '');
      })
      .join('');
  return gaa(rikTekstTre(tekst)).replace(/\s+/g, ' ').trim();
}

/** Plain text of a Markdoc document as blocks (paragraphs/stanzas) of lines. Formatting is dropped. */
export function markdocStrofer(node: unknown): string[][] {
  const blokker: string[][] = [];
  const gaa = (n: MarkdocNode, linjer: string[]) => {
    if (n.type === 'text') linjer[linjer.length - 1] += String(n.attributes.content ?? '');
    else if (n.type === 'hardbreak') linjer.push('');
    else if (n.type === 'softbreak') linjer[linjer.length - 1] += ' ';
    for (const c of n.children ?? []) gaa(c, linjer);
  };
  const finn = (n: MarkdocNode) => {
    if (n.type === 'paragraph') {
      const linjer = [''];
      for (const c of n.children ?? []) gaa(c, linjer);
      const reine = linjer.map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim());
      if (reine.length) blokker.push(reine);
    } else for (const c of n.children ?? []) finn(c);
  };
  finn(node as MarkdocNode);
  return blokker;
}

// Context for Markdoc content (collection and entry). Images in the text come from the image library.
export type BileteKontekst = { samling: Samling | 'tekster'; slug: string };

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------
const alleArtiklar = eiGong(() => reader.collections.artikler.all());

/** Published articles: without «Publiser frå», or with that date today or earlier (Norwegian time). */
export async function getArtikler() {
  const all = await alleArtiklar();
  return all
    .filter(({ entry }) => erSynleg(entry))
    .map(({ slug, entry }) => ({ slug, ...entry }))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

/** True when «Publiser frå» is empty, today or earlier (Norwegian time). Used for articles and calendar entries. */
const erSynleg = (e: { publiserFraa?: string | null }) => !e.publiserFraa || e.publiserFraa <= idagOslo();

/** Scheduled entries (not yet visible), sorted by publishing date. Only used in the build log. */
const planlagde = (alle: { slug: string; title: string; publiserFraa?: string | null }[]) =>
  alle
    .flatMap((e) => (erSynleg(e) ? [] : [{ ...e, publiserFraa: e.publiserFraa! }]))
    .sort((a, b) => a.publiserFraa.localeCompare(b.publiserFraa) || a.title.localeCompare(b.title, 'nb'));

/**
 * Articles for the front page: the pinned ones first («Festa artiklar» in Keystatic, at most two, in the
 * editors' order), then the newest. A pin counts through its end date («Festa til og med», Norwegian time).
 * No duplicates; a pinned article that is deleted or not yet published is skipped.
 */
export async function getFramsideArtiklar(antal = 4) {
  const artiklar = await getArtikler();
  const idag = idagOslo();
  const gjeldande = ((await getHeim()).festaArtiklar ?? []).filter((f) => !f.festaTil || f.festaTil >= idag);
  const slugs = [...new Set(gjeldande.map((f) => f.artikkel))];
  const festa = slugs.flatMap((slug) => artiklar.find((a) => a.slug === slug) ?? []).slice(0, 2);
  const resten = artiklar.filter((a) => !festa.includes(a));
  return [...festa.map((a) => ({ ...a, festa: true })), ...resten.map((a) => ({ ...a, festa: false }))].slice(0, antal);
}

export const getPlanlagdeArtiklar = async () =>
  planlagde((await alleArtiklar()).map(({ slug, entry }) => ({ slug, title: entry.title, publiserFraa: entry.publiserFraa })));

export const getPlanlagdeAktivitetar = async () =>
  planlagde((await reader.collections.kalender.all()).map(({ slug, entry }) => ({ slug, title: entry.tittel, publiserFraa: entry.publiserFraa })));

export type Teksttype = 'dikt' | 'fortelling' | 'roman' | 'foredrag' | 'sakprosa';
/** Kind of text («Type» in Keystatic) as shown to readers. Everything except «dikt» is prose. */
export const TEKSTTYPE: Record<Teksttype, string> = {
  dikt: 'Dikt',
  fortelling: 'Forteljing',
  roman: 'Roman',
  foredrag: 'Foredrag',
  sakprosa: 'Sakprosa',
};

/** «Merking av utgåva» in Keystatic, as shown to readers. Empty value: no label. */
export const UTGAVE: Record<string, string | undefined> = {
  original: 'Originaltekst',
  modernisert: 'Modernisert språk',
  ufullstendig: 'Ufullstendig',
};

/** Leaves out a part number («I.») that stands alone before the first stanza. */
const utanDelnummer = (strofer: string[][]) =>
  strofer.length > 1 && strofer[0].length === 1 && /^[IVX]+\.?$/.test(strofer[0][0].trim()) ? strofer.slice(1) : strofer;

const alleTekstar = eiGong(async () =>
  (
    await Promise.all(
      (await reader.collections.tekster.all()).map(async ({ slug, entry }) => ({
        slug,
        ...entry,
        // Plain stanzas for the front page (Månadens dikt, Smakebit). The page itself renders the Markdoc tree.
        strofer: utanDelnummer(markdocStrofer((await entry.body()).node)),
      })),
    )
  )
    .sort(
      (a, b) =>
        (a.forstUtgittAr ?? 9999) - (b.forstUtgittAr ?? 9999) ||
        a.title.localeCompare(b.title, 'nb'),
    ),
);

/** All texts, sorted by year first published, then title. Returns a fresh array (safe to sort/filter). */
export async function getTekster() {
  return [...(await alleTekstar())];
}

export type Forfattar = { slug: string; namn: string; eigeFilter: boolean };

/** «Forfattarar» in the editors' order («Plass i filteret»), then by name. */
export const getForfattarar = eiGong(async (): Promise<Forfattar[]> =>
  (await reader.collections.forfattarar.all())
    .sort(
      (a, b) =>
        (a.entry.rekkefolge ?? 1e9) - (b.entry.rekkefolge ?? 1e9) || a.entry.namn.localeCompare(b.entry.namn, 'nb'),
    )
    .map(({ slug, entry }) => ({ slug, namn: entry.namn, eigeFilter: entry.eigeFilter })),
);

/** Display name of an author. A reference to a deleted author falls back to «Ukjend forfattar», with a warning in the build log. */
export async function forfattarnamn(slug: string): Promise<string> {
  const f = (await getForfattarar()).find((x) => x.slug === slug);
  if (!f) console.warn(`[bibliotek] Forfattaren «${slug}» finst ikkje i samlinga «Forfattarar».`);
  return f?.namn ?? 'Ukjend forfattar';
}

export async function getUtgivelser() {
  const all = await reader.collections.utgivelser.all();
  return all.map(({ slug, entry }) => ({ slug, ...entry })).sort((a, b) => (a.ar ?? 9999) - (b.ar ?? 9999));
}

/**
 * Publications in groups for the bibliography: Per Sivle, his posthumous publications, other authors, and books about him.
 * No author set means Per Sivle. Empty groups are left out.
 */
export async function getUtgivelserIGrupper() {
  const alle = await getUtgivelser();
  const forfattarar = (await getForfattarar()).map((f) => f.slug);
  const vanlege = alle.filter((u) => u.gruppe === 'forfattar');
  const av = (slug: string) => vanlege.filter((u) => (u.forfattar || PER_SIVLE) === slug);
  const andre = [...new Set([...forfattarar, ...vanlege.map((u) => u.forfattar || PER_SIVLE)])].filter((slug) => slug !== PER_SIVLE);
  const namn = await forfattarnamn(PER_SIVLE);
  return [
    { namn, utgivelser: av(PER_SIVLE) },
    { namn: `${namn}: utgjevne etter 1904`, utgivelser: alle.filter((u) => u.gruppe === 'posthum') },
    ...(await Promise.all(
      andre.filter((slug) => av(slug).length > 0).map(async (slug) => ({ namn: await forfattarnamn(slug), utgivelser: av(slug) })),
    )),
    { namn: `Om ${namn}`, visForfattar: true, utgivelser: alle.filter((u) => u.gruppe === 'om') },
  ].filter((g) => g.utgivelser.length > 0);
}

/** Label for the kind of publication. */
export const UTGJEVINGSTYPE = { original: 'Original', nyutgivelse: 'Nyutgåve', samling: 'Samling' } as const;

/** External source link with the name to show. Anything but http(s) is ignored. */
export function kjeldelenkje(url: string | null | undefined): { href: string; namn: string } | undefined {
  if (!url || !/^https?:\/\//i.test(url) || !URL.canParse(url)) return undefined;
  const vert = new URL(url).hostname.replace(/^www\./, '');
  return { href: url, namn: /(^|\.)nb\.no$/.test(vert) ? 'Nasjonalbiblioteket (nb.no)' : vert };
}

// ---------------------------------------------------------------------------
// Hero image: the image for the month is chosen when the site is built.
// This is display logic, not a content date (rule 3 in CLAUDE.md does not apply).
// The scheduled workflow «Planlagd bygging» (.github/workflows/manadsbilete.yml) rebuilds the site every night.
//
// Test month (overrides the current month):
//  - locally:  HERO_MANAD=3 npm run build
//  - Netlify:  build hook with the body «manad=3» (run «Planlagd bygging» manually with a test month)
// ---------------------------------------------------------------------------

function gyldigManad(v: string | undefined): number | undefined {
  return v && /^(?:[1-9]|1[0-2])$/.test(v.trim()) ? Number(v.trim()) : undefined;
}

export function aktivManad(now = new Date()): { manad: number; test: boolean } {
  let hook = process.env.INCOMING_HOOK_BODY ?? '';
  try {
    hook = decodeURIComponent(hook.replace(/\+/g, ' '));
  } catch {
    /* invalid encoding: ignore */
  }
  const test = gyldigManad(process.env.HERO_MANAD) ?? gyldigManad(/(?:^|[&\s])manad=(\d{1,2})\b/.exec(hook)?.[1]);
  if (test) return { manad: test, test: true };
  const manad = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', month: 'numeric' }).format(now));
  return { manad, test: false };
}

// ---------------------------------------------------------------------------
// Image library («Biletgalleri»). Content refers to an entry by slug (Keystatic relationship) and may
// override the alt text there. The credit always comes from the library.
// ---------------------------------------------------------------------------
export type GalleriBilete = {
  slug: string;
  /** Name in Keystatic, for editors. */
  namn: string;
  /** File name of the original, for search in the image picker. */
  fil: string;
  image: ImageMetadata;
  alt: string;
  altEn?: string;
  foto?: string;
  stad?: string;
};

const biletgalleri = eiGong(async (): Promise<Map<string, GalleriBilete>> => {
  const alle = await reader.collections.bilete.all();
  const kart = new Map<string, GalleriBilete>();
  const utanAlt: string[] = [];
  for (const { slug, entry } of alle) {
    const image = finnBilete(entry.fil);
    if (!image) {
      console.warn(`[biletgalleri] Fann ikkje fila til «${slug}» (${entry.fil || 'tom'}).`);
      continue;
    }
    if (!entry.alt.trim()) utanAlt.push(slug);
    kart.set(slug, { slug, namn: entry.title, fil: entry.fil.split('/').pop() ?? '', image, alt: entry.alt, altEn: entry.altEn || undefined, foto: entry.foto || undefined, stad: entry.stad || undefined });
  }
  if (utanAlt.length) {
    console.warn(`[biletgalleri] ${utanAlt.length} av ${alle.length} bilete manglar alternativ tekst (vist med alt=""): ${utanAlt.join(', ')}`);
  }
  return kart;
});

/** All images in the library, sorted by name (nb). For a public gallery page. */
export async function getBiletgalleri(): Promise<GalleriBilete[]> {
  return [...(await biletgalleri()).values()].sort((a, b) => a.slug.localeCompare(b.slug, 'nb'));
}

/** The whole library by slug, loaded once per build. For components that look up many images (Markdoc.astro). */
export const getBiletKart = biletgalleri;

type BileteVal = { altOverstyring?: string | null; locale?: 'nn' | 'en' };

/**
 * One image from an already loaded library, with the alt text to use: the override from the content if it is
 * set, otherwise the library's text (English if asked for and present). Warns for a missing reference.
 */
export function velBilete(
  kart: Map<string, GalleriBilete>,
  slug: string | null | undefined,
  { altOverstyring, locale = 'nn' }: BileteVal = {},
): GalleriBilete | undefined {
  if (!slug) return undefined;
  const funne = kart.get(slug);
  if (!funne) {
    console.warn(`[biletgalleri] Fann ikkje biletet «${slug}».`);
    return undefined;
  }
  const alt = altOverstyring?.trim() || (locale === 'en' && funne.altEn) || funne.alt;
  return { ...funne, alt };
}

/** One image from the library (see velBilete). */
export async function getBilete(slug: string | null | undefined, val: BileteVal = {}): Promise<GalleriBilete | undefined> {
  return slug ? velBilete(await biletgalleri(), slug, val) : undefined;
}

/** Main image of an article (`hovudbilete` in the image library, with the optional alt override). */
export async function artikkelbilete(a: { hovudbilete?: string | null; hovudbileteAlt?: string | null }) {
  return getBilete(a.hovudbilete, { altOverstyring: a.hovudbileteAlt });
}

/** A hero image with its texts, from Supabase or from Keystatic. */
type Herobilete = {
  slug: string;
  image: ImageMetadata;
  alt: string;
  altEn?: string | null;
  vers?: string | null;
  versEn?: string | null;
  stad?: string | null;
  stadLang: string;
  stadEn?: string | null;
  kreditt?: string;
  kredittEn?: string;
  /** Slug in «Minnesmerke og stader». */
  lokasjon?: string | null;
  /** Months (1–12) when the image is shown. Empty: all year. */
  manader: number[];
  standard: boolean;
  rekkjefolgje: number;
  /** Where the motif is, in percent from the left and the top. Kept in view when the image is cropped. */
  fokus?: [number, number];
};

/** One row in src/assets/supabase/hero.json, written by scripts/hent-herobilete.mjs before the build. */
type SupabaseHero = {
  slug: string;
  fil: string;
  alt: string | null;
  alt_en: string | null;
  credit: string;
  licence: string;
  licence_en: string | null;
  quote: string;
  quote_en: string | null;
  description: string;
  description_en: string | null;
  months: number[];
  is_default: boolean;
  sort_order: number;
  location: string | null;
  focus_x: number | null;
  focus_y: number | null;
};

// A glob and not an import: the file only exists when the images were fetched.
const supabaseHero = Object.values(
  import.meta.glob<SupabaseHero[]>('/src/assets/supabase/hero.json', { eager: true, import: 'default' }),
)[0];

async function heroFraaSupabase(rader: SupabaseHero[]): Promise<Herobilete[]> {
  const stader = new Set(await reader.collections.minnesmerke.list());
  return rader.flatMap((r) => {
    const image = finnBilete(r.fil);
    if (!image) return [];
    if (!r.alt?.trim()) console.warn(`[herobilete] «${r.slug}» manglar alternativ tekst (alt) i Supabase.`);
    if (r.location && !stader.has(r.location)) {
      console.warn(`[herobilete] «${r.slug}» peikar på staden «${r.location}», som ikkje finst i «Minnesmerke og stader»: inga lenkje.`);
    }
    return [{
      slug: r.slug,
      image,
      alt: r.alt ?? '',
      altEn: r.alt_en,
      vers: r.quote,
      versEn: r.quote_en,
      stad: r.description,
      stadLang: 'nn',
      stadEn: r.description_en,
      kreditt: `© ${r.credit}, ${r.licence}`,
      kredittEn: `© ${r.credit}, ${r.licence_en || r.licence}`,
      lokasjon: r.location,
      manader: r.months,
      standard: r.is_default,
      rekkjefolgje: r.sort_order,
      fokus: [r.focus_x ?? 50, r.focus_y ?? 50],
    }];
  });
}

async function heroFraaKeystatic(): Promise<Herobilete[]> {
  const kart = await biletgalleri();
  return (await reader.collections.herobilete.all()).flatMap(({ slug, entry }) => {
    const galleri = velBilete(kart, entry.bilete, { altOverstyring: entry.alt });
    if (!galleri) return [];
    const { image, alt, altEn, foto } = galleri;
    const kreditt = (locale: Locale) =>
      foto && (entry.kreditering === 'loyve' ? `© ${foto}, ${t(locale, 'hero.loyve')}` : `${t(locale, 'bilete.foto')}: ${foto}`);
    return [{
      slug,
      image,
      alt,
      altEn: entry.alt?.trim() ? undefined : altEn,
      vers: entry.tekstPaaBiletet,
      versEn: entry.tekstPaaBiletetEn,
      stad: entry.stad,
      stadLang: entry.stadLang,
      stadEn: entry.stadEn,
      kreditt: kreditt('nn'),
      kredittEn: kreditt('en'),
      lokasjon: entry.lokasjon,
      manader: entry.manader.map(Number),
      standard: entry.standard,
      rekkjefolgje: 0,
    }];
  });
}

/**
 * The hero images to rotate between this month, first image first: images chosen for this month, then the
 * default image, then the rest (by order, then slug). An image without months is shown all year; an image with
 * months only in those months. If that leaves none, the default (or first) image is used. Chosen once per build.
 *
 * The images come from Supabase when they were fetched before the build (scripts/hent-herobilete.mjs), otherwise
 * from Keystatic. Always one whole list or the other, never a mix.
 */
export const getHerobileta = eiGong(async () => {
  const { manad, test } = aktivManad();
  const fraaSupabase = supabaseHero ? await heroFraaSupabase(supabaseHero) : [];
  const kjelde = fraaSupabase.length ? 'Supabase' : 'Keystatic';
  const all = (fraaSupabase.length ? fraaSupabase : await heroFraaKeystatic()).map((h) => {
    const forManad = h.manader.includes(manad);
    return { ...h, forManad, rang: forManad ? 0 : h.standard ? 1 : 2 };
  });
  all.sort((a, b) => a.rang - b.rang || a.rekkjefolgje - b.rekkjefolgje || a.slug.localeCompare(b.slug, 'nb'));
  const iBruk = all.filter((e) => e.forManad || e.manader.length === 0);
  const valde = iBruk.length ? iBruk : all.slice(0, 1);
  if (valde.length) {
    console.info(`[herobilete] frå ${kjelde}, månad ${manad}${test ? ' (testmånad)' : ''}: ${valde.map((e) => `«${e.slug}»`).join(', ')}`);
  }
  return valde;
});

/** The first hero image, also used as the share image (Base.astro). */
export async function getHerobilete() {
  const forste = (await getHerobileta())[0];
  return forste && { image: forste.image, alt: forste.alt };
}

/** One image in the hero (Hero.astro), with its texts in the language of the page. */
export type HeroLysbilete = {
  slug: string;
  image: ImageMetadata;
  /** Where the motif is (percent from left, percent from top), for the crop. Default: the middle. */
  fokus?: [number, number];
  /** Image description. Empty string if the image is decorative. */
  alt: string;
  /** Large text centred on the image (handwriting, Parisienne). Line breaks are kept. */
  vers?: string;
  versLang?: string;
  /** What the image shows and where, bottom right. */
  stad?: string;
  stadLang?: string;
  /** The page about the place, when it exists. The description links to it. */
  href?: string;
  /** Credit line under the description, e.g. «© Name, attgjeve med løyve». */
  kreditt?: string;
  kredittLang?: string;
};

/** The hero images ready for Hero.astro. English pages fall back to the Norwegian text with its own lang. */
export async function heroLysbilete(locale: Locale = 'nn'): Promise<HeroLysbilete[]> {
  const en = locale === 'en';
  const medSide = await staderMedSide();
  return (await getHerobileta()).map((h) => ({
    slug: h.slug,
    image: h.image,
    fokus: h.fokus,
    alt: (en && h.altEn) || h.alt,
    vers: (en && h.versEn) || h.vers || undefined,
    versLang: en && h.versEn ? 'en' : 'nn',
    stad: (en && h.stadEn) || h.stad || undefined,
    stadLang: en && h.stadEn ? 'en' : h.stadLang,
    href: h.lokasjon && medSide.has(h.lokasjon) ? stadHref(h.lokasjon) : undefined,
    kreditt: en ? h.kredittEn : h.kreditt,
    kredittLang: en ? 'en' : 'nn',
  }));
}

// ---------------------------------------------------------------------------
// Singletons: front page («Framsida og nyhende») and settings («Innstillingar»)
// ---------------------------------------------------------------------------
type Heim = NonNullable<Awaited<ReturnType<typeof reader.singletons.heim.read>>>;

/**
 * The singleton «Framsida og nyhende». Every field may be missing (e.g. before the first save in
 * Keystatic), so callers use `?.` and `??` with a fallback.
 */
export const getHeim = eiGong(async (): Promise<Partial<Heim>> => (await reader.singletons.heim.read()) ?? {});

/** A card in the front-page grids (BentoKort.astro), as edited in Keystatic (optional English texts). */
type KortRad = {
  merke?: string; tittel?: string; tekst?: RikTekst; lenkje?: string;
  merkeEn?: string; tittelEn?: string; tekstEn?: RikTekst;
};
/** A card ready for BentoKort. lang is set when the English page falls back to the Norwegian text. */
export type Kort = { merke?: string; tittel?: string; tekst?: RikTekst; lenkje?: string; lang?: 'nn' };

/**
 * Card list from Keystatic without empty rows (a row needs at least a label or a title).
 * In English, each card uses its English texts when it has any, otherwise the Norwegian ones (marked lang="nn").
 */
export function kortFraa(liste: readonly KortRad[] | null | undefined, locale: 'nn' | 'en' = 'nn'): Kort[] {
  return (liste ?? [])
    .filter((k) => k.merke || k.tittel)
    .map((k) => {
      const en = locale === 'en' && Boolean(k.merkeEn || k.tittelEn);
      return {
        merke: en ? k.merkeEn : k.merke,
        tittel: en ? k.tittelEn : k.tittel,
        tekst: en && rikTekstTre(k.tekstEn).length ? k.tekstEn : k.tekst,
        lenkje: k.lenkje,
        lang: locale === 'en' && !en ? ('nn' as const) : undefined,
      };
    });
}

/** Temporary page for «Abonner på nyhende» until the external sign-up address (e.g. Brevo) is set. */
const NYHEITSBREV_MELLOMBELS = '/nyheitsbrev/';

/** The singleton «Innstillingar» with fallbacks, read once per build. */
export const getInnstillingar = eiGong(async () => {
  const i = await reader.singletons.innstillingar.read();
  return {
    epost: i?.epost ?? '',
    orgnr: i?.orgnr ?? '',
    ansvarlegRedaktor: i?.ansvarlegRedaktor ?? '',
    /** The newsletter button's target: the external sign-up page, or the temporary page. */
    nyheitsbrevHref: i?.nyheitsbrevUrl || NYHEITSBREV_MELLOMBELS,
    innmeldingUrl: i?.innmeldingUrl ?? null,
    /** Social-media profiles in editor order (section «folg-oss»); href is null until the address is set. */
    profilar: (i?.sosialeMedium ?? []).map((p) => ({
      plattform: p.plattform,
      plattformNamn: plattformNamn(p.plattform),
      namn: p.namn,
      tekst: p.tekst,
      href: p.url || null,
    })),
  };
});

/** Board, deputies, auditor and nomination committee (/sivle-laget/styret/), in editor order. Empty groups are left out. */
export async function getStyret() {
  const s = await reader.singletons.styret.read();
  const kart = await biletgalleri();
  const gruppe = (id: string, tittel: string, liste: NonNullable<typeof s>['styre'] = []) => ({
    id,
    tittel,
    personar: liste.map((p) => ({ ...p, galleri: velBilete(kart, p.bilete) })),
  });
  return {
    ingress: s?.ingress,
    grupper: [
      gruppe('styre', 'Styre', s?.styre),
      gruppe('vara', 'Varamedlemmer', s?.vara),
      gruppe('revisor', 'Revisor', s?.revisor),
      gruppe('valnemnd', 'Valnemnd', s?.valnemnd),
    ].filter((g) => g.personar.length > 0),
  };
}

/** Build date for «Sist oppdatert» in the footer (style guide §6.4). Display logic, not a content date. */
export const BYGGJEDATO = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Front page: selection and rotation (style guide §9 «Rotation»). Chosen at build time; the nightly
// scheduled build («Planlagd bygging») picks up new weeks and months. Display logic, not a content date.
// ---------------------------------------------------------------------------
/** Today's date in Norwegian time as YYYY-MM-DD. */
export function idagOslo(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(now);
}

/** ISO week number for a date (YYYY-MM-DD). */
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
  const kandidatar = (pool.length ? pool : alle).map((s) => ({ ...s, manader: s.entry.manader, dag: s.entry.dag }));
  const valt = festa ?? vekasSitat(kandidatar, idagOslo());
  if (!valt) return undefined;
  // The poem or story the quote is from; undefined when not set or not on the site (then no link).
  const tekstside = (await alleTekstar()).find((t) => t.slug === valt.entry.kjelde);
  return { slug: valt.slug, ...valt.entry, tekstside };
}

/** Texts in the front-page rotation; if none are ticked, all poems are used. */
async function rotasjonsTekstar() {
  // Per Sivle only: the library also holds texts by other authors.
  // Translations are left out: the front page shows Sivle in the original language.
  // So are modernised and incomplete versions when the original text is on the site.
  const alle = (await getTekster()).filter((t) => t.forfattar === PER_SIVLE && !t.original && !t.originaltekst);
  const valde = alle.filter((t) => t.iRotasjon);
  // Without a selection: poems only. The preview shows the first lines, which in prose are whole paragraphs.
  return (valde.length ? valde : alle.filter((t) => t.type === 'dikt')).sort((a, b) => a.slug.localeCompare(b.slug, 'nb'));
}

/** «Månadens dikt»: the pinned poem, otherwise one from the rotation chosen by year and month. */
export async function getManadensDikt() {
  const heim = await getHeim();
  const idag = idagOslo();
  const manad = Number(idag.slice(5, 7));
  const tekstar = await rotasjonsTekstar();
  const dikt = tekstar.filter((t) => t.type === 'dikt');
  const festa = heim.manadensDikt ? (await alleTekstar()).find((t) => t.slug === heim.manadensDikt) : undefined;
  const valt = festa ?? velFraa(dikt, Number(idag.slice(0, 4)) * 12 + manad);
  if (!valt) return undefined;
  return { ...valt, manadsnamn: MANADSNAMN[manad - 1], forsteStrofe: valt.strofer[0] ?? [] };
}

/** «Smakebit»: the first four lines of a text from the rotation, chosen by ISO week. */
export async function getSmakebit() {
  const tekstar = await rotasjonsTekstar();
  const dikt = await getManadensDikt();
  // Not the same text as Månadens dikt when there are others.
  const pool = tekstar.length > 1 ? tekstar.filter((t) => t.slug !== dikt?.slug) : tekstar;
  const valt = velFraa(pool, isoVeke(idagOslo()));
  if (!valt) return undefined;
  const linjer = valt.strofer.flat().map((l) => l.trim()).filter(Boolean).slice(0, 4);
  // Strip punctuation at the end of the last line, so «…» does not become «.…».
  if (linjer.length) linjer[linjer.length - 1] = linjer[linjer.length - 1].replace(/[\s.,;:!?–-]+$/, '');
  return { slug: valt.slug, title: valt.title, language: valt.language, linjer };
}

export const MINNESMERKE_TYPE: Record<string, string> = {
  fodestad: 'Fødestaden',
  minnesmerke: 'Minnesmerke',
  grav: 'Grav',
  stad: 'Stad',
};

/** Address of the page about a place («Minnesmerke og stader»). The page is a «Side» in Keystatic with this «Adresse». */
export const stadHref = (slug: string) => `/minnesmerke/${slug}/`;

/** Slugs of the places that have a page of their own. Links to a place are only shown for these. */
const staderMedSide = eiGong(async (): Promise<Set<string>> => {
  const sider = new Set((await getSider()).map((s) => s.href));
  return new Set((await reader.collections.minnesmerke.list()).filter((slug) => sider.has(stadHref(slug))));
});

export async function getStader() {
  const alle = await reader.collections.minnesmerke.all();
  const framheva = alle
    .filter((m) => m.entry.framheva)
    .sort((a, b) => (a.entry.rekkjefolgje ?? 999) - (b.entry.rekkjefolgje ?? 999) || a.slug.localeCompare(b.slug, 'nb'))
    .slice(0, 4);
  const kart = await biletgalleri();
  const medSide = await staderMedSide();
  return {
    tal: alle.length,
    framheva: framheva.map((m) => ({ slug: m.slug, ...m.entry, href: medSide.has(m.slug) ? stadHref(m.slug) : '/minnesmerke/alle/', galleri: velBilete(kart, m.entry.bilete, { altOverstyring: m.entry.alt }) })),
  };
}

/** Timeline events in chronological order, without those marked «Ikkje vis på nettstaden enno». Linked texts and books are resolved. */
export const getTidslinje = eiGong(async () => {
  const [alle, tekster, utgivelser] = await Promise.all([reader.collections.tidslinje.all(), getTekster(), getUtgivelser()]);
  const tekstkart = new Map(tekster.map((t) => [t.slug, t]));
  const bokkart = new Map(utgivelser.map((u) => [u.slug, u]));
  return alle
    .filter((h) => !h.entry.skjult)
    .map(({ slug, entry }) => ({
      slug,
      ...entry,
      ar: entry.ar ?? 0,
      lenkjer: [
        ...entry.tekster.flatMap((s) => {
          const t = s ? tekstkart.get(s) : undefined;
          return t ? [{ namn: t.title, href: `/dikt/${t.slug}/`, lang: LANG_ATTR[t.language] }] : [];
        }),
        ...entry.utgivelser.flatMap((s) => {
          const u = s ? bokkart.get(s) : undefined;
          return u ? [{ namn: `Om boka «${u.title.replace(/\.$/, '')}»`, href: `/utgjevingar/${u.slug}/`, lang: undefined }] : [];
        }),
        ...entry.lenkjer.map((l) => ({ namn: l.namn, href: l.url, lang: undefined })),
      ].filter((l) => TRYGG_LENKJE.test(l.href)),
      kjelder: entry.kjelder.map((k) => ({ namn: k.namn, href: TRYGG_LENKJE.test(k.url) ? k.url : undefined })),
    }))
    .sort((a, b) => a.ar - b.ar || (a.manad ?? 13) - (b.manad ?? 13) || (a.dag ?? 32) - (b.dag ?? 32) || a.slug.localeCompare(b.slug, 'nb'));
});
/** Internal address or http(s). Anything else typed in a plain address field is ignored. */
const TRYGG_LENKJE = /^(\/(?!\/)|https?:\/\/)/i;
export type Hending = Awaited<ReturnType<typeof getTidslinje>>[number];

// Events: annual events repeat on the same date or the same weekday in the month (src/lib/gjentaking.ts).
export type Forekomst = {
  slug: string;
  id: string;
  tittel: string;
  dato: string;
  sluttDato: string | null;
  klokkeslett: string;
  stad: string;
  ingress: RikTekst;
  /** Image from the image library, with alt text. */
  galleri?: GalleriBilete;
  arleg: boolean;
};

function dagarMellom(a: string, b: string) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
}
function leggTilDagar(dato: string, n: number) {
  const d = new Date(`${dato}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** All occurrences between fra and til (both inclusive), sorted by date. Entries with a later «Publiser frå» are left out. */
export async function getForekomstar(fra: string, til: string): Promise<Forekomst[]> {
  const alle = (await reader.collections.kalender.all()).filter(({ entry }) => erSynleg(entry));
  const kart = await biletgalleri();
  const ut: Forekomst[] = [];
  for (const { slug, entry: e } of alle) {
    const lengd = e.slutt && e.slutt > e.start ? dagarMellom(e.start, e.slutt) : 0;
    const arleg = e.gjentak !== 'ingen';
    const flytt = e.gjentak === 'vekedag' ? sameVekedag : sameDato;
    const forsteAar = Number(e.start.slice(0, 4));
    const aar = arleg
      ? Array.from({ length: Number(til.slice(0, 4)) - forsteAar + 1 }, (_, i) => forsteAar + i).filter(
          (y) => !e.gjentakTil || y <= e.gjentakTil,
        )
      : [forsteAar];
    for (const y of aar) {
      const dato = arleg ? flytt(e.start, y) : e.start;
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
        ingress: e.ingress,
        galleri: velBilete(kart, e.bilete, { altOverstyring: e.alt }),
        arleg,
      });
    }
  }
  return ut.sort((a, b) => a.dato.localeCompare(b.dato) || a.tittel.localeCompare(b.tittel, 'nb'));
}

/** Upcoming events (including ongoing ones) for the next 12 months, sorted by date. */
export async function getArrangement() {
  const idag = idagOslo();
  const omEitAar = `${Number(idag.slice(0, 4)) + 1}${idag.slice(4)}`;
  return { komande: await getForekomstar(idag, omEitAar) };
}

export async function getOpplegg() {
  const kart = await biletgalleri();
  return (await reader.collections.opplegg.all())
    .filter((o) => o.entry.framheva)
    .sort((a, b) => a.slug.localeCompare(b.slug, 'nb'))
    .slice(0, 3)
    .map(({ slug, entry }) => ({ slug, ...entry, galleri: velBilete(kart, entry.bilete, { altOverstyring: entry.alt }) }));
}

export const TRINN: Record<string, string> = { '1-4': '1.–4. trinn', '5-7': '5.–7. trinn', '8-10': '8.–10. trinn', vgs: 'Vidaregåande' };

/**
 * «Sider» with their address: the field «Adresse» (e.g. /sivle-laget/vedtekter/) when set, otherwise /<slug>/.
 * The address is normalised to start and end with "/".
 */
export async function getSider() {
  const all = await reader.collections.sider.all();
  return all.map(({ slug, entry }) => {
    const sti = (entry.adresse ?? '').trim().replace(/^\/+|\/+$/g, '');
    return { slug, ...entry, href: sti ? `/${sti}/` : `/${slug}/` };
  });
}

/** «Omtalar og minneord» in the editors' order («Plass i lista»), then by title. */
export async function getOmtalar() {
  const all = await reader.collections.omtalar.all();
  const kart = await biletgalleri();
  return all
    .map(({ slug, entry }) => ({
      slug,
      ...entry,
      href: `/per-sivle/omtalar/${slug}/`,
      galleri: velBilete(kart, entry.bilete, { altOverstyring: entry.bileteAlt }),
    }))
    .sort((a, b) => (a.rekkefolge ?? 1e9) - (b.rekkefolge ?? 1e9) || a.title.localeCompare(b.title, 'nb'));
}

/**
 * The contents of a publication, in the order the texts have in this particular publication.
 * Entries without `tekst` are titles that are not in the digital library (`innhaldUtanTekst`).
 */
export async function getInnholdIUtgivelse(utgivelseSlug: string) {
  const tekster = await getTekster();
  const utanTekst = (await getUtgivelser()).find((u) => u.slug === utgivelseSlug)?.innhaldUtanTekst ?? [];
  return [
    ...tekster.flatMap((t) =>
      t.utgivelser
        .filter((u) => u.utgivelse === utgivelseSlug)
        .map((u) => ({ tekst: t, tittel: t.title, rekkefolge: u.rekkefolge ?? 0, side: u.side, hovedkilde: u.hovedkilde })),
    ),
    ...utanTekst.map((u) => ({ tekst: undefined, tittel: u.tittel, rekkefolge: u.rekkefolge ?? 0, side: u.side, hovedkilde: false })),
  ].sort((a, b) => a.rekkefolge - b.rekkefolge);
}

/** Normalises line endings (CRLF/CR to LF) and trims the text. */
const normaliser = (tekst: string) => tekst.replace(/\r\n?/g, '\n').trim();

/** Splits a text into blocks (stanzas/paragraphs) and lines. Keeps the line breaks in poems. */
export function splitBlocks(body: string): string[][] {
  return normaliser(body)
    .split(/\n{2,}/)
    .map((block) => block.split('\n'));
}

/** Non-empty, trimmed lines of a multi-line field (hero text, quote). */
export function tekstlinjer(tekst: string | null | undefined): string[] {
  return normaliser(tekst ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}
