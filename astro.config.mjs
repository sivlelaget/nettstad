// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import netlify from '@astrojs/netlify';
import { loadEnv } from 'vite';

/**
 * Three modes:
 *
 *  1. `npm run dev`            : Keystatic admin at /keystatic, saves locally to the files.
 *  2. Build on Netlify         : static pages + admin routes as server functions.
 *                                Keystatic Cloud handles login and saves to GitHub.
 *                                Netlify sets NETLIFY=true automatically during the build.
 *  3. Plain `npm run build`    : pure static HTML without admin and without React. Used
 *                                if the site is later hosted statically elsewhere.
 *
 * All ordinary pages are prerendered in every mode. Only /keystatic and
 * /api/keystatic run on the server (Keystatic marks them prerender = false).
 */
const isDev = process.argv.includes('dev');
const withAdmin = process.env.NETLIFY === 'true' || process.env.KEYSTATIC_ADMIN === 'true';

// With admin, the Keystatic Cloud project must be set. Otherwise the site builds but online editing
// does not work, so stop the build with a clear message instead. Also reads .env locally.
if (withAdmin) {
  const env = { ...loadEnv('production', process.cwd(), 'PUBLIC_'), ...process.env };
  const project = env.PUBLIC_KEYSTATIC_CLOUD_PROJECT ?? '';
  if (!/^[\w-]+\/[\w-]+$/.test(project) || project === 'team-navn/prosjekt-navn') {
    throw new Error(
      'PUBLIC_KEYSTATIC_CLOUD_PROJECT mangler eller er ugyldig. Sett den til <team>/<prosjekt> ' +
        'fra keystatic.cloud som miljøvariabel hos verten. Se DEPLOY.md.',
    );
  }
}

export default defineConfig({
  // Full site address (Netlify sets URL during the build). Needed for hreflang links.
  site: process.env.URL || undefined,
  output: 'static',
  adapter: withAdmin ? netlify() : undefined,
  integrations: isDev || withAdmin ? [react(), keystatic()] : [],
});
