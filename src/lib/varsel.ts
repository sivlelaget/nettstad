/**
 * Everything on the site the bell (src/components/sideskall/Varsel.astro) can report as new.
 * Built into /nytt.json (src/pages/nytt.json.ts), which the bell fetches only for visitors who have
 * opened it before. Kept out of the HTML, since the site will have a couple of hundred poems.
 *
 * Ids: a:<slug> article, m:<slug> Månadens dikt, q:<slug> Vekas sitat, k:<slug> event, u:<slug> publication,
 * o:<slug> omtale, t:<slug> text (poem, story, novel, lecture), s:<slug> page.
 * The part before the colon is the kind. A new kind needs no migration: the bell adds what exists of it to
 * the baseline of visitors who have not met the kind before.
 * No dates are needed: «new» means «not in the visitor's baseline». Only the current Månadens dikt and
 * Vekas sitat are listed, so each change gives a new id.
 */
import {
  formatDate, getArrangement, getArtikler, getManadensDikt, getOmtalar, getSider, getTekster, getUtgivelser, getVekasSitat,
  tekstlinjer, type Teksttype,
} from './content';

export type VarselType = 'artikkel' | 'manadensdikt' | 'vekassitat' | 'arrangement' | 'utgiving' | 'omtale' | Teksttype | 'side';
export type VarselPunkt = { id: string; type: VarselType; tittel: string; href: string; dato: string };

/** A quote on one line, shortened at a word boundary. «|» marks a line break for phones (Linjer.astro). */
function kortSitat(tekst: string): string {
  const heil = tekstlinjer(tekst).join(' ').replace(/\s*\|\s*/g, ' ');
  return heil.length <= 80 ? `«${heil}»` : `«${heil.slice(0, 80).replace(/[\s.,;:!?–-]+\S*$/, '')} …»`;
}

/** Articles (newest first), Månadens dikt, Vekas sitat, then events, publications, omtalar, texts and pages. */
export async function getVarselPunkt(): Promise<VarselPunkt[]> {
  const ut: VarselPunkt[] = [];
  const sett = new Set<string>();
  const legg = (p: VarselPunkt) => {
    if (sett.has(p.id)) return;
    sett.add(p.id);
    ut.push(p);
  };
  for (const a of await getArtikler()) {
    legg({ id: `a:${a.slug}`, type: 'artikkel', tittel: a.title, href: `/artiklar/${a.slug}/`, dato: formatDate(a.publishedAt) });
  }
  const manadens = await getManadensDikt();
  if (manadens) {
    legg({ id: `m:${manadens.slug}`, type: 'manadensdikt', tittel: manadens.title, href: `/dikt/${manadens.slug}/`, dato: '' });
  }
  const sitat = await getVekasSitat();
  if (sitat) {
    legg({ id: `q:${sitat.slug}`, type: 'vekassitat', tittel: kortSitat(sitat.tekst), href: '/#sitat', dato: '' });
  }
  // Annual events have one occurrence per year; the next one represents the event.
  for (const k of (await getArrangement()).komande) {
    legg({ id: `k:${k.slug}`, type: 'arrangement', tittel: k.tittel, href: `/aktuelt/kalender/#${k.id}`, dato: formatDate(k.dato) });
  }
  for (const u of await getUtgivelser()) {
    legg({ id: `u:${u.slug}`, type: 'utgiving', tittel: u.title, href: `/utgjevingar/${u.slug}/`, dato: '' });
  }
  for (const o of await getOmtalar()) {
    legg({ id: `o:${o.slug}`, type: 'omtale', tittel: o.title, href: o.href, dato: '' });
  }
  for (const t of await getTekster()) {
    legg({ id: `t:${t.slug}`, type: t.type, tittel: t.title, href: `/dikt/${t.slug}/`, dato: '' });
  }
  for (const s of await getSider()) {
    legg({ id: `s:${s.slug}`, type: 'side', tittel: s.title, href: s.href, dato: '' });
  }
  return ut;
}
