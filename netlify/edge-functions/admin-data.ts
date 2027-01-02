/**
 * Guards /admin/data/*: the overview made at build time (src/pages/admin/data/status.json.ts) is only delivered to
 * a signed-in person with access. Asks Supabase with the person's own token: row level security returns their roles in
 * admin_tilgang, or nothing. Anything unexpected gives no data.
 */
const PROSJEKT = 'https://rrdzzryeciyeewxvzzcq.supabase.co';
const miljo = (namn: string): string | undefined =>
  (globalThis as unknown as { Netlify?: { env: { get(n: string): string | undefined } } }).Netlify?.env.get(namn);
const nei = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export default async (req: Request): Promise<Response | undefined> => {
  const apikey = miljo('SUPABASE_PUBLISHABLE_KEY');
  const authorization = req.headers.get('authorization') ?? '';
  if (!apikey || !/^Bearer [\w.-]+$/.test(authorization)) return nei(401);
  const svar = await fetch(`${PROSJEKT}/rest/v1/admin_tilgang?select=rolle&limit=1`, {
    headers: { apikey, Authorization: authorization },
    signal: AbortSignal.timeout(8000),
  });
  if (!svar.ok) return nei(401);
  const rader: unknown = await svar.json();
  // undefined = go on and deliver the file.
  return Array.isArray(rader) && rader.length === 1 ? undefined : nei(403);
};

export const config = { path: '/admin/data/*' };
