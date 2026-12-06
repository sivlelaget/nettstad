import { createReader } from '@keystatic/core/reader';
import Markdoc, { type Node as MarkdocNode } from '@markdoc/markdoc';
import type { ImageMetadata } from 'astro';
import keystaticConfig from '../../keystatic.config';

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
export async function renderMarkdoc(
  content: () => Promise<{ node: unknown }>,
): Promise<string> {
  const { node } = await content();
  // Keystatic bruker sin egen kopi av Markdoc-typene, så vi må caste her.
  return Markdoc.renderers.html(Markdoc.transform(node as MarkdocNode));
}

// ---------------------------------------------------------------------------
// Samlinger
// ---------------------------------------------------------------------------
export async function getArtikler() {
  const all = await reader.collections.artikler.all();
  return all
    .map(({ slug, entry }) => ({ slug, ...entry }))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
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
  };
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
