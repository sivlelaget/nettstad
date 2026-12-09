#!/usr/bin/env node
/**
 * One-off import of news articles exported from the old site (Styreweb) as .md files with a `bilete/`
 * folder into the Keystatic collection «Artikler» (src/content/artikler/*.mdoc).
 *
 * Usage: node scripts/importer-artiklar.mjs <folder with .md files> [--overwrite]
 *
 * Per file:
 *  - `title`, `published` (date part → publishedAt), `source_url` (→ legacyUrl, used by scripts/redirects.mjs).
 *  - `main_image` → cover, when it is at least 600 px wide (smaller logos stay in the text). The same
 *    image at the top of the text is dropped, since the article page shows the cover above the text.
 *  - Images are copied to src/assets/artikler/<slug>/ with ASCII file names. Two or more images in a row
 *    become an Album block. Image size is read with ImageMagick `identify` (must be installed).
 *  - Links to old sivlelaget.no pages that are now imported (articles, texts, omtalar, sider) become
 *    internal links. Other links are kept as they are.
 *  - `<br>` in table cells becomes a Markdoc hard break, `&nbsp;` becomes U+00A0, HTML comments are dropped.
 *  - Språkform is a guess from common nynorsk/bokmål words. Ingress and alt texts are left empty
 *    (no invented text); editors fill them in.
 *
 * Existing files are skipped unless --overwrite is given, so editors' changes are not lost.
 * Strip EXIF/GPS from the copied images afterwards (CLAUDE.md), e.g. `mogrify -strip`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [dir, ...flags] = process.argv.slice(2);
if (!dir) {
  console.error('Bruk: node scripts/importer-artiklar.mjs <mappe> [--overwrite]');
  process.exit(1);
}
const overwrite = flags.includes('--overwrite');
const outDir = path.resolve('src/content/artikler');
const assetDir = path.resolve('src/assets/artikler');
const MIN_COVER_WIDTH = 600;

/** Same rules as Keystatic's default slug (@sindresorhus/slugify with Norwegian letters). */
function slugify(s) {
  return s
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'aa')
    .replace(/ü/g, 'ue')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFrontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*?)\s*(#.*)?$/);
    if (!kv) continue;
    let v = kv[2];
    if (/^".*"$/.test(v)) {
      try {
        v = JSON.parse(v);
      } catch {
        v = v.slice(1, -1);
      }
    }
    fm[kv[1]] = v === 'null' ? null : v;
  }
  return { fm, rest: text.slice(m[0].length) };
}

/** YAML scalar: plain when safe, otherwise double-quoted (JSON escapes are valid YAML). */
function yaml(v) {
  return /^[\w\/][\w .\/-]*$/.test(v) && !/^\d+$/.test(v) && !/[ ]$/.test(v) ? v : JSON.stringify(v);
}

/** Old page address → key used for matching links: lower-case path, or nyheit:<ID> for articles. */
function legacyKey(url) {
  let u;
  try {
    u = new URL(url.replace(/&amp;/g, '&'));
  } catch {
    return null;
  }
  if (!/(^|\.)sivlelaget\.no$/.test(u.hostname)) return null;
  const p = u.pathname.replace(/\/+$/, '').toLowerCase();
  if (p === '/informasjon/nyheter/vis') return u.searchParams.get('ID') ? `nyheit:${u.searchParams.get('ID')}` : null;
  return p || null;
}

// Map of old addresses → new internal paths, from the content already in the repo.
const SAMLINGAR = [
  ['src/content/tekster', '/dikt/'],
  ['src/content/omtalar', '/per-sivle/omtalar/'],
  ['src/content/sider', '/'],
];
// Old menu pages that have a new address but no content entry (also in FASTE in scripts/redirects.mjs).
const nyAdresse = new Map([
  ['/medlem/bli_medlem', '/bli-medlem/'],
  ['/kontakt/kontakt_oss', '/sivle-laget/kontakt/'],
  ['/kontakt/kontaktskjema', '/sivle-laget/kontakt/'],
  ['/sivle-laget/medlemsblad', '/aktuelt/gamla-marta/'],
]);
for (const [mappe, prefiks] of SAMLINGAR) {
  for (const fil of fs.readdirSync(mappe).filter((f) => /\.(mdoc|yaml|json)$/.test(f))) {
    const tekst = fs.readFileSync(path.join(mappe, fil), 'utf8');
    const m = tekst.match(/^legacyUrl:\s*"?([^"\n]+?)"?\s*$/m);
    const key = m && legacyKey(m[1]);
    if (!key) continue;
    const adresse = tekst.match(/^adresse:\s*"?([^"\n]+?)"?\s*$/m)?.[1].replace(/^\/+|\/+$/g, '');
    nyAdresse.set(key, adresse ? `/${adresse}/` : `${prefiks}${fil.replace(/\.\w+$/, '')}/`);
  }
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const parsed = [];
for (const file of files) {
  const p = parseFrontMatter(fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n'));
  if (!p || !p.fm.title) {
    console.warn(`Hoppar over ${file}: manglar front matter`);
    continue;
  }
  const slug = slugify(p.fm.title);
  parsed.push({ file, slug, ...p });
  const key = p.fm.source_url && legacyKey(p.fm.source_url);
  if (key) nyAdresse.set(key, `/artikler/${slug}/`);
}

const NN = /\b(ikkje|eg|frå|kva|berre|mykje|noko|eit|dei|korleis|heile|vore|òg|hjå|sjølv|meir|kvar)\b/gi;
const NB = /\b(ikke|jeg|fra|hva|bare|mye|noe|et|de|hvordan|hele|vært|også|hos|selv|mer|hver)\b/gi;
function spraak(text) {
  const nn = (text.match(NN) ?? []).length;
  const nb = (text.match(NB) ?? []).length;
  return nb > nn ? 'nb' : 'nn';
}

function bildeBredde(fil) {
  try {
    return Number(execFileSync('identify', ['-format', '%w', `${fil}[0]`]).toString().trim());
  } catch {
    return 0;
  }
}

function fileName(src) {
  const ext = path.extname(src).toLowerCase().replace('.jpeg', '.jpg');
  return `${slugify(path.basename(src, path.extname(src)))}${ext}`;
}

const IMG_LINE = /^!\[([^\]]*)\]\(<?([^>)]+)>?\)\s*$/;
let written = 0;
const seen = new Set();

for (const { file, slug, fm, rest } of parsed) {
  if (seen.has(slug)) {
    console.warn(`Hoppar over ${file}: slug «${slug}» finst alt`);
    continue;
  }
  seen.add(slug);
  const out = path.join(outDir, `${slug}.mdoc`);
  if (fs.existsSync(out) && !overwrite) {
    console.log(`Finst: ${slug}.mdoc`);
    continue;
  }

  // Copy images used by this article.
  const kopiert = new Map();
  const kopier = (src) => {
    if (kopiert.has(src)) return kopiert.get(src);
    const fra = path.join(dir, src);
    if (!fs.existsSync(fra)) {
      console.warn(`[${slug}] Fann ikkje biletet ${src}`);
      return null;
    }
    const namn = fileName(src);
    fs.mkdirSync(path.join(assetDir, slug), { recursive: true });
    fs.copyFileSync(fra, path.join(assetDir, slug, namn));
    const ref = `/src/assets/artikler/${slug}/${namn}`;
    kopiert.set(src, ref);
    return ref;
  };

  let cover = null;
  if (fm.main_image && bildeBredde(path.join(dir, fm.main_image)) >= MIN_COVER_WIDTH) cover = kopier(fm.main_image);

  let body = rest
    .trimStart()
    .replace(/<!--[\s\S]*?-->\n?/g, '')
    .replace(/^# .*\n+/, '')
    .replace(/&nbsp;/g, ' ');

  // Drop the cover image at the top of the text.
  if (cover) {
    const lines = body.split('\n');
    const i = lines.findIndex((l) => l.trim() !== '');
    const m = i >= 0 && lines[i].match(IMG_LINE);
    if (m && m[2] === fm.main_image) lines.splice(i, 1);
    body = lines.join('\n');
  }

  // Pipe tables → Markdoc {% table %} (what Keystatic writes), so <br> in a cell can be a hard break.
  body = body.replace(/(?:^\|.*\|[ \t]*(?:\n|$))+/gm, (tbl) => {
    const rows = tbl
      .trim()
      .split('\n')
      .map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    const celle = (c) => `* ${c.split(/<br\s*\/?>/i).map((s) => s.trim()).join('\\\n  ')}`;
    const out = ['{% table %}'];
    rows.forEach((r, i) => {
      if (i === 1 && r.every((c) => /^:?-+:?$/.test(c))) return;
      if (i > 0) out.push('---');
      out.push(...r.map(celle));
    });
    out.push('{% /table %}');
    return `${out.join('\n')}\n`;
  });
  body = body.replace(/<br\s*\/?>/gi, '\\\n');

  // Images: rewrite paths; runs of two or more image paragraphs become an Album block.
  const blocks = body.split(/\n{2,}/);
  const res = [];
  for (let i = 0; i < blocks.length; i++) {
    const m = blocks[i].trim().match(IMG_LINE);
    if (!m) {
      res.push(blocks[i]);
      continue;
    }
    const run = [];
    let j = i;
    for (; j < blocks.length; j++) {
      const mm = blocks[j].trim().match(IMG_LINE);
      if (!mm) break;
      const ref = kopier(mm[2]);
      if (ref) run.push({ alt: mm[1], ref });
    }
    i = j - 1;
    if (run.length === 1) res.push(`![${run[0].alt}](${run[0].ref})`);
    else if (run.length > 1)
      res.push(
        `{% album bilete=[${run.map((b) => `{bilete: ${JSON.stringify(b.ref)}, alt: ${JSON.stringify(b.alt)}}`).join(', ')}] /%}`,
      );
  }
  body = res.join('\n\n');

  // Links to imported old pages → internal links.
  body = body.replace(/\]\((https?:\/\/(?:www\.)?sivlelaget\.no[^)\s]*)\)/g, (all, url) => {
    const key = legacyKey(url);
    return key && nyAdresse.has(key) ? `](${nyAdresse.get(key)})` : all;
  });

  body = body.replace(/\n{3,}/g, '\n\n').trim() + '\n';

  const fmOut = [
    '---',
    `title: ${yaml(fm.title)}`,
    `publishedAt: ${String(fm.published).slice(0, 10)}`,
    fm.source_url ? `legacyUrl: ${yaml(fm.source_url)}` : null,
    `language: ${spraak(`${fm.title}\n${body}`)}`,
    cover ? `cover: ${yaml(cover)}` : null,
    '---',
  ].filter(Boolean);
  fs.writeFileSync(out, `${fmOut.join('\n')}\n${body}`);
  written++;
}
console.log(`Skreiv ${written} artiklar til src/content/artikler/.`);
