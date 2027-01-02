/**
 * Data for the three Sivle quizzes (/quiz/…). The answers come from the same content as the rest of the site:
 *  - forfattarskap: publications with «Sjanger» (year from the publication)
 *  - utgjeving og tekstar: the singleton «quiz» lists the texts; the right book is the first one each text stood in
 *  - liv og virke: the collection «quizliv», and the front-page events on the timeline for the sorting task
 */
import { getTekster, getTidslinje, getUtgivelser, LANG_ATTR, PER_SIVLE, reader, TEKSTTYPE } from './content';

export type Bok = { id: string; tittel: string; ar: number; sjanger: string };
export type Lapp = { id: string; tittel: string; lang: string; type: string; hint: string; boker: string[] };
export type Niva = { id: string; namn: string; boker: string[] };
export type Sporsmal = { niva: number; sporsmal: string; rett: string; feil: string[]; forklaring: string };
export type Stopp = { tittel: string; ar: number; samandrag: string; sporsmal: Sporsmal[] };
export type Hending = { tittel: string; ar: number };

/** The short title, without a subtitle: «Sogor. Ein bundel.» → «Sogor». */
const kortTittel = (t: string) => t.split(/\.\s/)[0].replace(/\.$/, '');

/** Books published by Per Sivle himself, oldest first. */
export async function getQuizboker(): Promise<Bok[]> {
  return (await getUtgivelser()).flatMap((u) =>
    u.type === 'original' && u.gruppe === 'forfattar' && (u.forfattar || PER_SIVLE) === PER_SIVLE && u.ar && u.sjanger
      ? [{ id: u.slug, tittel: kortTittel(u.title), ar: u.ar, sjanger: u.sjanger }]
      : [],
  );
}

export async function getHyllequiz(): Promise<{ boker: Bok[]; lappar: Lapp[]; nivaa: Niva[] }> {
  const [quiz, alleBoker, tekster] = await Promise.all([reader.singletons.quiz.read(), getQuizboker(), getTekster()]);
  const lappar = (quiz?.lappar ?? []).flatMap(({ tekst, hint }) => {
    const t = tekster.find((x) => x.slug === tekst);
    const i = alleBoker.filter((b) => t?.utgivelser.some((u) => u.utgivelse === b.id));
    if (!t || i.length === 0) {
      console.warn(`[quiz] «${tekst}» er utelaten: teksten finst ikkje, eller er ikkje kopla til ei bok med «Sjanger».`);
      return [];
    }
    // The first book; two books from the same year are both right.
    const boker = i.filter((b) => b.ar === i[0].ar).map((b) => b.id);
    return [{ id: t.slug, tittel: t.title, lang: LANG_ATTR[t.language], type: TEKSTTYPE[t.type], hint, boker }];
  });
  const boker = alleBoker.filter((b) => lappar.some((l) => l.boker.includes(b.id)));
  const med = (valde: readonly (string | null)[] | undefined) => boker.filter((b) => valde?.includes(b.id)).map((b) => b.id);
  const nivaa = [
    { id: 'lett', namn: 'Lett', boker: med(quiz?.lettBoker) },
    { id: 'middels', namn: 'Middels', boker: med(quiz?.middelsBoker) },
    { id: 'vanskeleg', namn: 'Vanskeleg', boker: boker.map((b) => b.id) },
  ].filter((n) => n.boker.length > 1);
  return { boker, lappar, nivaa };
}

export async function getLivsquiz(): Promise<{ stopp: Stopp[]; hendingar: Hending[] }> {
  const stopp = (await reader.collections.quizliv.all())
    .map(({ entry: e }) => ({
      tittel: e.tittel,
      ar: e.ar ?? 0,
      samandrag: e.samandrag,
      sporsmal: e.sporsmal.map((s) => ({ niva: Number(s.niva), sporsmal: s.sporsmal, rett: s.rett, feil: [...s.feil], forklaring: s.forklaring })),
    }))
    // A stop needs a question at every level (see VEKT in src/scripts/quiz/liv.ts).
    .filter((e) => {
      const ok = e.sporsmal.some((s) => s.niva < 3) && e.sporsmal.some((s) => s.niva > 1);
      if (!ok) console.warn(`[quiz] Stoppet «${e.tittel}» er utelate: det manglar spørsmål på eitt av nivåa.`);
      return ok;
    })
    .sort((a, b) => a.ar - b.ar);
  const hendingar = (await getTidslinje()).filter((h) => h.framside).map((h) => ({ tittel: h.tittel, ar: h.ar }));
  return { stopp, hendingar };
}

export const QUIZAR = [
  { href: '/quiz/tidslinje-forfattarskap/', title: 'Bøkene i rett rekkjefølgje' },
  { href: '/quiz/tidslinje-liv-og-virke/', title: 'Eit liv langs tidslinja' },
  { href: '/quiz/utgjeving-og-tekstar/', title: 'Kvar høyrer lappen heime?' },
];
