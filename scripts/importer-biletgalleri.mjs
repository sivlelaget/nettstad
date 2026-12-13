/**
 * One-off migration: moves images used in content (articles, pages, omtalar) into the image library
 * («Biletgalleri», src/content/bilete/ + src/assets/bilete/<slug>/) and points the content at it.
 *
 *  - Identical files (same bytes) become one library entry, used from every place.
 *  - Photo PNGs (opaque, over 400 kB) are converted to JPEG (q85). Other files are moved unchanged.
 *  - Article `cover` becomes `hovudbilete: <slug>`; inline images become the block «Bilete frå galleriet»;
 *    album items point to the library.
 *  - Alt text was empty in all imported content, so the entries get an empty alt for the editors to fill in.
 *    Credit («Foto») is not guessed.
 *
 * Run from the repository root: node scripts/importer-biletgalleri.mjs. Safe to re-run: content that no longer
 * points to src/assets/<collection>/ is left alone. Hero images (herobilete) are not part of this step.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

const SAMLINGAR = ['artikler', 'sider', 'omtalar'];
const STI = /\/src\/assets\/(?:artikler|sider|omtalar)\/[^\s)"']+/g;
const DATO = '12.12.2026';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('[biletgalleri] sharp manglar: PNG vert flytt utan konvertering.');
}

const tittelAv = (tekst) => ((tekst.match(/^title:\s*"?(.*?)"?\s*$/m) ?? [])[1] ?? '').replace(/\\"/g, '"');

// 1. Every content file and the image paths it uses, in order.
const filer = [];
for (const samling of SAMLINGAR) {
  const mappe = `src/content/${samling}`;
  if (!existsSync(mappe)) continue;
  for (const namn of readdirSync(mappe).filter((f) => f.endsWith('.mdoc')).sort()) {
    const sti = join(mappe, namn);
    const tekst = readFileSync(sti, 'utf8');
    const bruk = [...new Set(tekst.match(STI) ?? [])];
    if (bruk.length) filer.push({ sti, slug: namn.replace(/\.mdoc$/, ''), tittel: tittelAv(tekst), tekst, bruk });
  }
}

// 2. One library entry per unique file (by content hash).
const perHash = new Map();
const perSti = new Map();
for (const f of filer) {
  const nye = f.bruk.filter((p) => {
    const hash = createHash('sha256').update(readFileSync(p.slice(1))).digest('hex');
    perSti.set(p, hash);
    return !perHash.has(hash);
  });
  nye.forEach((p, i) => {
    const hash = perSti.get(p);
    if (perHash.has(hash)) return;
    const nr = nye.length > 1 ? i + 1 : 0;
    perHash.set(hash, {
      slug: nr ? `${f.slug}-${nr}` : f.slug,
      tittel: nr ? `${f.tittel} (${nr})` : f.tittel,
      kjelde: p,
      fraa: f.tittel,
    });
  });
}

// 3. Move (and convert) files, write the entries.
const nyttSti = new Map();
let konvertert = 0;
for (const [hash, e] of perHash) {
  const inn = e.kjelde.slice(1);
  const ext = extname(inn).toLowerCase();
  const mappe = `src/assets/bilete/${e.slug}`;
  mkdirSync(mappe, { recursive: true });
  let ut = join(mappe, basename(inn));
  if (sharp && ext === '.png' && readFileSync(inn).length > 400_000 && (await sharp(inn).stats()).isOpaque) {
    ut = join(mappe, basename(inn, ext) + '.jpg');
    await sharp(inn).jpeg({ quality: 85, mozjpeg: true }).toFile(ut);
    konvertert++;
  } else {
    writeFileSync(ut, readFileSync(inn));
  }
  e.fil = '/' + ut;
  mkdirSync('src/content/bilete', { recursive: true });
  const data = {
    title: e.tittel,
    fil: e.fil,
    alt: '',
    kjelde: `Den gamle nettstaden, «${e.fraa}»`,
    merknad: `Importert ${DATO}. Manglar alternativ tekst og foto/opphav.`,
  };
  writeFileSync(`src/content/bilete/${e.slug}.json`, JSON.stringify(data, null, 2) + '\n');
  for (const [p, h] of perSti) if (h === hash) nyttSti.set(p, e.slug);
}

// 4. Point the content at the library.
const attr = (k, v) => (v ? ` ${k}=${JSON.stringify(v)}` : '');
for (const f of filer) {
  let t = f.tekst;
  for (const p of f.bruk) {
    const slug = nyttSti.get(p);
    const re = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t
      .replace(new RegExp(`^cover:\\s*${re}\\s*$`, 'm'), `hovudbilete: ${slug}`)
      .replace(
        new RegExp(`!\\[([^\\]]*)\\]\\(${re}(?:\\s+"([^"]*)")?\\)`, 'g'),
        (_, alt, tittel) => `{% galleribilete bilete="${slug}"${attr('alt', alt)}${attr('bilettekst', tittel)} /%}`,
      )
      .replace(new RegExp(`bilete: "${re}", alt: ""`, 'g'), `bilete: "${slug}"`)
      .replace(new RegExp(`bilete: "${re}"`, 'g'), `bilete: "${slug}"`);
  }
  t = t.replace(/^coverAlt:/m, 'hovudbileteAlt:');
  const att = t.match(STI);
  if (att) throw new Error(`${f.sti}: ${att.join(', ')} vart ikkje flytt.`);
  writeFileSync(f.sti, t);
}

// 5. Remove the old files and empty folders.
for (const p of perSti.keys()) {
  const fil = p.slice(1);
  if (existsSync(fil)) rmSync(fil);
  const mappe = dirname(fil);
  if (existsSync(mappe) && readdirSync(mappe).length === 0) rmSync(mappe, { recursive: true });
}

console.info(
  `[biletgalleri] ${perSti.size} bilete i ${filer.length} filer → ${perHash.size} oppføringar (${perSti.size - perHash.size} like), ${konvertert} PNG → JPEG.`,
);
