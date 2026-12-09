/**
 * /nytt.json: everything the bell in the header can report as new (src/lib/varsel.ts).
 * Built with the site, so it changes with every build (including the nightly scheduled build).
 */
import type { APIRoute } from 'astro';
import { getVarselPunkt } from '../lib/varsel';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify({ punkt: await getVarselPunkt() }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
