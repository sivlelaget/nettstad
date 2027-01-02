/** Shared helpers for the quizzes. All text is set as text, never as HTML, and nothing is stored in the browser. */
type Barn = Node | string | false | null | undefined;
type Eigenskapar = Record<string, string | number | boolean | null | undefined | ((e: never) => void)>;

/** Makes an element. `onclick` etc. become listeners; true gives an empty attribute; false, null and undefined are left out. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, eig: Eigenskapar = {}, ...barn: Barn[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (typeof v === 'function') n.addEventListener(k.slice(2), v as EventListener);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : String(v));
  }
  n.append(...barn.filter((b): b is Node | string => b !== false && b != null));
  return n;
}

export const knapp = (tekst: string, onclick: () => void, eig: Eigenskapar = {}) => el('button', { type: 'button', class: 'btn', onclick, ...eig }, tekst);

/** The game's root element and its data (Quizside.astro). */
export function start<T>(): { rot: HTMLElement; data: T } {
  const rot = document.querySelector<HTMLElement>('[data-quiz]')!;
  return { rot, data: JSON.parse(rot.dataset.quiz!) as T };
}

/** A shuffled copy. */
export function stokk<T>(liste: readonly T[]): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Radio buttons drawn as chips, the same look as the filter on the timeline page. */
export function val(tittel: string, namn: string, alternativ: { id: string; tekst: string }[], valt: string, endra: (id: string) => void) {
  return el(
    'fieldset',
    { class: 'tidsfilter' },
    el('legend', { class: 'tidsside__merke' }, tittel),
    ...alternativ.map((a) =>
      el(
        'label',
        {},
        el('input', { type: 'radio', name: namn, value: a.id, autocomplete: 'off', checked: a.id === valt, onchange: () => endra(a.id) }),
        el('span', {}, a.tekst),
      ),
    ),
  );
}

/** «✓ Rett» or «✗ Feil»: icon and word, so the colour is never alone. */
export const dom = (rett: boolean, tekst = rett ? 'Rett' : 'Feil') =>
  el('span', { class: `quiz-dom quiz-dom--${rett ? 'rett' : 'feil'}` }, el('span', { 'aria-hidden': 'true' }, rett ? '✓ ' : '✗ '), tekst);

/** A message that screen readers announce. */
export const melding = () => el('p', { class: 'quiz-melding', role: 'status' });
