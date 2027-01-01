#!/usr/bin/env node
/**
 * One-off import of whole books (transcriptions of the printed editions, one .md file per
 * text) into the Keystatic collection «Dikt og fortellinger» (src/content/tekster/*.mdoc).
 *
 * Usage: node scripts/importer-boker.mjs <folder with the unpacked «…_nettside» folders> [--overwrite] [--ventande]
 *
 * The wording is never changed. Only the markup is adapted: `# Title` becomes the title field, two spaces at
 * line end become `\`, `* * *` becomes a divider, footnotes become superscript numbers with the notes last,
 * and `*` that is not a pair (scanning noise) is escaped so it is shown as it stands in the file.
 * Book versions of texts the site has in a modernised or incomplete version (ORIGINALAR) get their own page.
 * Other texts the site already has are listed in FINST and skipped, even though the wording differs slightly.
 * Books marked `ventar` await proofreading and are only imported with --ventande.
 * Existing files are skipped unless --overwrite is given. No dependencies: plain Node.
 */
import fs from 'node:fs';
import path from 'node:path';
import { frontMatter, slugify } from './lib/tekstimport.mjs';

const [rot, ...flags] = process.argv.slice(2);
if (!rot) {
  console.error('Bruk: node scripts/importer-boker.mjs <mappe> [--overwrite]');
  process.exit(1);
}
const overwrite = flags.includes('--overwrite');
const ventande = flags.includes('--ventande');
const outDir = path.resolve('src/content/tekster');

/** `seinareUtgave`: the scanned copy is a later edition than `ar`, so the source line says so.
 *  `korrekturlesen`: compared page by page with the scanned book, see RETTINGAR.
 *  `verk`: all files in the folder are parts of one work, saved as one text with the parts as headings. */
const BOKER = [
  { mappe: 'Vossa-Stubba_1887_nettside', bok: 'Vossa-Stubba', ar: 1887, utgivelse: 'vossa-stubba', language: 'nynorsk-eldre' },
  { mappe: 'Streik_1891_nettside/kapittel', bok: 'Streik', ar: 1891, utgivelse: 'streik', language: 'riksmal-eldre',
    verk: { title: 'Streik', type: 'roman', innleiing: 'Arbeiderroman' } },
  { mappe: 'Blandet_Selskab_1892_nettside', bok: 'Blandet Selskab', ar: 1891, utgivelse: 'blandet-selskap', language: 'riksmal-eldre',
    seinareUtgave: true }, // Corrected by hand against the scan after import (2027-01-01): do not use --overwrite.
  { mappe: 'Nye_Vossa-Stubbar_1894_nettside', bok: 'Nye Vossa-Stubbar', ar: 1894, utgivelse: 'nye-vossa-stubbar', language: 'nynorsk-eldre' },
  { mappe: 'Sivle-Stubbar_I_1895_nettside/stubbar', bok: 'Sivle-Stubbar I', ar: 1895, utgivelse: 'sivle-stubbar', language: 'nynorsk-eldre' },
  { mappe: 'Nationalt_Selvmord_1897_nettside', bok: 'Nationalt Selvmord', ar: 1897, utgivelse: 'nationalt-selvmord', language: 'riksmal-eldre',
    verk: { title: 'Nationalt Selvmord', type: 'foredrag', innleiing: 'Et Foredrag' } },
  { mappe: 'Folk_og_fae_1898_nettside/forteljingar', bok: 'Folk og Fæ', ar: 1898, utgivelse: 'folk-og-fae', language: 'riksmal-eldre' },
  { mappe: 'Blaaskrinet_1898', bok: 'Blaaskrinet', ar: 1898, utgivelse: 'blaaskrinet', language: 'riksmal-eldre',
    forfattar: 'wenche-sivle', forfattarnamn: 'Wenche Sivle', korrekturlesen: true, tema: ['barn'] },
];

/** File → the text on the site it corresponds to (sometimes with another title or modernised spelling). */
const FINST = {
  '01-han-kolbein-hausa.md': 'han-kolbein-hausa',
  '02-vetle-raurn.md': 'vetle-raurn',
  '03-slumpelukko.md': 'slumpelukko',
};
/** File → address of the original text. The other version links to it with the field `originaltekst`. */
const ORIGINALAR = {
  '01-erling-skakke-og-sverre-konung.md': { slug: 'erling-skakke-og-sverre-konung-original', type: 'dikt' },
  '06-tobaks-svult.md': { slug: 'tobaks-svult' },
  '09-ei-feit-steik.md': { slug: 'ei-feit-steik-original' },
};
/** Places where the .md file differs from the printed book: [as in the file, as printed]. */
const RETTINGAR = {
  '02-dukke-loierten.md': [['Tror du, hun skriver', 'Tror *du*, hun skriver']],
  '04-et-blad-af-min-dagbog.md': [
    ['førend vi var færdig', 'førend vi var ferdig'],
  ],
  '05-lille-ida.md': [
    ['pene stilfærdige folk', 'pene stilferdige folk'],
    ['alle tre stængler, og', 'alle tre stengler, og'],
    ['husker jeg, »Hvor', 'husker jeg. »Hvor'],
  ],
  '06-smaa-gryder-har-ogsaa-orer.md': [
    ['saadanne usandfærdige sladderhistorier', 'saadanne usandferdige sladderhistorier'],
    ['saadanne usandfærdige og', 'saadanne usandferdige og'],
    ['gamle skrummel', 'gamle skrammel'],
    ['af sengen — nogen!', 'af sengen — nøgen!'],
    ['saa de var færdig, da kirkeklokkerne', 'saa de var ferdig, da kirkeklokkerne'],
  ],
};
/** Preface to a book, not a text of its own. */
const FORORD = new Set(['00-forord.md']);

function les(fil) {
  const raa = fs.readFileSync(fil, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = raa.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`${fil}: manglar front matter`);
  const fm = {};
  for (const l of m[1].split('\n')) {
    const kv = l.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = /^".*"$/.test(kv[2]) ? JSON.parse(kv[2]) : kv[2].replace(/^'(.*)'$/, '$1');
  }
  let md = raa.slice(m[0].length);
  for (const [fra, til] of RETTINGAR[path.basename(fil)] ?? []) {
    if (md.split(fra).length !== 2) throw new Error(`${fil}: rettinga passar ikkje: ${fra}`);
    md = md.replace(fra, til);
  }
  return { fm, md };
}

const HEVA = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const heva = (n) => [...n].map((c) => HEVA[Number(c)]).join('');

/** Escapes every `*` that is not part of a `*…*` or `**…**` pair. */
function stjerner(raa) {
  // Some files escape a literal star already; drop that backslash so it is not escaped twice.
  const s = raa.replace(/\\\*/g, '*');
  const par = /(\*{1,2})(?=[^\s*])([^*]*[^\s*])\1(?![\p{L}\p{Nd}*])/gu;
  let ut = '';
  let i = 0;
  for (const m of s.matchAll(par)) {
    ut += s.slice(i, m.index).replace(/\*/g, '\\*') + m[0];
    i = m.index + m[0].length;
  }
  return ut + s.slice(i).replace(/\*/g, '\\*');
}

/** Body of one file: heading removed, `delTittel` true keeps it as an h2 (parts of one work). */
function brodtekst(md, delTittel) {
  const notar = [];
  const utan = md
    .replace(/^## Forfattarnot(?:ar|e)\s*$/gm, '')
    .replace(/^\[\^(\d+)\]:\s*(.*)$/gm, (_, n, t) => {
      notar.push(`${heva(n)} ${t.trim()}`);
      return '';
    })
    .replace(/\[\^(\d+)\]/g, (_, n) => heva(n));
  const blokker = utan.split(/\n{2,}/).map((b) => b.replace(/^\n+|\n+$/g, '')).filter((b) => b.trim());
  const ut = [];
  for (const b of blokker) {
    if (/^# /.test(b)) {
      if (delTittel) ut.push(`#${b}`);
      else if (b.includes('\n')) throw new Error(`Tekst rett under overskrifta: ${b}`);
      continue;
    }
    if (/^## /.test(b)) ut.push(b);
    else if (/^(\* \* \*|---)$/.test(b.trim())) ut.push('---');
    else if (b.split('\n').every((l) => l.startsWith('>'))) {
      // A framed note. The editor for texts has no quotations or lists, so each line is a line here,
      // numbered as in print: «> 1. *x*» → «*1) x*».
      const linjer = b.split('\n').map((l) => l.replace(/^>\s*/, '').replace(/^(\d+)\. \*/, '*$1) ')).filter(Boolean);
      ut.push(linjer.join('\\\n'));
    }
    else {
      ut.push(
        b
          .split('\n')
          .map((l) => stjerner(l.trim()))
          .map((l) => (/^([-+] |#|>|\d+[.)] |[=-]{3,}\s*$)/.test(l) ? `\\${l}` : l))
          .join('\\\n'),
      );
    }
  }
  if (notar.length) ut.push(notar.length > 1 ? '## Forfattarnotar' : '## Forfattarnote', notar.map(stjerner).join('\\\n'));
  return ut.join('\n\n');
}

const sider = (fm) => (fm.original_pages ?? fm.pages ?? `${fm.page_start}–${fm.page_end}`).replace(/[[\]]/g, '');

function kjelde(bok, fm, sidetal) {
  if (bok.korrekturlesen) {
    // These files give the place together with the publisher: «Fr. Nygaards Forlag, Bergen».
    const [forlag, stad] = fm.publisher.split(', ');
    return `${bok.forfattarnamn}: ${bok.bok} (${stad}: ${forlag}, ${bok.ar}), s. ${sidetal}. Lesen mot den skanna boka, som ligg som PDF på sida til utgjevinga.`;
  }
  return [
    `Per Sivle: ${bok.bok} (${fm.publication_place}: ${fm.publisher === '[s.n.]' ? fm.printer : fm.publisher}, ${bok.ar})${sidetal ? `, s. ${sidetal}` : ''}.`,
    `Faksimile hos Nasjonalbiblioteket${bok.seinareUtgave ? ' (seinare utgåve, sidetala gjeld denne)' : ''}: ${fm.source_urn ?? fm.source ?? fm.source_url}`,
    fm.digital_text_credit ?? (/bokselskap/.test(fm.text_basis ?? '') ? 'Digitalt tekstgrunnlag: bokselskap.no.' : ''),
    /virksommeord/.test(fm.digital_text_source ?? '') ? 'Digitalt tekstgrunnlag: Virksomme ord (virksommeord.no), retta mot faksimilen.' : '',
    'Ikkje fullstendig korrekturlesen mot originaltrykket.',
  ].filter(Boolean).join(' ');
}

const rapport = { importert: [], finst: [], forord: [], ventar: [] };
function skriv(data, body, slug = slugify(data.title)) {
  const fil = path.join(outDir, `${slug}.mdoc`);
  if (fs.existsSync(fil) && !overwrite) return rapport.finst.push(`${data.title} (fila finst)`);
  fs.writeFileSync(fil, `${frontMatter(data)}\n${body}\n`);
  rapport.importert.push(`${data.title} (${data.type}, ${data.utgivelser[0].utgivelse})`);
}
const felles = (bok) => ({ forfattar: bok.forfattar ?? 'per-sivle', language: bok.language });
const slutt = (bok, source, rekkefolge, side) => ({
  source,
  verified: false,
  iRotasjon: false,
  ...(bok.tema ? { tema: bok.tema } : {}),
  utgivelser: [{ utgivelse: bok.utgivelse, rekkefolge, side, hovedkilde: true }],
});

for (const bok of BOKER) {
  const mappe = path.join(rot, bok.mappe);
  if (!fs.existsSync(mappe)) continue; // The books can be imported one at a time
  const filer = fs.readdirSync(mappe).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
  if (bok.verk) {
    const delar = filer.map((f) => les(path.join(mappe, f)));
    const { title, type, innleiing } = bok.verk;
    // One file: its own h2 parts; the title page lines before the first part are left out. More: one h2 per file.
    const body = delar.length > 1
      ? delar.map((d) => brodtekst(d.md, true)).join('\n\n')
      : brodtekst(delar[0].md.replace(/^[\s\S]*?(?=^## )/m, ''), false);
    const forste = Number(sider(delar[0].fm).split('–')[0]);
    skriv({ title, type, ...felles(bok), forstUtgittAr: bok.ar, innleiing, ...slutt(bok, kjelde(bok, delar[0].fm), 1, forste) }, body);
    continue;
  }
  filer.forEach((f) => {
    const { fm, md } = les(path.join(mappe, f));
    if (FORORD.has(f)) return rapport.forord.push(`${bok.bok}: ${fm.title}`);
    if (FINST[f]) return rapport.finst.push(`${fm.title} → ${FINST[f]}`);
    const orig = ORIGINALAR[f];
    if (bok.ventar && !ventande && !orig) return rapport.ventar.push(`${bok.bok}: ${fm.title}`);
    const s = sider(fm);
    skriv(
      { title: fm.title, type: orig?.type ?? 'fortelling', ...felles(bok), ...(orig ? { utgave: 'original' } : {}), ...slutt(bok, kjelde(bok, fm, s), Number(f.slice(0, 2)), Number(s.split('–')[0])) },
      brodtekst(md, false),
      orig?.slug,
    );
  });
}
for (const [namn, liste] of Object.entries(rapport)) console.log(`${namn}: ${liste.length}\n  ${liste.join('\n  ')}`);
