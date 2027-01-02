/**
 * Visitor statistics without cookies, scripts or identifiers: counts a page view on the server when Netlify
 * delivers a page, and adds 1 to a sum in Supabase (function tel_vising, table besok_dag). Shown in /admin/.
 *
 * What is stored: date, page address without the query string, channel, and the host name of the referring site.
 * Never stored: IP address, browser, time of day, fbclid or anything else about the visitor. The browser name is
 * only read here to leave out robots. Nothing is stored in or read from the visitor's device by a script.
 * If this changes, /informasjonskapslar/ must change too.
 *
 * Off until the environment variable STATISTIKK_NOKKEL is set in Netlify (DEPLOY.md §8). Counting can never
 * stop a page: errors are ignored, and Netlify skips the function if it fails (onError).
 */
interface Kontekst {
  next(options?: { sendConditionalRequest?: boolean }): Promise<Response>;
  waitUntil(promise: Promise<unknown>): void;
  deploy?: { context?: string };
}
const miljo = (namn: string): string | undefined =>
  (globalThis as unknown as { Netlify?: { env: { get(n: string): string | undefined } } }).Netlify?.env.get(namn);

const PROSJEKT = 'https://rrdzzryeciyeewxvzzcq.supabase.co';
/** Values of utm_source on shared links. Same list as the share buttons (src/lib/deling.ts) and public.tel_vising. */
const KANALAR = ['facebook', 'epost', 'instagram', 'kopi', 'delemeny'];
const SOK = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|qwant\.com|kvasir\.no|search\.yahoo\.com|search\.brave\.com|startpage\.com)$/;
/** Robots and scripts that say who they are. Cubot is a phone brand, not a robot. */
const ROBOT = new RegExp(
  [
    '(?<!cu)bot', 'crawl', 'spider', 'slurp', 'scrap', 'scan', 'fetch', 'preview', 'monitor', 'uptime', 'validator', 'archiver',
    'facebookexternalhit', 'facebookcatalog', 'meta-external', 'whatsapp', 'google-', 'googleother', 'ahrefs', 'semrush',
    'chatgpt', 'claude', 'perplexity', 'openai', 'anthropic', 'cohere',
    'lighthouse', 'headless', 'phantomjs', 'puppeteer', 'playwright', 'selenium',
    'curl', 'wget', 'python', 'axios', 'node', 'go-http', 'okhttp', 'httpclient', 'libwww', 'ruby', 'perl', 'php', 'java\\/',
  ].join('|'),
  'i',
);
/** Pages for editors and the board are not visits. */
const INTERNE = /^\/(admin|redaksjon|keystatic|api|stilguide|_astro|pagefind|\.netlify)(\/|$)/;

/** True for a person opening a page, as far as the request itself tells. */
export function erSidevising(req: Request): boolean {
  const { pathname } = new URL(req.url);
  if (req.method !== 'GET' || INTERNE.test(pathname)) return false;
  if (/\.[a-z0-9]+$/i.test(pathname) && !pathname.endsWith('.html')) return false;
  if (/prefetch|prerender/.test(`${req.headers.get('sec-purpose')} ${req.headers.get('purpose')}`)) return false;
  // Every browser since 2023 says that it is opening a page. Simple scripts posing as a browser do not.
  if (req.headers.get('sec-fetch-dest') !== 'document') return false;
  const nettlesar = req.headers.get('user-agent') ?? '';
  return nettlesar !== '' && !ROBOT.test(nettlesar);
}

/** Where the visit came from: the tag on the link first, then fbclid, then the referring site. */
export function finnKanal(req: Request): { kanal: string; kjelde: string } {
  const url = new URL(req.url);
  let vert = '';
  try {
    vert = new URL(req.headers.get('referer') ?? '').hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    // No referring site.
  }
  const eigen = vert === url.hostname.replace(/^www\./, '') || vert === 'sivlelaget.no';
  const kjelde = eigen ? '' : vert;
  const merke = url.searchParams.get('utm_source')?.toLowerCase();
  if (merke && KANALAR.includes(merke)) return { kanal: merke, kjelde };
  if (url.searchParams.has('fbclid') || /(^|\.)(facebook|messenger|fb)\.com$/.test(vert)) return { kanal: 'facebook', kjelde };
  if (/(^|\.)instagram\.com$/.test(vert)) return { kanal: 'instagram', kjelde };
  if (eigen) return { kanal: 'intern', kjelde };
  if (SOK.test(vert)) return { kanal: 'sok', kjelde };
  return { kanal: vert || merke ? 'andre' : 'direkte', kjelde };
}

/** The address as it is counted: no query string, and the same page with and without a final slash is one page. */
export function reinSti(adresse: string): string {
  let sti = new URL(adresse).pathname;
  try {
    sti = decodeURIComponent(sti);
  } catch {
    // Keep the encoded form.
  }
  sti = sti.replace(/[?#].*$/, '').replace(/index\.html$/, '');
  return /\/$|\.html$/.test(sti) ? sti : `${sti}/`;
}

export default async (req: Request, context: Kontekst): Promise<Response | undefined> => {
  const nokkel = miljo('STATISTIKK_NOKKEL');
  const apikey = miljo('SUPABASE_PUBLISHABLE_KEY');
  // Only the real site: test versions of pull requests are not counted.
  if (!nokkel || !apikey || context.deploy?.context !== 'production' || !erSidevising(req)) return undefined;

  const svar = await context.next({ sendConditionalRequest: true });
  const finst = svar.status === 200 || svar.status === 304;
  if (finst || svar.status === 404) {
    const { kanal, kjelde } = finnKanal(req);
    context.waitUntil(
      fetch(`${PROSJEKT}/rest/v1/rpc/tel_vising`, {
        method: 'POST',
        headers: { apikey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_nokkel: nokkel, p_sti: reinSti(req.url), p_kanal: kanal, p_kjelde: kjelde, p_finst: finst }),
        signal: AbortSignal.timeout(5000),
      }).then(
        (r) => void (r.ok || console.warn(`[statistikk] HTTP ${r.status}`)),
        () => console.warn('[statistikk] fekk ikkje kontakt med Supabase'),
      ),
    );
  }
  return svar;
};

export const config = {
  path: '/*',
  excludedPath: ['/_astro/*', '/pagefind/*', '/.netlify/*', '/keystatic/*', '/api/*', '/admin/*', '/redaksjon/*', '/filer/*'],
  onError: 'bypass',
};
