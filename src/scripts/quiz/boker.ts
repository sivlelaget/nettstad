/**
 * Quiz: put the books in order. Press a book to add it to the timeline, move it with the arrows, or drag with a mouse.
 * Books from the same year may stand in any order.
 */
import type { Bok } from '../../lib/quiz';
import { dom, el, knapp, melding, start, stokk, val } from './felles';

const { rot, data: boker } = start<Bok[]>();
const ANTAL = [
  { n: 5, namn: 'Lett' },
  { n: 7, namn: 'Middels' },
  { n: 10, namn: 'Vanskeleg' },
].filter((a) => a.n < boker.length);

let antal = ANTAL[0]?.n ?? boker.length;
let bunke: Bok[] = [];
let linje: Bok[] = [];
/** After checking: the books that stand right relative to each other. */
let rette: Set<Bok> | undefined;

const status = melding();
const bunkeliste = el('ul', { class: 'quiz-kort' });
const linjeliste = el('ol', { class: 'quiz-kort quiz-kort--linje' });
const sjekkKnapp = knapp('Sjekk svaret', sjekk);
const fasitKnapp = knapp('Vis fasit', fasit, { class: 'btn btn--outline' });

/**
 * The largest set of books already in the right relative order (longest non-decreasing run of years).
 * The ones outside it are those that must be moved.
 */
function rettSett(liste: Bok[]): Set<Bok> {
  const lengd = liste.map(() => 1);
  const forrige = liste.map(() => -1);
  liste.forEach((b, i) => {
    for (let j = 0; j < i; j++)
      if (liste[j].ar <= b.ar && lengd[j] + 1 > lengd[i]) {
        lengd[i] = lengd[j] + 1;
        forrige[i] = j;
      }
  });
  const ut = new Set<Bok>();
  for (let i = lengd.indexOf(Math.max(...lengd)); i >= 0; i = forrige[i]) ut.add(liste[i]);
  return ut;
}

function nyRunde() {
  bunke = stokk(boker).slice(0, antal);
  linje = [];
  rette = undefined;
  status.textContent = '';
  teikn();
}

/** Puts a book on the timeline at `plass`, or back in the pile (undefined). */
function flytt(b: Bok, plass?: number) {
  const fraa = linje.indexOf(b);
  bunke = bunke.filter((x) => x !== b);
  linje = linje.filter((x) => x !== b);
  if (plass === undefined) bunke.push(b);
  else linje.splice(fraa >= 0 && fraa < plass ? plass - 1 : plass, 0, b);
  rette = undefined;
  status.textContent = bunke.length ? '' : 'Alle bøkene er på plass. Trykk «Sjekk svaret».';
  teikn();
}

function sjekk() {
  rette = rettSett(linje);
  const feil = linje.length - rette.size;
  status.textContent = feil
    ? `${rette.size} av ${linje.length} står rett. Flytt dei som er merkte med ✗, og sjekk på nytt.`
    : `Alle ${linje.length} bøkene står rett!`;
  teikn();
}

function fasit() {
  linje = [...linje, ...bunke].sort((a, b) => a.ar - b.ar);
  bunke = [];
  rette = new Set(linje);
  status.textContent = 'Her er den rette rekkjefølgja.';
  teikn();
  status.focus();
}

const innhald = (b: Bok) => [el('strong', { class: 'quiz-kort__tittel' }, b.tittel), el('span', { class: 'meta' }, b.sjanger)];

function dragbar(li: HTMLElement, b: Bok) {
  li.draggable = true;
  li.addEventListener('dragstart', (e) => {
    e.dataTransfer!.setData('text/plain', b.id);
    e.dataTransfer!.effectAllowed = 'move';
  });
  return li;
}
const draga = (e: DragEvent) => boker.find((b) => b.id === e.dataTransfer?.getData('text/plain'));

function linjekort(b: Bok, i: number) {
  // Focus follows the book after a move, so the same key can be pressed again.
  const steg = (d: -1 | 1) => () => {
    flytt(b, d < 0 ? i - 1 : i + 2);
    const ny = linjeliste.children[i + d]?.querySelectorAll<HTMLButtonElement>('.quiz-pil');
    const same = ny?.[d < 0 ? 0 : 1];
    (same?.disabled ? ny?.[d < 0 ? 1 : 0] : same)?.focus();
  };
  const li = el(
    'li',
    { class: rette ? `er-${rette.has(b) ? 'rett' : 'feil'}` : '' },
    ...innhald(b),
    rette && el('span', { class: 'quiz-kort__svar' }, el('strong', {}, String(b.ar)), dom(rette.has(b), rette.has(b) ? 'Rett' : 'Flytt')),
    el(
      'span',
      { class: 'quiz-kort__knappar' },
      el('button', { type: 'button', class: 'quiz-pil', 'aria-label': `Flytt «${b.tittel}» tidlegare`, disabled: i === 0, onclick: steg(-1) }, '←'),
      el('button', { type: 'button', class: 'quiz-pil', 'aria-label': `Flytt «${b.tittel}» seinare`, disabled: i === linje.length - 1, onclick: steg(1) }, '→'),
      el(
        'button',
        {
          type: 'button',
          class: 'quiz-pil',
          'aria-label': `Ta «${b.tittel}» bort frå tidslinja`,
          onclick: () => {
            flytt(b);
            bunkeliste.querySelector<HTMLButtonElement>('li:last-child button')?.focus();
          },
        },
        '✕',
      ),
    ),
  );
  li.addEventListener('dragover', (e) => e.preventDefault());
  li.addEventListener('drop', (e) => {
    const d = draga(e);
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const r = li.getBoundingClientRect();
    if (d !== b) flytt(d, e.clientX > r.left + r.width / 2 ? i + 1 : i);
  });
  return dragbar(li, b);
}

function teikn() {
  bunkeliste.replaceChildren(
    ...bunke.map((b, i) =>
      dragbar(
        el(
          'li',
          {},
          el(
            'button',
            {
              type: 'button',
              class: 'quiz-kort__val',
              onclick: () => {
                flytt(b, linje.length);
                const neste = bunkeliste.children[Math.min(i, bunke.length - 1)]?.querySelector('button');
                (neste ?? sjekkKnapp).focus();
              },
            },
            ...innhald(b),
            el('span', { class: 'visually-hidden' }, ' Legg på tidslinja'),
          ),
        ),
        b,
      ),
    ),
  );
  bunkeliste.parentElement!.hidden = bunke.length === 0;
  linjeliste.replaceChildren(
    ...(linje.length ? linje.map(linjekort) : [el('li', { class: 'quiz-kort__tom' }, 'Trykk på ei bok for å leggje ho her.')]),
  );
  sjekkKnapp.disabled = bunke.length > 0 || rette !== undefined;
}

linjeliste.addEventListener('dragover', (e) => e.preventDefault());
linjeliste.addEventListener('drop', (e) => {
  const d = draga(e);
  if (!d) return;
  e.preventDefault();
  flytt(d, linje.length);
});
status.tabIndex = -1;

rot.replaceChildren(
  el(
    'div',
    { class: 'quiz-linje' },
    val(
      'Kor mange bøker?',
      'antal',
      [...ANTAL.map((a) => ({ id: String(a.n), tekst: `${a.namn}: ${a.n}` })), { id: String(boker.length), tekst: `Alle ${boker.length}` }],
      String(antal),
      (id) => {
        antal = Number(id);
        nyRunde();
      },
    ),
    knapp('Ny runde', nyRunde, { class: 'btn btn--outline btn--small' }),
  ),
  el('section', {}, el('h2', {}, 'Bøkene dine'), bunkeliste),
  el('section', {}, el('h2', {}, 'Tidslinja'), el('p', { class: 'meta' }, 'Eldst først. Flytt med pilene, eller dra med musa. Bøker frå same året kan stå i valfri rekkjefølgje.'), linjeliste),
  status,
  el('div', { class: 'quiz-linje quiz-linje--start' }, sjekkKnapp, fasitKnapp),
);
nyRunde();
