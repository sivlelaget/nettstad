/**
 * Norwegian dates (dd.mm.åååå) for the Keystatic admin. Files always store ISO dates («2027-11-14»).
 * Pure functions, no time zones.
 */
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** «2027-11-14» → «14.11.2027». Anything that is not an ISO date is returned unchanged. */
export function visDato(verdi: string | null): string {
  const m = verdi?.match(ISO);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : (verdi ?? '');
}

/** True for an ISO date that exists (31 February does not). */
export function erDato(verdi: string): boolean {
  const m = verdi.match(ISO);
  if (!m) return false;
  const d = new Date(`${verdi}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(verdi);
}

/** Typed date to ISO: «14.11.2027», «1.2.2027», «14/11/2027», «14112027» or ISO. `null` if it is not a date. */
export function lesDato(tekst: string): string | null {
  const t = tekst.trim();
  const m = t.match(/^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})$/) ?? t.match(/^(\d{2})(\d{2})(\d{4})$/);
  const iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : t;
  return erDato(iso) ? iso : null;
}
