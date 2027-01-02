/**
 * Quiz: put each text on the right book. The notes lie in a row that stays at the top; one is always chosen, so a
 * press on a book is enough. Notes can also be dragged with a mouse. Press a placed note to take it back.
 */
import type { Bok, Lapp, Niva } from '../../lib/quiz';
import { dom, el, knapp, melding, start, stokk, val } from './felles';

const { rot, data } = start<{ boker: Bok[]; lappar: Lapp[]; nivaa: Niva[] }>();

let niva = data.nivaa[0];
let medEinGong = false;
let sjekka = false;
let lappar: Lapp[] = [];
let valt: Lapp | undefined;
const plass = new Map<Lapp, string>();

const status = melding();
const bunke = el('ul', { class: 'quiz-bunke__lappar' });
const teljar = el('p', { class: 'quiz-bunke__tal' });
const hylle = el('ul', { class: 'quiz-hylle' });

const erRett = (l: Lapp) => l.boker.includes(plass.get(l) ?? '');
const attende = () => lappar.filter((l) => !plass.has(l));
const boktittel = (id: string) => data.boker.find((b) => b.id === id)!.tittel;

function nyRunde() {
  lappar = stokk(data.lappar.filter((l) => l.boker.some((b) => niva.boker.includes(b))));
  plass.clear();
  sjekka = false;
  valt = lappar[0];
  status.textContent = '';
  teikn();
}

function legg(l: Lapp, bok: string) {
  const rest = attende();
  const i = rest.indexOf(l);
  plass.set(l, bok);
  sjekka = false;
  // The next note is chosen right away.
  valt = (i >= 0 ? rest[i + 1] : undefined) ?? attende()[0];
  status.textContent = medEinGong
    ? `${l.tittel}: ${erRett(l) ? 'rett' : 'feil bok'}.`
    : attende().length
      ? `${l.tittel} ligg på ${boktittel(bok)}.`
      : 'Alle lappane er lagde ut. Trykk «Sjekk svara».';
  teikn();
}

function taAttende(l: Lapp) {
  plass.delete(l);
  sjekka = false;
  valt = l;
  status.textContent = `${l.tittel} ligg i bunken att.`;
  teikn();
  bunke.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function sjekk() {
  sjekka = true;
  const rette = lappar.filter(erRett).length;
  const ute = plass.size;
  const att = lappar.length - ute;
  status.textContent =
    rette === lappar.length
      ? `Alle ${rette} er rette. Full pott!`
      : !ute
        ? 'Ingen lappar er lagde ut enno.'
        : `${rette} av ${ute} er rette. ${ute > rette ? 'Trykk på ein lapp som ligg feil for å prøve på nytt. ' : ''}${att ? `${att} ligg att i bunken.` : ''}`.trim();
  teikn();
}

const dragbar = <T extends HTMLElement>(n: T, l: Lapp): T => {
  n.draggable = true;
  n.addEventListener('dragstart', (e) => {
    e.dataTransfer!.setData('text/plain', l.id);
    e.dataTransfer!.effectAllowed = 'move';
  });
  return n;
};

function plassert(l: Lapp) {
  const vis = sjekka || medEinGong;
  const rett = erRett(l);
  return el(
    'li',
    {},
    dragbar(
      el(
        'button',
        { type: 'button', class: `quiz-lapp${vis ? ` er-${rett ? 'rett' : 'feil'}` : ''}`, onclick: () => taAttende(l) },
        el('strong', { lang: l.lang }, l.tittel),
        vis && dom(rett, rett ? 'Rett' : sjekka ? `Rett bok: ${l.boker.map(boktittel).join(' eller ')}` : 'Feil bok'),
        el('span', { class: 'visually-hidden' }, ' Ta attende'),
      ),
      l,
    ),
  );
}

function bok(b: Bok) {
  const leggHer = () => {
    if (!valt) return;
    legg(valt, b.id);
    hylle.querySelector<HTMLElement>(`[data-bok="${b.id}"]`)?.focus({ preventScroll: true });
  };
  const li = el(
    'li',
    { class: 'quiz-bok' },
    el(
      'button',
      { type: 'button', class: 'quiz-bok__rygg', 'data-bok': b.id, onclick: leggHer },
      el('span', { class: 'visually-hidden' }, 'Legg lappen på '),
      el('strong', {}, b.tittel),
      el('span', {}, `${b.ar} · ${b.sjanger}`),
    ),
    el('ul', { class: 'quiz-bok__lappar' }, ...lappar.filter((l) => plass.get(l) === b.id).map(plassert)),
  );
  li.addEventListener('dragover', (e) => {
    e.preventDefault();
    li.classList.add('er-over');
  });
  li.addEventListener('dragleave', () => li.classList.remove('er-over'));
  li.addEventListener('drop', (e) => {
    const l = lappar.find((x) => x.id === e.dataTransfer?.getData('text/plain'));
    if (!l) return;
    e.preventDefault();
    legg(l, b.id);
  });
  return li;
}

function teikn() {
  const rest = attende();
  const rulla = bunke.scrollLeft;
  teljar.textContent = rest.length ? `${rest.length} av ${lappar.length} lappar att. Trykk på boka den valde lappen høyrer til.` : 'Alle lappane er lagde ut.';
  bunke.hidden = rest.length === 0;
  bunke.replaceChildren(
    ...rest.map((l) =>
      el(
        'li',
        {},
        dragbar(
          el(
            'button',
            {
              type: 'button',
              class: 'quiz-lapp',
              'aria-pressed': String(l === valt),
              onclick: () => {
                valt = l;
                for (const b of bunke.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.lapp === l.id));
              },
              'data-lapp': l.id,
            },
            el('span', { class: 'meta' }, l.type),
            el('strong', { lang: l.lang }, l.tittel),
            l.hint && el('span', {}, l.hint),
          ),
          l,
        ),
      ),
    ),
  );
  // Keep the chosen note in view without moving the page.
  bunke.scrollLeft = rulla;
  const n = bunke.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement;
  if (n) {
    const venstre = n.offsetLeft - bunke.offsetLeft;
    if (venstre < bunke.scrollLeft || venstre + n.offsetWidth > bunke.scrollLeft + bunke.clientWidth) bunke.scrollLeft = venstre;
  }
  hylle.replaceChildren(...data.boker.filter((b) => niva.boker.includes(b.id)).map(bok));
}

rot.replaceChildren(
  el(
    'div',
    { class: 'quiz-linje' },
    val(
      'Nivå',
      'niva',
      data.nivaa.map((n) => ({ id: n.id, tekst: `${n.namn}: ${n.boker.length} bøker` })),
      niva.id,
      (id) => {
        niva = data.nivaa.find((n) => n.id === id)!;
        nyRunde();
      },
    ),
    el(
      'label',
      { class: 'quiz-kryss' },
      el('input', {
        type: 'checkbox',
        autocomplete: 'off',
        onchange: (e: Event) => {
          medEinGong = (e.target as HTMLInputElement).checked;
          teikn();
        },
      }),
      'Vis rett eller feil med ein gong',
    ),
  ),
  el('section', { class: 'quiz-bunke', 'aria-label': 'Lappar' }, teljar, bunke),
  hylle,
  status,
  el('div', { class: 'quiz-linje quiz-linje--start' }, knapp('Sjekk svara', sjekk), knapp('Start på nytt', nyRunde, { class: 'btn btn--outline' })),
);
nyRunde();
