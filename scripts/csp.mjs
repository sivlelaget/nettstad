// @ts-check
/**
 * Writes dist/_headers with a Content-Security-Policy for the built site. Runs after `astro build`
 * and Pagefind (see "build" in package.json). Netlify reads dist/_headers in addition to the
 * headers in netlify.toml.
 *
 * Why a script: the site has a few inline <script> blocks (the theme script in <head>, which must run
 * before the page is painted, and small scripts Astro inlines). A strict policy allows them by their
 * SHA-256 hash, and the hashes change whenever the scripts change. Computing them from the finished
 * HTML on every build means the policy can never go stale.
 *
 * MODE: "report-only" sends Content-Security-Policy-Report-Only, so browsers only log violations in
 * the developer console and block nothing. Switch to "enforce" when the test period shows no
 * violations (see DEPLOY.md, «Content-Security-Policy»).
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const MODE = /** @type {'report-only' | 'enforce'} */ ('report-only');
const DIST = 'dist';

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

// Collect the hash of every distinct inline script (scripts with src= are covered by 'self').
const hashar = new Set();
for (const fil of await htmlFiler(DIST)) {
  const html = await readFile(fil, 'utf8');
  for (const [, attr, innhald] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attr) || !innhald.trim()) continue;
    hashar.add(`'sha256-${createHash('sha256').update(innhald, 'utf8').digest('base64')}'`);
  }
}

const policy = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': Pagefind (search) runs WebAssembly. It does not allow eval() of JavaScript.
  `script-src 'self' 'wasm-unsafe-eval' ${[...hashar].sort().join(' ')}`,
  // Inline style attributes are used for CSS variables (logo, table alignment); they cannot run code.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  // Supabase: sign-in and data on the board's page (/admin/). No other page contacts it.
  "connect-src 'self' https://rrdzzryeciyeewxvzzcq.supabase.co",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const header = MODE === 'enforce' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
await writeFile(join(DIST, '_headers'), `/*\n  ${header}: ${policy}\n`);
console.info(`[csp] ${header} med ${hashar.size} hash(ar) for inline-skript skriven til ${DIST}/_headers`);
