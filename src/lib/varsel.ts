/**
 * Everything on the site the bell (src/components/sideskall/Varsel.astro) can report as new.
 * Built into /nytt.json (src/pages/nytt.json.ts), which the bell fetches only for visitors who have
 * opened it before. Kept out of the HTML, since the site will have a couple of hundred poems.
 *
 * Ids: a:<slug> article, k:<slug> event, u:<slug> publication, t:<slug> text (poem or story), s:<slug> page.
 * No dates are needed: «new» means «not on the site when the visitor first opened the bell».
 */
import { formatDate, getArrangement, getArtikler, getSider, getTekster, getUtgivelser } from './content';

export type VarselType = 'artikkel' | 'arrangement' | 'utgiving' | 'dikt' | 'fortelling' | 'side';
export type VarselPunkt = { id: string; type: VarselType; tittel: string; href: string; dato: string };

/** Newest first within each kind; articles, then events, publications, texts and pages. */
export async function getVarselPunkt(): Promise<VarselPunkt[]> {
  const ut: VarselPunkt[] = [];
  const sett = new Set<string>();
  const legg = (p: VarselPunkt) => {
    if (sett.has(p.id)) return;
    sett.add(p.id);
    ut.push(p);
  };
  for (const a of await getArtikler()) {
    legg({ id: `a:${a.slug}`, type: 'artikkel', tittel: a.title, href: `/artikler/${a.slug}/`, dato: formatDate(a.publishedAt) });
  }
  // Annual events have one occurrence per year; the next one represents the event.
  for (const k of (await getArrangement()).komande) {
    legg({ id: `k:${k.slug}`, type: 'arrangement', tittel: k.tittel, href: `/aktuelt/kalender/#${k.id}`, dato: formatDate(k.dato) });
  }
  for (const u of await getUtgivelser()) {
    legg({ id: `u:${u.slug}`, type: 'utgiving', tittel: u.title, href: `/utgivelser/${u.slug}/`, dato: '' });
  }
  for (const t of await getTekster()) {
    legg({ id: `t:${t.slug}`, type: t.type === 'dikt' ? 'dikt' : 'fortelling', tittel: t.title, href: `/dikt/${t.slug}/`, dato: '' });
  }
  for (const s of await getSider()) {
    legg({ id: `s:${s.slug}`, type: 'side', tittel: s.title, href: `/${s.slug}/`, dato: '' });
  }
  return ut;
}
