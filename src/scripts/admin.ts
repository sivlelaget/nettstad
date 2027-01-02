/**
 * The board's overview (/admin/). Talks to Supabase with plain fetch (no library). The key on the page is the
 * publishable one, meant for browsers: what a person may see or change is decided by row level security in the
 * database, never here. Text from the database is only inserted as text, never as HTML.
 *
 * The session is kept in sessionStorage (`sivle-admin`), so it ends when the tab is closed.
 */
import { ARBEID, KANAL, NIVA, type Niva } from '../lib/admin';
import type { Status, Punkt } from '../pages/admin/data/status.json';

const PROSJEKT = 'https://rrdzzryeciyeewxvzzcq.supabase.co';
const LAGER = 'sivle-admin';
type Okt = { access_token: string; refresh_token: string; gaarUt: number; id: string };
type Arbeidspunkt = {
  id: number; tittel: string; detalj: string; status: keyof typeof ARBEID.status; kategori: keyof typeof ARBEID.kategori;
  fase: keyof typeof ARBEID.fase; ansvar: string; lenkje: string; oppdatert: string;
  arbeidsliste_merknader: { id: number; tekst: string; namn: string; oppretta: string }[];
};
type Rolle = { id: string; namn: string; niva: Niva; verna: boolean };
/** A person with their roles, as PostgREST nests the tables. */
type Person = { user_id: string; epost: string; namn: string; admin_tilgang: { admin_roller: Rolle }[] };
type Dag = { dag: string; visingar: number; inngangar: number; facebook: number };
type Statistikk = {
  start: string | null; visingar: number; inngangar: number; dagar: Dag[];
  kanalar: { kanal: string; tal: number }[]; kjelder: { kjelde: string; tal: number }[];
  sider: { sti: string; visingar: number; inngangar: number; facebook: number }[];
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const nokkel = $('admin').dataset.nokkel ?? '';
const talformat = new Intl.NumberFormat('nn-NO');
const visTal = (n: number) => talformat.format(n);
const visDag = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');

/** Creates an element. Strings become text nodes, so nothing from the database can be read as HTML. */
function el<K extends keyof HTMLElementTagNameMap>(
  namn: K, attr: Record<string, string | number | undefined> = {}, ...barn: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(namn);
  for (const [k, v] of Object.entries(attr)) if (v !== undefined) e.setAttribute(k, String(v));
  e.append(...barn);
  return e;
}
const lenkje = (href: string, tekst: string) =>
  /^(\/(?!\/)|https:\/\/)/.test(href) ? el('a', { href }, tekst) : document.createTextNode(tekst);
const knapp = (tekst: string, klikk: () => void, attr: Record<string, string> = {}) => {
  const k = el('button', { type: 'button', class: 'btn btn--small btn--outline', ...attr }, tekst);
  k.addEventListener('click', klikk);
  return k;
};
function tabell(namn: string, hovud: string[], rader: (Node | string)[][]): HTMLElement {
  return el('div', { class: 'tabell', role: 'region', 'aria-label': namn, tabindex: 0 },
    el('table', {},
      el('thead', {}, el('tr', {}, ...hovud.map((h) => h ? el('th', { scope: 'col' }, h) : el('td')))),
      el('tbody', {}, ...rader.map((r) => el('tr', {}, ...r.map((c) => el('td', {}, c)))))));
}
const meld = (tekst: string) => ($('admin-melding').textContent = tekst);

// ---------- Session ----------
let okt: Okt | null = null;
let niva: Niva | null = null;
let egNamn = '';
const PERSON = 'admin_personar?select=user_id,epost,namn,admin_tilgang(admin_roller(id,namn,niva,verna))';
const rollene = (p: Person) => p.admin_tilgang.map((t) => t.admin_roller);

function lagreOkt(d: { access_token: string; refresh_token: string; expires_in: number; user: { id: string } } | null) {
  okt = d && { access_token: d.access_token, refresh_token: d.refresh_token, gaarUt: Date.now() + d.expires_in * 1000, id: d.user.id };
  try {
    if (okt) sessionStorage.setItem(LAGER, JSON.stringify(okt));
    else sessionStorage.removeItem(LAGER);
  } catch {
    // Without storage the session lasts until the page is left.
  }
}
const auth = (sti: string, body: object, headers: Record<string, string> = {}, method = 'POST') =>
  fetch(`${PROSJEKT}/auth/v1/${sti}`, {
    method, headers: { apikey: nokkel, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });

class Utlogga extends Error {}
let fornying: Promise<void> | null = null;
/** A valid access token, renewed shortly before it expires. Parallel calls share one renewal. */
async function token(): Promise<string> {
  if (!okt) throw new Utlogga();
  if (okt.gaarUt - Date.now() < 60_000) {
    fornying ??= auth('token?grant_type=refresh_token', { refresh_token: okt.refresh_token })
      .then(async (r) => {
        if (r.ok) lagreOkt(await r.json());
        else if (r.status < 500 && r.status !== 429) lagreOkt(null);
        else throw new Error(`HTTP ${r.status}`);
      })
      .finally(() => (fornying = null));
    await fornying;
  }
  if (!okt) throw new Utlogga();
  return okt.access_token;
}

/** A call to the database as the signed-in person. */
async function db<T>(sti: string, method = 'GET', body?: object): Promise<T> {
  const svar = await fetch(`${PROSJEKT}/rest/v1/${sti}`, {
    method,
    headers: {
      apikey: nokkel, Authorization: `Bearer ${await token()}`,
      ...(body && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && !sti.startsWith('rpc/') && { Prefer: 'return=representation' }),
    },
    body: body && JSON.stringify(body),
  });
  if (svar.status === 401) {
    lagreOkt(null);
    throw new Utlogga();
  }
  const tekst = await svar.text();
  const data = tekst ? JSON.parse(tekst) : null;
  if (!svar.ok) throw new Error(data?.message ?? `HTTP ${svar.status}`);
  return data as T;
}
/** Runs a task and tells the person when it fails. */
async function prov(oppgave: () => Promise<void>, meldar: (t: string) => void = meld) {
  try {
    await oppgave();
  } catch (e) {
    if (e instanceof Utlogga) visInnlogging('Du er logga ut. Logg inn på nytt.');
    else meldar(`Noko gjekk gale: ${e instanceof Error ? e.message : 'ukjend feil'}`);
  }
}

function visInnlogging(tekst = '') {
  niva = null;
  $<HTMLDialogElement>('punkt-dialog').close();
  for (const id of ['stat-ut', 'liste-ut', 'status-ut', 'tilgang-ut']) $(id).replaceChildren();
  $('admin-innhald').hidden = true;
  $('admin-kven').hidden = true;
  $('tilgang').hidden = true;
  $('admin-logginn').hidden = false;
  meld(tekst);
}

async function opne() {
  const [person] = await db<Person[]>(`${PERSON}&user_id=eq.${okt!.id}`);
  const roller = person ? rollene(person) : [];
  if (!roller.length) {
    await loggUt('Kontoen din har ikkje tilgang til denne sida. Kontakt administrator.');
    return;
  }
  niva = (['admin', 'rediger', 'bidra', 'les'] as const).find((n) => roller.some((r) => r.niva === n))!;
  egNamn = person.namn || person.epost;
  $('admin-logginn').hidden = true;
  $('admin-innhald').hidden = false;
  $('admin-kven').hidden = false;
  $('admin-kven').textContent = `Innlogga som ${egNamn} (${roller.map((r) => r.namn.toLowerCase()).join(', ')}): ${NIVA[niva]}.`;
  $('liste-ny').hidden = !kanRedigere();
  $('tilgang').hidden = niva !== 'admin';
  meld('');
  // The titles in the overview are used in the statistics, so it comes first.
  await prov(hentStatus);
  await Promise.all([prov(hentStatistikk), prov(hentListe), niva === 'admin' ? prov(hentTilgang) : undefined]);
}

async function loggUt(tekst = 'Du er logga ut.') {
  const t = okt?.access_token;
  lagreOkt(null);
  visInnlogging(tekst);
  if (t) await auth('logout?scope=local', {}, { Authorization: `Bearer ${t}` }).catch(() => undefined);
}

// ---------- Statistics ----------
let titlar: Record<string, string> = {};
let valdSide = '';
let statKall = 0;
const isoDag = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(d);
const plussDagar = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** One bar per day, or per week for long periods. A table with the same numbers stands below the charts. */
type Soyle = { namn: string; visingar: number; inngangar: number; facebook: number };
function soyler(dagar: Dag[], fra: string, til: string): Soyle[] {
  const kart = new Map(dagar.map((d) => [d.dag, d]));
  const steg = (Date.parse(til) - Date.parse(fra)) / 86_400_000 > 100 ? 7 : 1;
  const ut: Soyle[] = [];
  for (let start = fra; start <= til; start = plussDagar(start, steg)) {
    const s: Soyle = { namn: steg === 1 ? visDag(start) : `Veka frå ${visDag(start)}`, visingar: 0, inngangar: 0, facebook: 0 };
    for (let i = 0; i < steg; i++) {
      const d = kart.get(plussDagar(start, i));
      if (d) for (const k of ['visingar', 'inngangar', 'facebook'] as const) s[k] += d[k];
    }
    ut.push(s);
  }
  return ut;
}
function diagram(tittel: string, data: Soyle[], felt: 'visingar' | 'inngangar' | 'facebook'): HTMLElement {
  const maks = Math.max(...data.map((d) => d[felt]), 1);
  const topp = data.reduce((a, b) => (b[felt] > a[felt] ? b : a), data[0]);
  const kvile = topp[felt] ? `Høgast: ${topp.namn}, ${visTal(topp[felt])}` : 'Ingen i perioden';
  const les = el('p', { class: 'meta admin__avlesing' }, kvile);
  const flate = el('div', { class: 'admin__soyler', role: 'img', 'aria-label': `${tittel}. ${kvile}. Tala står i tabellen under.` },
    ...data.map((d) => {
      const s = el('span', { class: 'admin__soyle' }, el('span', { style: `height:${(d[felt] / maks) * 100}%` }));
      s.addEventListener('pointerenter', () => (les.textContent = `${d.namn}: ${visTal(d[felt])}`));
      return s;
    }));
  flate.addEventListener('pointerleave', () => (les.textContent = kvile));
  return el('figure', { class: 'admin__diagram' },
    el('figcaption', {}, el('strong', {}, tittel), les), flate,
    el('p', { class: 'meta admin__akse' }, el('span', {}, data[0].namn), el('span', {}, data[data.length - 1].namn)));
}
/**
 * Days with far more views than a normal day (the median), so nobody takes a robot for readers. Needs a week of
 * numbers to know what is normal, and ignores small numbers.
 */
function uvanlege(dagar: Dag[]): HTMLElement[] {
  const tal = dagar.map((d) => d.visingar).sort((a, b) => a - b);
  if (tal.length < 7) return [];
  const vanleg = tal[Math.floor(tal.length / 2)];
  const hoge = dagar.filter((d) => d.visingar >= 100 && d.visingar > vanleg * 5);
  if (!hoge.length) return [];
  return [el('p', { class: 'admin__varsel' }, el('strong', {}, 'Uvanleg mange visingar: '),
    `${hoge.map((d) => `${visDag(d.dag)} (${visTal(d.visingar)})`).join(', ')}. Ein vanleg dag har om lag ${visTal(vanleg)}. Det kan vere ein robot, eller ei lenkje som er delt mykje. Sjå kvar lesarane kjem frå.`)];
}
/** A list with one proportional bar per line. */
function soyleliste(tittel: string, rader: { namn: string; tal: number }[]): HTMLElement {
  const sum = rader.reduce((n, r) => n + r.tal, 0);
  const maks = Math.max(...rader.map((r) => r.tal), 1);
  return el('div', {}, el('h3', {}, tittel),
    rader.length
      ? el('ul', { class: 'admin__rader' }, ...rader.map((r) =>
          el('li', {}, el('span', {}, r.namn), el('span', { class: 'admin__tal' }, `${visTal(r.tal)} (${Math.round((r.tal / sum) * 100)} %)`),
            el('span', { class: 'admin__strek', 'aria-hidden': 'true' }, el('span', { style: `width:${(r.tal / maks) * 100}%` })))))
      : el('p', { class: 'meta' }, 'Ingen i perioden.'));
}
const flis = (namn: string, tal: string) => el('div', { class: 'admin__flis' }, el('dt', {}, namn), el('dd', {}, tal));

async function hentStatistikk() {
  const dagar = Number(new FormData($<HTMLFormElement>('stat-filter')).get('dagar'));
  const til = isoDag(new Date());
  const fra = plussDagar(til, 1 - dagar);
  const kall = ++statKall;
  const [s, manglar] = await Promise.all([
    db<Statistikk>('rpc/statistikk', 'POST', { p_fra: fra, p_til: til, p_sti: valdSide || null }),
    db<{ sti: string; tal: number; sist: string }[]>('manglande_sider?select=sti,tal,sist&order=tal.desc&limit=20'),
  ]);
  if (kall !== statKall) return; // A newer choice is on its way.
  const ut = $('stat-ut');
  $('stat-side').hidden = !valdSide;
  $('stat-side').querySelector('span')!.textContent = `Viser berre «${titlar[valdSide] ?? valdSide}».`;
  if (!s.start) {
    ut.replaceChildren(el('p', {}, 'Ingen besøk er talde enno. Teljinga startar neste gong nettstaden vert bygd. Står dette her framleis etter eit døgn, sei frå til administrator.'));
    return;
  }
  const fb = s.kanalar.find((k) => k.kanal === 'facebook')?.tal ?? 0;
  const data = soyler(s.dagar, fra, til);
  ut.replaceChildren(
    el('p', { class: 'meta' }, `Talt sidan ${visDag(s.start)}.`),
    el('dl', { class: 'admin__fliser' }, flis('Besøk', visTal(s.inngangar)), flis('Visingar', visTal(s.visingar)), flis('Besøk frå Facebook', visTal(fb))),
    ...uvanlege(s.dagar),
    diagram('Besøk', data, 'inngangar'),
    diagram('Visingar', data, 'visingar'),
    diagram('Besøk frå Facebook', data, 'facebook'),
    el('details', {}, el('summary', {}, 'Tala i tabell'),
      tabell('Besøk over tid', ['Dato', 'Besøk', 'Visingar', 'Besøk frå Facebook'],
        [...data].reverse().map((d) => [d.namn, visTal(d.inngangar), visTal(d.visingar), visTal(d.facebook)]))),
    el('div', { class: 'admin__to' },
      soyleliste('Kvar lesarane kjem frå', s.kanalar.map((k) => ({ namn: KANAL[k.kanal] ?? k.kanal, tal: k.tal }))),
      soyleliste('Nettstader som sender lesarar', s.kjelder.map((k) => ({ namn: k.kjelde, tal: k.tal })))),
  );
  if (!valdSide) {
    ut.append(el('h3', {}, 'Mest lesne sider'),
      tabell('Mest lesne sider', ['Side', 'Besøk', 'Visingar', 'Besøk frå Facebook', ''],
        s.sider.map((r) => [
          lenkje(r.sti, titlar[r.sti] ?? r.sti), visTal(r.inngangar), visTal(r.visingar), visTal(r.facebook),
          knapp('Vis over tid', () => {
            valdSide = r.sti;
            void prov(hentStatistikk).then(() => $('statistikk').scrollIntoView());
          }, { 'aria-label': `Vis over tid: ${titlar[r.sti] ?? r.sti}` }),
        ])));
    if (manglar.length) {
      ut.append(el('details', {}, el('summary', {}, `Adresser som ikkje finst (${manglar.length})`),
        el('p', { class: 'meta' }, 'Nokon har prøvd å opne desse. Gamle adresser som går att ofte, bør vidaresendast.'),
        tabell('Adresser som ikkje finst', ['Adresse', 'Gonger', 'Sist'], manglar.map((m) => [m.sti, visTal(m.tal), visDag(m.sist)]))));
    }
  }
}

// ---------- Work list ----------
let liste: Arbeidspunkt[] = [];
let aktiv: Arbeidspunkt | null = null;
/** Open comment boxes, so they stay open when the list is drawn again. */
const opneMerknader = new Set<number>();

const kanRedigere = () => niva === 'rediger' || niva === 'admin';
const kanBidra = () => niva === 'bidra' || kanRedigere();

async function hentListe() {
  liste = await db<Arbeidspunkt[]>('arbeidsliste?select=*,arbeidsliste_merknader(id,tekst,namn,oppretta)&order=sortering,id&arbeidsliste_merknader.order=id');
  teiknListe();
}
function teiknListe() {
  const f = new FormData($<HTMLFormElement>('liste-filter'));
  const vis = liste.filter((p) => (p.status === 'ferdig') === (f.get('vis') === 'ferdig') && (!f.get('kategori') || p.kategori === f.get('kategori')));
  const grupper = (Object.keys(ARBEID.fase) as (keyof typeof ARBEID.fase)[]).map((fase) => ({ fase, punkt: vis.filter((p) => p.fase === fase) }));
  $('liste-ut').replaceChildren(...grupper.flatMap(({ fase, punkt }) => punkt.length ? [
    el('h3', {}, `${ARBEID.fase[fase]} (${punkt.length})`),
    el('ul', { class: 'admin__liste' }, ...punkt.map((p) => el('li', {},
      el('div', {},
        el('p', {}, el('strong', {}, p.tittel)),
        ...(p.detalj ? [el('p', { class: 'admin__detalj' }, p.detalj)] : []),
        el('p', { class: 'meta' }, [ARBEID.kategori[p.kategori], ARBEID.status[p.status], p.ansvar && `Ansvarleg: ${p.ansvar}`, `Endra ${visDag(p.oppdatert)}`].filter(Boolean).join('. ') + '. ',
          ...(p.lenkje ? [lenkje(p.lenkje, 'Opne')] : [])),
        merknader(p)),
      ...(kanBidra() ? [el('div', { class: 'admin__knappar' },
        statusval(p),
        ...(p.ansvar === egNamn || p.status === 'ferdig' ? [] : [knapp('Ta oppgåva', () =>
          void prov(() => endrePunkt(p.id, { ansvar: egNamn, status: 'arbeid' })), { 'aria-label': `Ta oppgåva: ${p.tittel}` })]),
        ...(kanRedigere() ? [knapp('Endre', () => opnePunkt(p), { 'aria-label': `Endre: ${p.tittel}` })] : []))] : []),
    ))),
  ] : []));
  if (!vis.length) $('liste-ut').append(el('p', { class: 'meta' }, 'Ingen punkt her.'));
}
function statusval(p: Arbeidspunkt): HTMLElement {
  const val = el('select', { 'aria-label': `Status: ${p.tittel}` },
    ...Object.entries(ARBEID.status).map(([id, namn]) => el('option', { value: id }, namn)));
  val.value = p.status;
  val.addEventListener('change', () => void prov(() => endrePunkt(p.id, { status: val.value as Arbeidspunkt['status'] })));
  return val;
}
function merknader(p: Arbeidspunkt): HTMLElement {
  const alle = p.arbeidsliste_merknader;
  if (!alle.length && !kanBidra()) return el('span');
  const boks = el('details', {}, el('summary', {}, alle.length ? `Merknader (${alle.length})` : 'Skriv merknad'),
    ...alle.map((m) => el('p', { class: 'admin__detalj' }, el('strong', {}, `${m.namn}, ${visDag(m.oppretta)}: `), m.tekst)));
  boks.open = opneMerknader.has(p.id);
  boks.addEventListener('toggle', () => (boks.open ? opneMerknader.add(p.id) : opneMerknader.delete(p.id)));
  if (kanBidra()) {
    const felt = el('textarea', { rows: 2, maxlength: 2000, 'aria-label': `Merknad til: ${p.tittel}` });
    boks.append(felt, knapp('Lagre merknad', () => {
      if (!felt.value.trim()) return;
      void prov(async () => {
        await db('arbeidsliste_merknader', 'POST', { punkt_id: p.id, tekst: felt.value.trim() });
        await hentListe();
      });
    }));
  }
  return boks;
}
/** Row level security answers with no rows instead of an error when the person may not change the row. */
async function endrePunkt(id: number, endring: Partial<Arbeidspunkt>) {
  const rader = await db<Arbeidspunkt[]>(`arbeidsliste?id=eq.${id}`, 'PATCH', endring);
  if (!rader.length) throw new Error('punktet vart ikkje endra. Det kan vere sletta, eller du manglar løyve.');
  await hentListe();
}
function opnePunkt(p: Arbeidspunkt | null) {
  aktiv = p;
  const skjema = $<HTMLFormElement>('punkt-skjema');
  skjema.reset();
  if (p) for (const felt of ['tittel', 'detalj', 'status', 'kategori', 'fase', 'ansvar', 'lenkje'] as const) {
    (skjema.elements.namedItem(felt) as HTMLInputElement).value = p[felt];
  }
  $('punkt-slett').hidden = !p;
  $('punkt-melding').textContent = '';
  $<HTMLDialogElement>('punkt-dialog').showModal();
}

// ---------- State of the site ----------
const punktliste = (punkt: Punkt[]) =>
  el('ul', {}, ...punkt.map((p) => el('li', {}, p.href ? lenkje(p.href, p.namn) : p.namn, ...(p.note ? [el('span', { class: 'meta' }, ` ${p.note}`)] : []))));

async function hentStatus() {
  const svar = await fetch('/admin/data/status.json', { headers: { Authorization: `Bearer ${await token()}` } });
  if (!svar.ok) throw new Error(`fekk ikkje henta status for nettstaden (HTTP ${svar.status})`);
  const s = (await svar.json()) as Status;
  titlar = s.titlar;
  const bygd = new Date(s.bygd);
  const timar = (Date.now() - bygd.getTime()) / 3_600_000;
  $('status-ut').replaceChildren(
    el('p', {}, `Sist bygd ${bygd.toLocaleString('nn-NO', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Oslo' })}${s.versjon ? ` (versjon ${s.versjon})` : ''}.`),
    // The nightly build runs every 24 hours, so two missed nights mean that something is wrong.
    ...(timar > 50 ? [el('p', { class: 'admin__varsel' }, 'Merk: nettstaden er ikkje bygd dei siste to døgna. Den nattlege bygginga kan ha stogga. Sjå Netlify.')] : []),
    el('dl', { class: 'admin__fliser' }, ...s.tal.map((t) => flis(t.namn, visTal(t.tal)))),
    el('h3', {}, 'Dette manglar i innhaldet'),
    el('p', { class: 'meta' }, 'Vert talt automatisk kvar gong nettstaden vert bygd.'),
    ...s.manglar.map((m) => m.punkt.length
      ? el('details', { class: 'admin__mangel' },
          el('summary', {}, `${m.tittel}: ${visTal(m.punkt.length)} av ${visTal(m.av)}`),
          el('p', { class: 'meta' }, m.forklaring, ...(m.lenkje ? [' ', lenkje(m.lenkje.href, m.lenkje.namn)] : [])), punktliste(m.punkt))
      : el('p', { class: 'admin__mangel' }, `${m.tittel}: ingen`)),
    el('h3', {}, 'Planlagt publisering'),
    s.planlagt.length ? punktliste(s.planlagt) : el('p', { class: 'meta' }, 'Ingenting er planlagt.'),
  );
}

// ---------- Access ----------
async function hentTilgang() {
  const [personar, roller] = await Promise.all([
    db<Person[]>(`${PERSON}&order=namn`), db<Rolle[]>('admin_roller?select=id,namn,niva,verna&order=sortering'),
  ]);
  $('tilgang-rolle').replaceChildren(...roller.map((r) => el('option', { value: r.id }, `${r.namn} (${NIVA[r.niva]})${r.verna ? ', kan ikkje takast bort her' : ''}`)));
  const rader = personar.flatMap((p) => rollene(p).map((r) => {
    const id = `tilgang-${p.user_id}-${r.id}`;
    return [p.namn, p.epost, r.namn, NIVA[r.niva], r.verna ? 'Fast' : knapp('Ta bort', () => {
      if (!stadfest(id)) return;
      void prov(async () => {
        await db('rpc/fjern_tilgang', 'POST', { p_user_id: p.user_id, p_rolle: r.id });
        await hentTilgang();
        meld(`${p.namn || p.epost} har ikkje rolla «${r.namn}» lenger.`);
      });
    }, { 'aria-label': `Ta bort rolla ${r.namn} frå ${p.namn || p.epost}`, 'data-stadfest': id })];
  }));
  $('tilgang-ut').replaceChildren(tabell('Kven som har tilgang', ['Namn', 'E-post', 'Rolle', 'Tilgang', ''], rader));
}
/** Two-step buttons: the first click asks, the second within five seconds does it. */
function stadfest(id: string): boolean {
  const k = document.querySelector<HTMLButtonElement>(`[data-stadfest="${id}"]`)!;
  if (k.dataset.spurt) return true;
  const [tekst, namn] = [k.textContent, k.getAttribute('aria-label')];
  k.dataset.spurt = '1';
  k.textContent = 'Er du sikker?';
  k.removeAttribute('aria-label');
  setTimeout(() => {
    delete k.dataset.spurt;
    k.textContent = tekst;
    if (namn) k.setAttribute('aria-label', namn);
  }, 5000);
  return false;
}

// ---------- Events ----------
const skjema = (id: string, handter: (f: FormData, s: HTMLFormElement) => Promise<void>, meldar = meld) =>
  $<HTMLFormElement>(id).addEventListener('submit', (e) => {
    e.preventDefault();
    const s = e.currentTarget as HTMLFormElement;
    const send = s.querySelector<HTMLButtonElement>('[type=submit]')!;
    send.disabled = true;
    void prov(() => handter(new FormData(s), s), meldar).finally(() => (send.disabled = false));
  });

skjema('admin-logginn', async (f, s) => {
  const svar = await auth('token?grant_type=password', { email: f.get('epost'), password: f.get('passord') });
  if (!svar.ok) {
    meld(svar.status === 429 ? 'For mange forsøk. Vent litt og prøv på nytt.' : svar.status < 500 ? 'Feil e-post eller passord.' : 'Innlogginga er nede. Prøv seinare.');
    return;
  }
  lagreOkt(await svar.json());
  s.reset();
  await opne();
});
skjema('konto-passord', async (f, s) => {
  const svar = await auth('user', { password: f.get('passord') }, { Authorization: `Bearer ${await token()}` }, 'PUT');
  if (!svar.ok) throw new Error((await svar.json().catch(() => null))?.msg ?? `HTTP ${svar.status}`);
  s.reset();
  meld('Passordet er bytt.');
});
skjema('tilgang-gi', async (f, s) => {
  await db('rpc/gi_tilgang', 'POST', { p_epost: f.get('epost'), p_rolle: f.get('rolle'), p_namn: f.get('namn') });
  s.reset();
  await hentTilgang();
  meld('Rolla er lagra.');
});
skjema('punkt-skjema', async (f) => {
  const verdiar = Object.fromEntries([...f].map(([k, v]) => [k, String(v).trim()]));
  if (aktiv) await endrePunkt(aktiv.id, verdiar);
  else {
    await db('arbeidsliste', 'POST', verdiar);
    await hentListe();
  }
  $<HTMLDialogElement>('punkt-dialog').close();
}, (t) => ($('punkt-melding').textContent = t));
for (const id of ['stat-filter', 'liste-filter']) $(id).addEventListener('submit', (e) => e.preventDefault());
$('stat-filter').addEventListener('change', () => void prov(hentStatistikk));
$('liste-filter').addEventListener('change', teiknListe);
$('stat-side').querySelector('button')!.addEventListener('click', () => {
  valdSide = '';
  void prov(hentStatistikk);
});
$('liste-ny').addEventListener('click', () => opnePunkt(null));
$('punkt-avbryt').addEventListener('click', () => $<HTMLDialogElement>('punkt-dialog').close());
$('punkt-slett').dataset.stadfest = 'punkt';
$('punkt-slett').addEventListener('click', () => {
  const p = aktiv;
  if (!p || !stadfest('punkt')) return;
  void prov(async () => {
    await db(`arbeidsliste?id=eq.${p.id}`, 'DELETE');
    await hentListe();
    $<HTMLDialogElement>('punkt-dialog').close();
  }, (t) => ($('punkt-melding').textContent = t));
});
$('admin-loggut').addEventListener('click', () => void loggUt());

// ---------- Start ----------
try {
  okt = JSON.parse(sessionStorage.getItem(LAGER) ?? 'null');
} catch {
  okt = null;
}
if (!nokkel) meld('Innlogginga er ikkje sett opp her: SUPABASE_PUBLISHABLE_KEY manglar i bygginga.');
else if (okt) void prov(opne);
else visInnlogging();
