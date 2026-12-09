// @ts-check
/**
 * Writes dist/sitemap.xml and dist/robots.txt. Runs after `astro build` (see "build" in package.json).
 *
 * Why a script and not @astrojs/sitemap: no new dependency, and the list is taken from the finished
 * HTML, so it holds exactly the pages that were built. A page is included when it has
 * <link rel="canonical"> (Base.astro), which pages marked noindex never get. Pages that are not built,
 * such as articles scheduled for later, are never listed.
 *
 * No <lastmod>: dates are fixed values in the content, never taken from the file system or Git
 * (CLAUDE.md, rule 3), and search engines ignore an unreliable lastmod anyway.
 *
 * The site address comes from Netlify's URL at build time. Without it (plain local build) there are
 * no absolute addresses, so only robots.txt is written, without the Sitemap line.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = 'dist';
const SITE = process.env.URL ? new URL(process.env.URL) : undefined;

/**
 * All .html files under a folder, recursively.
 * @param {string} mappe
 * @returns {Promise<string[]>}
 */
async function htmlFiler(mappe) {
  /** @type {string[]} */
  const ut = [];
  for (const e of await readdir(mappe, { withFileTypes: true })) {
    const sti = join(mappe, e.name);
    if (e.isDirectory()) ut.push(...(await htmlFiler(sti)));
    else if (e.name.endsWith('.html')) ut.push(sti);
  }
  return ut;
}

/** @param {string} s */
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** @type {Set<string>} */
const adresser = new Set();
if (SITE) {
  for (const fil of await htmlFiler(DIST)) {
    const html = await readFile(fil, 'utf8');
    if (/<meta[^>]+name="robots"[^>]+noindex/.test(html)) continue;
    const m = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/);
    if (!m) continue;
    const href = m[1].replace(/&amp;/g, '&');
    // Only addresses on this site (guards against a wrong URL during the build).
    if (new URL(href).origin === SITE.origin) adresser.add(href);
  }
}

const robots = [
  'User-agent: *',
  // The editor is behind a login anyway; keep crawlers out of it.
  'Disallow: /keystatic',
  'Disallow: /api/',
  ...(SITE && adresser.size ? ['', `Sitemap: ${new URL('/sitemap.xml', SITE).href}`] : []),
  '',
].join('\n');
await writeFile(join(DIST, 'robots.txt'), robots);

if (SITE && adresser.size) {
  const liste = [...adresser].sort();
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    liste.map((u) => `  <url><loc>${xml(u)}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  await writeFile(join(DIST, 'sitemap.xml'), body);
  console.log(`[sitemap] ${liste.length} sider i sitemap.xml`);
} else {
  console.log('[sitemap] Ingen nettstadadresse (URL) ved bygging: berre robots.txt, utan sitemap.xml.');
}
