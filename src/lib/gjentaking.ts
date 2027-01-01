/**
 * Dates of annual events in the activity calendar. Pure functions on fixed dates («YYYY-MM-DD»), no time zones.
 * Two rules: the same date every year, or the same weekday in the month (second Sunday in November).
 * The weekday rule is read from the start date, so editors only fill in the first date.
 */
const erSkotaar = (aar: number) => (aar % 4 === 0 && aar % 100 !== 0) || aar % 400 === 0;

/** Same date in another year (29 February becomes 28 February in common years). */
export function sameDato(dato: string, aar: number): string {
  let md = dato.slice(5);
  if (md === '02-29' && !erSkotaar(aar)) md = '02-28';
  return `${aar}-${md}`;
}

/**
 * Same weekday and week of the month in another year: 14 November 2027 (second Sunday) gives 12 November 2028.
 * A fifth weekday does not exist in every month, so it means the last one.
 */
export function sameVekedag(dato: string, aar: number): string {
  const [y, m, d] = dato.split('-').map(Number);
  const vekedag = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const nummer = Math.ceil(d / 7);
  const forste = 1 + ((vekedag - new Date(Date.UTC(aar, m - 1, 1)).getUTCDay() + 7) % 7);
  const dagarIManaden = new Date(Date.UTC(aar, m, 0)).getUTCDate();
  let dag = forste + (nummer - 1) * 7;
  if (dag > dagarIManaden) dag -= 7;
  return `${aar}-${dato.slice(5, 7)}-${String(dag).padStart(2, '0')}`;
}
