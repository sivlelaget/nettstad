// @ts-check
/**
 * Writes dist/_redirects: permanent (301) forwarding from addresses on the old sivlelaget.no to the
 * new pages. Runs after `astro build` (see "build" in package.json). Netlify reads dist/_redirects in
 * addition to netlify.toml.
 *
 * Source: the field «Gammal adresse» (legacyUrl) on articles (/artiklar/<slug>/), texts (/dikt/<slug>/),
 * «Omtalar og minneord» (/per-sivle/omtalar/<slug>/) and «Sider» (their «Adresse», else /<slug>/), plus a
 * few fixed rules for old pages that are not content (FASTE below). Only addresses on sivlelaget.no are used; placeholders such as example.org are
 * skipped. A rule is written only when the target page was actually built, so articles scheduled
 * for later never forward to a missing page.
 *
 * The rules take effect when sivlelaget.no points to Netlify (domain switch, docs/status.md).
 * Netlify matches with and without a trailing slash, and only when no file exists at the old path.
 */
import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = 'dist';
const GAMLE_VERTAR = new Set(['sivlelaget.no', 'www.sivlelaget.no']);
const SAMLINGAR = [
  { mappe: 'src/content/artikler', prefiks: '/artiklar/' },
  { mappe: 'src/content/tekster', prefiks: '/dikt/' },
  { mappe: 'src/content/omtalar', prefiks: '/per-sivle/omtalar/' },
  { mappe: 'src/content/sider', prefiks: '/' },
];
/** Old pages that are lists or indexes rather than content entries: old path → new path. */
const FASTE = [
  ['/Per_Sivle/Omtalar_og_minneord_om_Per_Sivle', '/per-sivle/omtalar/'],
  ['/Medlem/Bli_medlem', '/bli-medlem/'],
  ['/Kontakt/Kontakt_Oss', '/sivle-laget/kontakt/'],
  ['/Kontakt/Kontaktskjema', '/sivle-laget/kontakt/'],
  ['/Kontakt/Styret', '/sivle-laget/styret/'],
  ['/Kontakt/Valnemnd', '/sivle-laget/styret/'],
  ['/Sivle-laget/Medlemsblad', '/aktuelt/gamla-marta/'],
  // The old page «Ingegerd» held a duplicate of «Præsident Krüger», removed 1 January 2027.
  ['/Per_Sivle/Bibliotek/Ingegerd', '/dikt/praesident-krueger/'],
  ['/dikt/praesident-kruger', '/dikt/praesident-krueger/'],
];

/** Addresses this site used until January 2027, before they were changed to Nynorsk. Old slugs are unchanged. */
const OMDOYPTE = [
  ['/artikler/*', '/artiklar/:splat'],
  ['/en/artikler/*', '/en/artiklar/:splat'],
  ['/utgivelser/*', '/utgjevingar/:splat'],
  ['/en/utgivelser/*', '/en/utgjevingar/:splat'],
  ['/filer/utgivelser/*', '/filer/utgjevingar/:splat'],
  // The poem «Vinter» was renamed «Vinteren» 2 January 2027.
  ['/dikt/vinter', '/dikt/vinteren/'],
  // Titles corrected to the spelling in «Dikt i samling» (1978).
  ['/dikt/til-bjornestjerne-bjornson', '/dikt/til-bjornstjerne-bjornson/'],
  ['/dikt/aslak-fitjeskalle', '/dikt/aslak-fitjaskalle/'],
];

/** @param {string} sti */
const finst = (sti) => access(sti).then(() => true, () => false);

/**
 * Old news articles all share one path and differ only by query string
 * (/informasjon/nyheter/vis/?T=<title>&ID=<id>&af=1&). Netlify cannot match a literal query value, so
 * the ID is captured into a path first (/artiklar/gammal/<id>) and that path forwards to the article.
 */
const NYHEIT_STI = '/informasjon/nyheter/vis';
/** @type {Map<string, string>} old Styreweb article ID → new path */
const nyheiter = new Map();

/** @type {Map<string, string>} old path → new path */
const reglar = new Map();
let hoppaOver = 0;

for (const { mappe, prefiks } of SAMLINGAR) {
  for (const fil of (await readdir(mappe)).filter((f) => /\.(mdoc|md|yaml|json)$/.test(f)).sort()) {
    const slug = fil.replace(/\.\w+$/, '');
    const tekst = await readFile(join(mappe, fil), 'utf8');
    const m = tekst.match(/^legacyUrl:\s*"?([^"\n]+?)"?\s*$/m) ?? tekst.match(/"legacyUrl":\s*"([^"]+)"/);
    if (!m) continue;
    /** @type {URL} */
    let gammal;
    try {
      gammal = new URL(m[1].trim());
    } catch {
      console.warn(`[redirects] Ugyldig gammal adresse i ${mappe}/${fil}: ${m[1]}`);
      continue;
    }
    if (!GAMLE_VERTAR.has(gammal.hostname)) continue;
    // «Sider» may have their own address («Adresse»), e.g. /sivle-laget/vedtekter/.
    const adresse = tekst.match(/^adresse:\s*"?([^"\n]+?)"?\s*$/m)?.[1].replace(/^\/+|\/+$/g, '');
    const ny = adresse ? `/${adresse}/` : `${prefiks}${slug}/`;
    if (!(await finst(join(DIST, ny, 'index.html')))) {
      hoppaOver++;
      continue;
    }
    const fraa = gammal.pathname.replace(/\/+$/, '') || '/';
    if (fraa === '/') continue;
    if (fraa.toLowerCase() === NYHEIT_STI) {
      const id = gammal.searchParams.get('ID');
      if (id && /^\d+$/.test(id)) nyheiter.set(id, ny);
      continue;
    }
    // Lower-case variant for links typed in other casing; percent escapes stay upper-case (%C3%A5).
    const smaa = fraa.toLowerCase().replace(/%[0-9a-f]{2}/g, (e) => e.toUpperCase());
    const tidlegare = reglar.get(smaa);
    if (tidlegare && tidlegare !== ny) {
      console.warn(`[redirects] ${fraa} er gammal adresse for både ${tidlegare} og ${ny}. Brukar ${tidlegare}.`);
      continue;
    }
    reglar.set(smaa, ny);
    // Keep the original spelling too: the old site used capitals (/Per_Sivle/Bibliotek/...).
    if (fraa !== smaa) reglar.set(fraa, ny);
  }
}

for (const [fraa, til] of FASTE) {
  if (!(await finst(join(DIST, til, 'index.html')))) continue;
  const smaa = fraa.toLowerCase();
  if (!reglar.has(smaa)) reglar.set(smaa, til);
  if (!reglar.has(fraa)) reglar.set(fraa, til);
}

const linjer = [...reglar].sort(([a], [b]) => a.localeCompare(b)).map(([fraa, til]) => `${fraa}  ${til}  301`);
if (nyheiter.size) {
  // A rule with query parameters matches only when the request has exactly those parameters, so the
  // usual combinations are listed. Order matters: Netlify uses the first rule that matches.
  for (const q of ['T=:t ID=:id af=:af', 'ID=:id af=:af', 'T=:t ID=:id', 'ID=:id']) {
    linjer.push(`${NYHEIT_STI}  ${q}  /artiklar/gammal/:id  301`);
  }
  linjer.push(`${NYHEIT_STI}  /artiklar/  301`, '/informasjon/nyheter  /artiklar/  301');
  for (const [id, til] of [...nyheiter].sort(([a], [b]) => Number(a) - Number(b))) {
    linjer.push(`/artiklar/gammal/${id}  ${til}  301`);
  }
}
for (const [fraa, til] of OMDOYPTE) linjer.push(`${fraa}  ${til}  301`);

// Keep any rules another step already wrote (e.g. an adapter) and put ours after them. Astro does not
// always empty dist/, so our own block from an earlier run is cut away first.
const MERKE = '# Generated by scripts/redirects.mjs from «Gammal adresse».';
const fil = join(DIST, '_redirects');
const andre = (await finst(fil)) ? (await readFile(fil, 'utf8')).split(MERKE)[0].trimEnd() : '';
await writeFile(fil, `${andre ? `${andre}\n\n` : ''}${MERKE}\n${linjer.join('\n')}\n`);
console.log(
  `[redirects] ${linjer.length} vidaresendingar i _redirects` +
    (hoppaOver ? ` (${hoppaOver} hoppa over: sida er ikkje bygd)` : ''),
);
