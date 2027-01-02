/**
 * Quiz along the life of Per Sivle: one or two questions at each stop, then a sorting task with events from the timeline.
 * Points, streaks, jokers and badges last until the page is closed.
 */
import type { Hending, Sporsmal, Stopp } from '../../lib/quiz';
import { dom, el, knapp, melding, start, stokk } from './felles';

const { rot, data } = start<{ stopp: Stopp[]; hendingar: Hending[] }>();

type NivaId = 'lett' | 'middels' | 'vanskeleg';
/** `ekstra`: stops with two questions. `vekt`: how often questions of level 1, 2 and 3 are drawn (0 = never). */
const NIVA = {
  lett: { namn: 'Lett', gonger: 1, ekstra: 0, svar: 3, jokrar: 2, tid: 0, sorter: 4, vekt: [4, 1, 0] },
  middels: { namn: 'Middels', gonger: 1.5, ekstra: 3, svar: 4, jokrar: 1, tid: 0, sorter: 6, vekt: [1, 4, 1] },
  vanskeleg: { namn: 'Vanskeleg', gonger: 2, ekstra: 6, svar: 4, jokrar: 0, tid: 20, sorter: 8, vekt: [0, 1, 4] },
};
const NIVANAMN = ['', 'Lett', 'Middels', 'Vanskeleg'];
const RANG: [number, string][] = [[0, 'Gjetargut'], [0.4, 'Folkehøgskuleelev'], [0.6, 'Redaktør'], [0.8, 'Skald'], [0.95, 'Nasjonaldiktar']];

type Oppgave = Sporsmal & { stopp: number; alternativ: string[] };
type Runde = {
  niva: NivaId;
  oppgaver: Oppgave[];
  nr: number;
  /** The chosen answer; '' when the time ran out; undefined before the answer. */
  svart?: string;
  borte: string[];
  jokrar: number;
  poeng: number;
  sist: number;
  rette: number;
  rekkje: number;
  lengst: number;
  raskast: number;
  feilstopp: Set<number>;
  sortering: Hending[];
  sortert: boolean;
  merke: string[];
};

const rekord: Partial<Record<NivaId, number>> = {};
const merke = new Set<string>();
let medTid = true;
let r: Runde | undefined;
let klokke: number | undefined;
let starta = 0;

function trekk<T>(liste: T[], vekt: (t: T) => number): T {
  let att = Math.random() * liste.reduce((sum, t) => sum + vekt(t), 0);
  return liste.find((t) => (att -= vekt(t)) < 0) ?? liste[liste.length - 1];
}

function nyRunde(id: NivaId) {
  const n = NIVA[id];
  const aktuelle = data.stopp.map((s) => s.sporsmal.filter((q) => n.vekt[q.niva - 1] > 0));
  const doble = new Set(stokk(aktuelle.flatMap((a, i) => (a.length > 1 ? [i] : []))).slice(0, n.ekstra));
  const oppgaver = aktuelle.flatMap((liste, stopp) => {
    const att = [...liste];
    return Array.from({ length: doble.has(stopp) ? 2 : 1 }, () => {
      const q = trekk(att, (x) => n.vekt[x.niva - 1]);
      att.splice(att.indexOf(q), 1);
      return { ...q, stopp, alternativ: stokk([q.rett, ...stokk(q.feil).slice(0, n.svar - 1)]) };
    }).sort((a, b) => a.niva - b.niva);
  });
  // One event from each year, so there is only one right order.
  const ulike = stokk(data.hendingar).filter((h, i, alle) => alle.findIndex((x) => x.ar === h.ar) === i).slice(0, n.sorter);
  let sortering = stokk(ulike);
  if (erSortert(sortering)) sortering = sortering.reverse();
  r = { niva: id, oppgaver, nr: 0, borte: [], jokrar: n.jokrar, poeng: 0, sist: 0, rette: 0, rekkje: 0, lengst: 0, raskast: Infinity, feilstopp: new Set(), sortering, sortert: false, merke: [] };
  visSporsmal();
}
const erSortert = (h: Hending[]) => h.every((x, i) => !i || h[i - 1].ar <= x.ar);

const tidsgrense = () => (medTid && r ? NIVA[r.niva].tid : 0);
const sekund = () => (performance.now() - starta) / 1000;

function startKlokke(vis: HTMLElement) {
  stoppKlokke();
  starta = performance.now();
  const tid = tidsgrense();
  if (!tid) return;
  klokke = window.setInterval(() => {
    const att = tid - sekund();
    vis.textContent = `${Math.max(0, Math.ceil(att))} s att`;
    if (att <= 0) svar('');
  }, 200);
}
const stoppKlokke = () => window.clearInterval(klokke);

function svar(valt: string) {
  if (!r || r.svart !== undefined) return;
  const q = r.oppgaver[r.nr];
  const brukt = sekund();
  const tid = tidsgrense();
  stoppKlokke();
  r.svart = valt;
  r.sist = 0;
  if (valt === q.rett) {
    r.rette++;
    r.rekkje++;
    r.lengst = Math.max(r.lengst, r.rekkje);
    r.raskast = Math.min(r.raskast, brukt);
    const poeng = 100 * NIVA[r.niva].gonger + Math.min(r.rekkje - 1, 5) * 20 + (tid ? Math.round(Math.max(0, tid - brukt) * 5) : 0);
    r.sist = Math.round(r.borte.length ? poeng / 2 : poeng);
    r.poeng += r.sist;
  } else {
    r.rekkje = 0;
    r.feilstopp.add(q.stopp);
  }
  visSporsmal();
}

function neste() {
  if (!r) return;
  r.nr++;
  r.svart = undefined;
  r.borte = [];
  if (r.nr < r.oppgaver.length) visSporsmal();
  else visSortering();
}

function joker() {
  if (!r || !r.jokrar || r.borte.length) return;
  const q = r.oppgaver[r.nr];
  r.jokrar--;
  r.borte = stokk(q.alternativ.filter((a) => a !== q.rett)).slice(0, q.alternativ.length - 2);
  visSporsmal(true);
}

/** Draws the page and moves focus to what comes next, just below the header. */
function vis(fokus: HTMLElement | null, ...innhald: HTMLElement[]) {
  rot.replaceChildren(...innhald);
  if (!fokus) return;
  fokus.focus({ preventScroll: true });
  const ro = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (fokus.closest<HTMLElement>('.quiz-spm') ?? fokus).scrollIntoView({ block: 'nearest', behavior: ro ? 'auto' : 'smooth' });
}

function statuslinje() {
  const { niva, poeng, rekkje, nr, oppgaver } = r!;
  return el(
    'div',
    { class: 'quiz-status' },
    el('span', {}, el('strong', {}, NIVA[niva].namn)),
    el('span', {}, 'Poeng ', el('strong', {}, String(poeng))),
    el('span', {}, 'På rad ', el('strong', {}, String(rekkje))),
    knapp('Avslutt', visStart, { class: 'btn btn--outline btn--small' }),
    el('progress', { max: oppgaver.length + 1, value: Math.min(nr, oppgaver.length), 'aria-label': 'Framgang i quizen' }),
  );
}

/** The timeline: finished stops with a summary, the current one with the question, and the rest locked. */
function tidslinje(kort?: HTMLElement) {
  const no = r!.oppgaver[r!.nr]?.stopp ?? data.stopp.length;
  return el(
    'ol',
    { class: 'quiz-liv' },
    ...data.stopp.map((s, i) =>
      el(
        'li',
        { class: i < no ? 'er-open' : i === no ? 'er-no' : 'er-laast' },
        el('p', { class: 'quiz-liv__ar' }, String(s.ar)),
        i <= no ? el('h2', {}, s.tittel) : el('p', { class: 'meta' }, 'Låst'),
        i < no && el('p', {}, s.samandrag),
        i < no && dom(!r!.feilstopp.has(i), r!.feilstopp.has(i) ? 'Feil svar her' : 'Rett'),
        i === no && kort,
      ),
    ),
  );
}

function visSporsmal(etterJoker = false) {
  const { oppgaver, nr, svart, borte, jokrar, sist, rekkje } = r!;
  const q = oppgaver[nr];
  const ferdig = svart !== undefined;
  const tid = el('span', { class: 'quiz-spm__tid' });
  const sporsmal = el('h3', { tabindex: -1 }, q.sporsmal);
  const vidare = knapp(nr + 1 < oppgaver.length ? 'Neste spørsmål' : 'Til siste oppgåve', neste);
  const kort = el(
    'div',
    { class: 'quiz-spm' },
    el('p', { class: 'meta' }, `Spørsmål ${nr + 1} av ${oppgaver.length} · ${NIVANAMN[q.niva]} `, tid),
    sporsmal,
    el(
      'ul',
      { class: 'quiz-svar' },
      ...q.alternativ.map((a) => {
        const rett = ferdig && a === q.rett;
        const feil = ferdig && !rett && a === svart;
        return el(
          'li',
          {},
          el(
            'button',
            { type: 'button', class: rett ? 'er-rett' : feil ? 'er-feil' : '', disabled: ferdig || borte.includes(a), onclick: () => svar(a) },
            a,
            (rett || feil) && dom(rett, rett ? 'Rett svar' : 'Svaret ditt'),
          ),
        );
      }),
    ),
    !ferdig &&
      NIVA[r!.niva].jokrar > 0 &&
      knapp(borte.length ? 'Joker brukt: halve poeng' : `Fjern feile svar (${jokrar} att)`, joker, { class: 'btn btn--outline btn--small', disabled: !jokrar || borte.length > 0 }),
    ferdig &&
      el(
        'div',
        { class: 'quiz-spm__svar', role: 'status' },
        el('p', {}, el('strong', {}, sist ? `Rett! +${sist} poeng${rekkje > 2 ? `, ${rekkje} på rad` : ''}. ` : svart === '' ? 'Tida gjekk ut. ' : 'Ikkje heilt. '), q.forklaring),
      ),
    ferdig && vidare,
  );
  vis(ferdig ? vidare : etterJoker ? kort.querySelector<HTMLElement>('.quiz-svar button:enabled') : sporsmal, statuslinje(), tidslinje(kort));
  if (!ferdig && !etterJoker) startKlokke(tid);
  else if (!ferdig) kort.querySelector('.quiz-spm__tid')?.remove();
}

function visSortering(fokus?: { plass: number; pil: number }) {
  const { sortering, sortert, niva } = r!;
  const fasit = [...sortering].sort((a, b) => a.ar - b.ar);
  const flytt = (i: number, d: -1 | 1) => () => {
    [sortering[i], sortering[i + d]] = [sortering[i + d], sortering[i]];
    visSortering({ plass: i + d, pil: d < 0 ? 0 : 1 });
  };
  const rette = sortering.filter((h, i) => h === fasit[i]).length;
  const tittel = el('h2', { tabindex: -1 }, 'Siste oppgåve: set hendingane i rett rekkjefølgje');
  const liste = el(
    'ol',
    { class: 'quiz-sorter' },
    ...sortering.map((h, i) =>
      el(
        'li',
        { class: sortert ? `er-${h === fasit[i] ? 'rett' : 'feil'}` : '' },
        el('span', {}, h.tittel),
        sortert
          ? el('span', { class: 'quiz-kort__svar' }, el('strong', {}, String(h.ar)), dom(h === fasit[i]))
          : el(
              'span',
              { class: 'quiz-kort__knappar' },
              el('button', { type: 'button', class: 'quiz-pil', 'aria-label': `Flytt «${h.tittel}» opp`, disabled: i === 0, onclick: flytt(i, -1) }, '↑'),
              el('button', { type: 'button', class: 'quiz-pil', 'aria-label': `Flytt «${h.tittel}» ned`, disabled: i === sortering.length - 1, onclick: flytt(i, 1) }, '↓'),
            ),
      ),
    ),
  );
  const sjekk = () => {
    r!.sortert = true;
    const gonger = NIVA[niva].gonger;
    r!.sist = Math.round(rette * 50 * gonger + (rette === fasit.length ? 150 * gonger : 0));
    r!.poeng += r!.sist;
    visSortering();
  };
  const vidare = sortert ? knapp('Sjå resultatet', () => visResultat(rette === fasit.length)) : knapp('Sjekk rekkjefølgja', sjekk);
  const svar = melding();
  const kort = el('section', { class: 'quiz-spm' }, tittel, el('p', { class: 'meta' }, 'Eldst øvst.'), liste, svar, vidare);
  let maal: HTMLElement | null = sortert ? vidare : tittel;
  if (fokus) {
    const piler = liste.children[fokus.plass].querySelectorAll<HTMLButtonElement>('.quiz-pil');
    maal = piler[fokus.pil].disabled ? piler[1 - fokus.pil] : piler[fokus.pil];
  }
  vis(maal, statuslinje(), kort);
  if (sortert) svar.textContent = `${rette} av ${fasit.length} på rett plass. +${r!.sist} poeng.`;
}

function visResultat(perfektSortering: boolean) {
  const runde = r!;
  const { niva, rette, oppgaver, poeng, lengst, raskast, jokrar } = runde;
  const del = rette / oppgaver.length;
  const tidlegare = rekord[niva];
  rekord[niva] = Math.max(poeng, tidlegare ?? 0);
  const fekk: [boolean, string][] = [
    [lengst >= 5, 'Fem på rad'],
    [lengst >= 10, 'Ti på rad'],
    [rette === oppgaver.length, 'Feilfri'],
    [perfektSortering, 'Tidslinjemeister'],
    [NIVA[niva].jokrar > 0 && jokrar === NIVA[niva].jokrar && del >= 0.8, 'Utan hjelp'],
    [raskast < 4, 'Lynrask'],
    [Object.keys(rekord).length === 3, 'Alle nivå'],
  ];
  for (const [ok, namn] of fekk) if (ok) merke.add(namn);
  const tittel = el('h2', { tabindex: -1 }, RANG.filter(([grense]) => del >= grense).pop()![1]);
  vis(
    tittel,
    el(
      'section',
      { class: 'quiz-spm quiz-resultat' },
      el('p', { class: 'meta' }, `${NIVA[niva].namn}: rangen din`),
      tittel,
      el('p', { class: 'quiz-resultat__poeng' }, `${poeng} poeng`),
      el('p', {}, `${rette} av ${oppgaver.length} rette svar. Lengste rekkje: ${lengst}.`),
      el('p', {}, tidlegare === undefined ? '' : poeng > tidlegare ? `Ny rekord! Den førre var ${tidlegare}.` : `Rekorden din er ${tidlegare}.`),
      merke.size > 0 && el('h3', {}, 'Merka dine'),
      merke.size > 0 && el('ul', { class: 'quiz-merke' }, ...[...merke].map((m) => el('li', {}, m))),
      el(
        'div',
        { class: 'quiz-linje quiz-linje--start' },
        knapp('Spel ein gong til', () => nyRunde(niva)),
        knapp('Vel nivå', visStart, { class: 'btn btn--outline' }),
      ),
    ),
  );
}

function visStart(e?: Event) {
  stoppKlokke();
  r = undefined;
  const tittel = el('h2', { tabindex: -1 }, 'Vel nivå');
  const antal = data.stopp.length;
  vis(
    e ? tittel : null,
    tittel,
    el(
      'ul',
      { class: 'quiz-nivaa' },
      ...(Object.keys(NIVA) as NivaId[]).map((id) => {
        const n = NIVA[id];
        return el(
          'li',
          {},
          el(
            'button',
            { type: 'button', onclick: () => nyRunde(id) },
            el('strong', {}, n.namn),
            el('span', {}, `${antal + n.ekstra} spørsmål med ${n.svar} svar å velje mellom`),
            el('span', {}, n.jokrar ? `${n.jokrar} ${n.jokrar === 1 ? 'joker' : 'jokrar'} som fjernar feile svar` : `${n.tid} sekund per spørsmål, og poeng for fart`),
            rekord[id] !== undefined && el('span', {}, `Rekord: ${rekord[id]} poeng`),
          ),
        );
      }),
    ),
    el(
      'label',
      { class: 'quiz-kryss' },
      el('input', { type: 'checkbox', autocomplete: 'off', checked: !medTid, onchange: (ev: Event) => (medTid = !(ev.target as HTMLInputElement).checked) }),
      'Spel utan tidsgrense',
    ),
  );
}

visStart();
