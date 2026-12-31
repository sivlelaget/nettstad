/** Helpers shared by the import scripts for texts (importer-tekster.mjs, importer-boker.mjs). */

/** Same rules as Keystatic's default slug (@sindresorhus/slugify with Norwegian letters). */
export function slugify(s) {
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

/** Front matter as YAML. Strings are JSON-quoted, which is valid YAML and safe for any text. */
export function frontMatter(data) {
  const lines = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) && !v.length ? '[]' : JSON.stringify(v)}`);
  return `---\n${lines.join('\n')}\n---\n`;
}
