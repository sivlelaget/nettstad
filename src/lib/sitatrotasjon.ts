/**
 * Rotation for «Vekas sitat». Weeks are counted from a fixed Monday, not by week number, so the list
 * continues across the new year. The sequence is replayed from that Monday, which means nothing is stored:
 * the same quotes and date always give the same result.
 *
 * Rules, in order:
 * 1. A quote with a fixed day is shown in the week containing that day, and in no other week.
 * 2. Quotes for the current month alternate with quotes for the whole year, each month quote at most once in half a year.
 * 3. Otherwise the quote that has waited longest. No quote returns before the others in its group have been shown.
 */
export interface Rotasjonssitat {
  slug: string;
  /** Months 1–12 as text. Empty: the whole year. */
  manader: readonly string[];
  /** Fixed day as DD.MM, or empty. */
  dag: string;
}

/** Monday of the first week in the rotation. Changing it moves the whole sequence. */
const START = Date.UTC(2026, 11, 28);
const DAG = 864e5;
const HALVT_AAR = 26;

/** Whole weeks (Monday–Sunday) from START to a date (YYYY-MM-DD). */
const vekerSidanStart = (dato: string) => Math.floor((Date.parse(`${dato}T00:00:00Z`) - START) / (7 * DAG));

export function vekasSitat<T extends Rotasjonssitat>(sitat: readonly T[], dato: string): T | undefined {
  const sistVist = new Map<string, number>();
  const venta = (s: T) => sistVist.get(s.slug) ?? -Infinity;
  /** The quote that has waited longest; the list order decides between equals. */
  const lengst = (liste: T[]) => liste.reduce<T | undefined>((a, b) => (a && venta(a) <= venta(b) ? a : b), undefined);

  const heileAaret = sitat.filter((s) => !s.dag && !s.manader.length);
  const siste = Math.max(0, vekerSidanStart(dato));
  let valt: T | undefined;
  let forrigeVarSesong = false;

  for (let veke = 0; veke <= siste; veke++) {
    const dagar = Array.from({ length: 7 }, (_, i) => new Date(START + (veke * 7 + i) * DAG).toISOString());
    const dagMaanad = dagar.map((d) => `${d.slice(8, 10)}.${d.slice(5, 7)}`);
    // Thursday decides which month a week belongs to, as in ISO week numbering.
    const maanad = String(Number(dagar[3].slice(5, 7)));

    const fast = lengst(sitat.filter((s) => s.dag && dagMaanad.includes(s.dag)));
    const sesong = sitat.filter((s) => !s.dag && s.manader.includes(maanad));
    const ventandeSesong = sesong.filter((s) => veke - venta(s) > HALVT_AAR);

    if (fast) {
      valt = fast;
    } else {
      const brukSesong: boolean = ventandeSesong.length > 0 && (!forrigeVarSesong || !heileAaret.length);
      valt = (brukSesong ? lengst(ventandeSesong) : undefined) ?? lengst(heileAaret) ?? lengst(sesong);
      forrigeVarSesong = brukSesong;
    }
    if (valt) sistVist.set(valt.slug, veke);
  }
  return valt;
}
