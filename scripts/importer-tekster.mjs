#!/usr/bin/env node
/**
 * One-off import of poems and stories exported from the old site (Styreweb) as .md files
 * into the Keystatic collection «Dikt og fortellinger» (src/content/tekster/*.mdoc).
 * Output: front matter + Markdoc body, where a paragraph is a stanza and `\` at line end is a line break.
 * Bold and italic are kept; links become plain text; `&nbsp;` indentation becomes U+00A0.
 *
 * Usage: node scripts/importer-tekster.mjs <folder with .md files> [--overwrite]
 *
 * Expected file format: YAML-like front matter with `title` and `source_url` (plus optional
 * `page_title`, `language`, `images`, `videos`, `linked_from`, `not_in_library_index`), then
 * `# Title`, optional intro paragraphs, `**Title**`, `*(Per Sivle)*`, and the text, with
 * Markdown hard line breaks (`\` at line end) and `&nbsp;` for indentation.
 *
 * Existing files are skipped unless --overwrite is given, so editors' changes are not lost.
 * No dependencies: plain Node.
 */
import fs from 'node:fs';
import path from 'node:path';

const [dir, ...flags] = process.argv.slice(2);
if (!dir) {
  console.error('Bruk: node scripts/importer-tekster.mjs <mappe> [--overwrite]');
  process.exit(1);
}
const overwrite = flags.includes('--overwrite');
const outDir = path.resolve('src/content/tekster');

// Translations: `language` in the front matter → Keystatic language form. The original is the
// file title without « (engelsk)» etc.; the translator comes from «tr. <name>» in the attribution line.
const OMSETJING = { engelsk: 'en', tysk: 'de', kinesisk: 'zh' };
// Not a text by Per Sivle (an article about a poem). Imported as an article by hand.
const SKIP_FILES = new Set(['Det uekte femte verset til Den fyrste songen.md']);

// Old-site pages where the stanza breaks were lost (every line separated by a blank line).
// Value: stanza length to rebuild, or 0 for one stanza.
const LOST_STANZAS = {
  'Flaggsong.md': 8,
  'Ivar Aasen (daa han døydde).md': 0,
  'Eg har ei Visa, eg.md': 0,
};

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
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    // YAML double-quoted strings use the same escapes as JSON (\" and \\).
    let v = kv[2];
    if (/^".*"$/.test(v)) {
      try {
        v = JSON.parse(v);
      } catch {
        v = v.slice(1, -1);
      }
    }
    fm[kv[1]] = v;
  }
  return { fm, rest: text.slice(m[0].length) };
}

/** Markdown inline → Markdoc inline: keeps emphasis and escapes, drops links, turns &nbsp; into U+00A0. */
function inlineMd(s) {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/\s+$/g, '');
}

/** A verse line must not start a list, heading, quote or rule in Markdoc. */
function vernLinje(l) {
  return /^([-+*] |#|>|\d+[.)] |[=-]{3,}\s*$)/.test(l) ? `\\${l}` : l;
}

/** Markdown block → Markdoc lines (inline formatting kept), blocks separated by blank lines. */
function toMdLines(md) {
  return md
    .split(/\n{2,}/)
    .map((block) =>
      block
        .split('\n')
        .map((l) => inlineMd(l.replace(/\\$/, '')))
        .filter((l) => l.replace(/\u00a0/g, '').trim() !== '')
        .map(vernLinje)
        .join('\n'),
    )
    .filter(Boolean)
    .join('\n\n');
}

/** Markdown inline → plain text (intro field and measurements). */
function inline(s) {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!>"'])/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+$/g, '');
}

/** Markdown block → plain text with single newlines for hard breaks and blank lines between blocks. */
function toPlain(md) {
  return md
    .split(/\n{2,}/)
    .map((block) =>
      block
        .split('\n')
        .map((l) => inline(l.replace(/\\$/, '')))
        // A line holding only a non-breaking space was used as spacing on the old site.
        .filter((l) => l.replace(/ /g, '').trim() !== '')
        .join('\n'),
    )
    .filter(Boolean)
    .join('\n\n');
}

/** Rough guess at the language form from word markers. Editors check it (verified = false). */
function gjettSpraakform(text) {
  const words = text.toLowerCase().match(/[a-zæøåäöü]+/g) ?? [];
  const dansk = new Set(['jeg', 'ikke', 'af', 'hvor', 'hvad', 'mig', 'dig', 'sig', 'nu', 'efter', 'kun', 'havde', 'blev', 'mod', 'deres', 'vore', 'ej', 'en', 'et', 'lad', 'hvis', 'saa', 'mit', 'sit']);
  const landsmaal = new Set(['eg', 'inkje', 'ikkje', 'kje', 'me', 'dei', 'ho', 'fraa', 'daa', 'um', 'berre', 'vera', 'hev', 'ein', 'eit', 'kvar', 'korleis', 'no', 'vaar']);
  let d = 0;
  let l = 0;
  for (const w of words) {
    if (dansk.has(w)) d++;
    if (landsmaal.has(w)) l++;
  }
  if (d > l) return 'riksmal-eldre';
  return /aa/i.test(text) ? 'nynorsk-eldre' : 'nn';
}

/** Front matter as YAML. Strings are JSON-quoted, which is valid YAML and safe for any text. */
export function frontMatter(data) {
  const lines = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) && !v.length ? '[]' : JSON.stringify(v)}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

/** Lines within a stanza get a hard break (`\` at line end); stanzas are separated by a blank line. */
export function tilMarkdoc(body) {
  return body
    .split('\n\n')
    .map((b) => b.split('\n').join('\\\n'))
    .join('\n\n');
}

function rebuildStanzas(body, size) {
  const lines = body.split(/\n+/).filter(Boolean);
  if (!size) return lines.join('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += size) out.push(lines.slice(i, i + size).join('\n'));
  return out.join('\n\n');
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort((a, b) => a.localeCompare(b, 'nb'));
const report = { imported: [], skipped: [], exists: [], warnings: [] };

for (const file of files) {
  const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const parsed = parseFrontMatter(raw);
  if (!parsed) {
    report.warnings.push(`${file}: manglar front matter`);
    continue;
  }
  const { fm } = parsed;
  if (SKIP_FILES.has(file)) {
    report.skipped.push(file);
    continue;
  }

  // Remove HTML comments (image/source notes) and the page heading.
  let md = parsed.rest.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*# .*\n/, '').trim();

  // Split at the attribution line «*(Per Sivle)*» or «*(S.)*».
  const lines = md.split('\n');
  const ai = lines.findIndex((l) => /^\*\((Per Sivle|S\.)[^)]*\)\*\\?\s*$/.test(l.trim()));
  if (ai < 0) {
    report.warnings.push(`${file}: fann ikkje linja «(Per Sivle)»`);
    continue;
  }
  // Intro: everything before the bold title line(s) directly above the attribution.
  let ti = ai;
  while (ti > 0 && (lines[ti - 1].trim() === '' || /^\*\*.+\*\*/.test(lines[ti - 1].trim()))) ti--;
  const titleLines = lines.slice(ti, ai).filter((l) => l.trim());
  // Bold-only lines in the intro are the title repeated; drop them.
  const introLines = lines.slice(0, ti).filter((l) => !/^\*\*[^*]+\*\*\\?\s*$/.test(l.trim()));
  const introParts = [toPlain(introLines.join('\n'))];
  // Notes on the title line, e.g. «**Mor** (gjengitt fra manuskriptet ovenfor)».
  for (const tl of titleLines) {
    const extra = inline(tl.replace(/\\$/, '').replace(/^\*\*.+?\*\*/, '')).trim();
    if (extra) introParts.push(extra);
  }

  let bodyMd = lines.slice(ai + 1).join('\n').trim();
  // Leading notes before the text: «(Vossamaol)», «Melodi: …». They go to the intro.
  const bodyLines = bodyMd.split('\n');
  while (bodyLines.length) {
    const first = inline(bodyLines[0].replace(/\\$/, '')).trim();
    if (first === '') {
      bodyLines.shift();
    } else if (/^(\(.*\)|Melodi:.*)$/i.test(first)) {
      introParts.push(first);
      bodyLines.shift();
    } else break;
  }
  bodyMd = bodyLines.join('\n');

  let body = toMdLines(bodyMd);
  if (file in LOST_STANZAS) {
    body = rebuildStanzas(body, LOST_STANZAS[file]);
    report.warnings.push(`${file}: strofeskilje rekonstruert, kontroller mot kjelda`);
  }
  const plainLen = (l) => inline(l).length;

  // Prose: a good share of the lines are longer than any verse line.
  const allLines = body.split('\n').filter(Boolean);
  const longLines = allLines.filter((l) => plainLen(l) > 120).length;
  const type = longLines >= 2 && longLines / allLines.length >= 0.2 ? 'fortelling' : 'dikt';

  // Commentary after a poem (prose paragraphs at the end) goes to the intro as well.
  const blocks = body.split('\n\n');
  const isProse = (b) => b.split('\n').every((l) => plainLen(l) > 90);
  if (type === 'dikt') {
    const tail = [];
    while (blocks.length > 1 && isProse(blocks[blocks.length - 1])) tail.unshift(blocks.pop());
    if (tail.length) {
      introParts.push(...tail.map((b) => inline(b)));
      body = blocks.join('\n\n');
    }
  }

  // Some old titles were wrapped in quotation marks («"Lista"»); the quotes are not part of the title.
  const title = fm.title.replace(/^"(.*)"$/, '$1');
  const slug = slugify(title);
  const target = path.join(outDir, `${slug}.mdoc`);
  if (fs.existsSync(target) && !overwrite) {
    report.exists.push(`${file} → ${slug}.mdoc`);
    continue;
  }

  const omsetjing = OMSETJING[fm.language];
  const attribusjon = lines[ai].trim();
  const omsettAv = attribusjon.match(/, tr\. ([^)]+)\)/)?.[1]?.trim();
  // The intros on translation pages only linked to other old pages; the new fields replace them.
  const innleiing = omsetjing ? '' : introParts.filter(Boolean).join('\n\n');
  let source = 'Importert frå det gamle nettstaden til Sivle-laget (sivlelaget.no). Ikkje kontrollert mot trykt kjelde.';
  if (omsetjing === 'zh' && /based on the English translation by Finn Tømmerberg/.test(attribusjon)) {
    source += ' Omsett til kinesisk etter den engelske omsetjinga til Finn Tømmerberg.';
  }
  const data = {
    title,
    type,
    forfattar: 'per-sivle',
    language: omsetjing ?? gjettSpraakform(inline(body)),
    ...(omsetjing ? { original: slugify(title.replace(/ \((engelsk|tysk|kinesisk)\)$/, '')) } : {}),
    ...(omsettAv ? { omsettAv } : {}),
    ...(innleiing ? { innleiing } : {}),
    source,
    verified: false,
    legacyUrl: fm.source_url,
    iRotasjon: false,
    utgivelser: [],
  };
  fs.writeFileSync(target, `${frontMatter(data)}\n${tilMarkdoc(body)}\n`);
  const entry = data;
  report.imported.push(`${slug} (${type}, ${entry.language})`);
}

console.log(`Importert: ${report.imported.length}`);
for (const s of report.imported) console.log(`  ${s}`);
console.log(`Hoppa over (omsetjingar o.l.): ${report.skipped.length}`);
for (const s of report.skipped) console.log(`  ${s}`);
if (report.exists.length) {
  console.log(`Finst frå før (bruk --overwrite): ${report.exists.length}`);
  for (const s of report.exists) console.log(`  ${s}`);
}
for (const w of report.warnings) console.warn(`Åtvaring: ${w}`);
