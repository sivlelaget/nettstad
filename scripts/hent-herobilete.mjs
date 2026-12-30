// @ts-check
/**
 * Fetches the hero images for the front page from Supabase before the site is built (see "build" in
 * package.json): the rows in the table `images` with folder `hero`, and their files in the bucket
 * `public-media`. Writes src/assets/supabase/hero.json and src/assets/supabase/hero/<slug>.jpg (both ignored by
 * Git), which src/lib/content.ts reads (getHerobileta).
 *
 *  - Runs only at build time. Visitors never contact Supabase, and the site keeps working if the project is
 *    paused or down.
 *  - Needs the environment variable SUPABASE_PUBLISHABLE_KEY. Without it, or if the read fails or gives no
 *    usable image, no list is written and the site uses the images in Keystatic («Herobilete») instead. The
 *    build never stops because of Supabase; the log says which list was used.
 *  - The files are scaled to at most 3200 px and saved without metadata (EXIF, GPS).
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PROSJEKT = 'https://rrdzzryeciyeewxvzzcq.supabase.co';
const BUCKET = 'public-media';
const MAPPE = 'src/assets/supabase';
const MAKS_BREIDD = 3200;
/** Narrower images look soft on large screens. Only a warning in the log. */
const MIN_BREIDD = 2400;
/** Only columns visitors may read. The database refuses the internal ones. */
const FELT =
  'slug,storage_path,alt,alt_en,credit,licence,licence_en,quote,quote_en,description,description_en,months,is_default,sort_order,location,focus_x,focus_y';

/** @param {string} tekst */
const logg = (tekst) => console.info(`[supabase] ${tekst}`);
/** @param {string} tekst */
const varsle = (tekst) => console.warn(`[supabase] ${tekst}`);

/**
 * Fetch with a time limit and two more attempts.
 * @param {string} url
 * @param {Record<string, string>} [headers]
 */
async function hent(url, headers = {}) {
  for (let forsok = 1; ; forsok++) {
    try {
      const svar = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
      return svar;
    } catch (feil) {
      if (forsok === 3) throw feil;
      await new Promise((r) => setTimeout(r, forsok * 1000));
    }
  }
}

/** @param {string} nokkel */
async function hentHero(nokkel) {
  const { default: sharp } = await import('sharp');
  const sok = new URLSearchParams({ select: FELT, folder: 'eq.hero', storage_path: 'not.is.null', order: 'sort_order,slug' });
  /** @type {Array<Record<string, any>>} */
  const rader = await (await hent(`${PROSJEKT}/rest/v1/images?${sok}`, { apikey: nokkel })).json();
  await mkdir(join(MAPPE, 'hero'), { recursive: true });
  /** @type {Array<Record<string, any>>} */
  const ferdige = [];
  for (const { storage_path, ...rad } of rader) {
    try {
      // The slug becomes a file name, so check it here too, not only in the database.
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(rad.slug)) throw new Error('ugyldig slug');
      const sti = String(storage_path).split('/').map(encodeURIComponent).join('/');
      const svar = await hent(`${PROSJEKT}/storage/v1/object/public/${BUCKET}/${sti}`);
      const fil = join(MAPPE, 'hero', `${rad.slug}.jpg`);
      // rotate(): applies the camera's orientation before the metadata is dropped.
      const { width } = await sharp(Buffer.from(await svar.arrayBuffer()))
        .rotate()
        .resize({ width: MAKS_BREIDD, withoutEnlargement: true })
        .jpeg({ quality: 88, mozjpeg: true })
        .toFile(fil);
      if (width < MIN_BREIDD) varsle(`«${rad.slug}» er berre ${width} px breitt (tilrådd: minst ${MIN_BREIDD}).`);
      ferdige.push({ ...rad, fil: `/${fil.replaceAll('\\', '/')}` });
    } catch (feil) {
      varsle(`Hoppar over herobiletet «${rad.slug}» (${storage_path}): ${feil instanceof Error ? feil.message : feil}`);
    }
  }
  return ferdige;
}

try {
  process.loadEnvFile(); // local .env; Netlify sets the variables itself
} catch {
  // no .env file
}

// Always start empty, so an old list from an earlier build is never used.
await rm(MAPPE, { recursive: true, force: true });

const nokkel = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
if (!nokkel) {
  logg('SUPABASE_PUBLISHABLE_KEY er ikkje sett: brukar herobileta i Keystatic.');
} else if (!nokkel.startsWith('sb_publishable_')) {
  // A secret key would bypass the access rules and must never be used here.
  varsle('SUPABASE_PUBLISHABLE_KEY må byrje med «sb_publishable_». Brukar herobileta i Keystatic.');
} else {
  try {
    const bilete = await hentHero(nokkel);
    if (bilete.length) {
      await writeFile(join(MAPPE, 'hero.json'), JSON.stringify(bilete, null, 2));
      logg(`${bilete.length} herobilete henta: ${bilete.map((b) => b.slug).join(', ')}`);
    } else {
      varsle('Ingen brukbare herobilete i Supabase: brukar herobileta i Keystatic.');
    }
  } catch (feil) {
    varsle(`Fekk ikkje lese herobileta (${feil instanceof Error ? feil.message : feil}): brukar herobileta i Keystatic.`);
  }
}
