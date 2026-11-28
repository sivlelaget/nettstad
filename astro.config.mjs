// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import netlify from '@astrojs/netlify';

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

export default defineConfig({
  output: 'static',
  adapter: withAdmin ? netlify() : undefined,
  integrations: isDev || withAdmin ? [react(), keystatic()] : [],
});
