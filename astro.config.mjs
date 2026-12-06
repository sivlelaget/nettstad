// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import netlify from '@astrojs/netlify';
import { loadEnv } from 'vite';

/**
 * Tre moduser:
 *
 *  1. `npm run dev`            : Keystatic-admin på /keystatic, lagrer lokalt i filene.
 *  2. Bygg på Netlify (test)   : statiske sider + admin-ruter som serverfunksjoner.
 *                                Keystatic Cloud håndterer innlogging og lagrer i GitHub.
 *                                Netlify setter NETLIFY=true automatisk under bygging.
 *  3. Vanlig `npm run build`   : ren statisk HTML uten admin og uten React. Brukes
 *                                hvis siden senere hostes statisk et annet sted.
 *
 * Alle vanlige sider er forhåndsrendret i alle moduser. Bare /keystatic og
 * /api/keystatic kjøres på server (de er merket prerender = false av Keystatic).
 */
const isDev = process.argv.includes('dev');
const withAdmin = process.env.NETLIFY === 'true' || process.env.KEYSTATIC_ADMIN === 'true';

// Med admin må prosjektet i Keystatic Cloud være satt. Ellers bygger siden, men redigering
// på nett virker ikke. Stopp heller bygget med en tydelig melding. Leser også .env lokalt.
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
  // Full adresse til nettstaden (Netlify set URL ved bygging). Trengst for hreflang-lenkjer.
  site: process.env.URL || undefined,
  output: 'static',
  adapter: withAdmin ? netlify() : undefined,
  integrations: isDev || withAdmin ? [react(), keystatic()] : [],
});
