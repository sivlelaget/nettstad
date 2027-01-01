/**
 * Date field for Keystatic that always shows dd.mm.åååå. Keystatic's own fields.date uses the browser's date
 * input, which follows the browser language (mm/dd/yyyy in an English browser) and cannot be changed from the page.
 * Files are stored exactly as with fields.date, so content does not change.
 *
 * Runs only in the Keystatic admin (React). Colours are system colours, as in BileteVeljar.tsx.
 */
import { useId, useRef, useState, type CSSProperties } from 'react';
import { fields, type BasicFormField, type FormFieldInputProps } from '@keystatic/core';
import { erDato, lesDato, visDato } from '../../lib/dato';

const kant = '1px solid color-mix(in srgb, currentColor 35%, transparent)';
const s = {
  felt: { display: 'grid', gap: '0.5rem', fontFamily: 'system-ui, sans-serif' },
  etikett: { fontWeight: 600, fontSize: '0.875rem' },
  hjelp: { fontSize: '0.8125rem', opacity: 0.75 },
  rad: { display: 'flex', gap: '0.5rem', position: 'relative' },
  skriv: { font: 'inherit', width: '9rem', padding: '0.375rem 0.5rem', borderRadius: '0.375rem', border: kant, background: 'transparent', color: 'inherit' },
  knapp: { font: 'inherit', fontSize: '0.875rem', padding: '0.375rem 0.75rem', borderRadius: '0.375rem', border: kant, background: 'transparent', color: 'inherit', cursor: 'pointer' },
  // Not display: none, because the browser calendar opens at this element.
  skjult: { position: 'absolute', left: 0, bottom: 0, width: '1px', height: '1px', padding: 0, border: 0, opacity: 0, pointerEvents: 'none' },
  feil: { fontSize: '0.8125rem', fontWeight: 600 },
} satisfies Record<string, CSSProperties>;

type Oppsett = { label: string; description?: string; isRequired: boolean };

const feilmelding = (verdi: string | null, { label, isRequired }: Oppsett) =>
  verdi === null ? (isRequired ? `${label} må fyllast ut` : undefined) : erDato(verdi) ? undefined : `${label}: skriv datoen som dd.mm.åååå`;

function DatoInput({ value, onChange, autoFocus, forceValidation, ...oppsett }: FormFieldInputProps<string | null> & Oppsett) {
  const { label, description, isRequired } = oppsett;
  // The text while typing. Otherwise the stored value is shown, so the cursor never jumps.
  const [utkast, setUtkast] = useState<string | null>(null);
  const [forlate, setForlate] = useState(false);
  const kalender = useRef<HTMLInputElement>(null);
  const id = useId();
  const feil = forceValidation || (forlate && utkast === null) ? feilmelding(value, oppsett) : undefined;

  return (
    <div style={s.felt}>
      <label style={s.etikett} htmlFor={id}>
        {label}
        {isRequired && ' *'}
      </label>
      {description && (
        <span style={s.hjelp} id={`${id}-hjelp`}>
          {description}
        </span>
      )}
      <div style={s.rad}>
        <input
          id={id}
          type="text"
          autoComplete="off"
          placeholder="dd.mm.åååå"
          style={s.skriv}
          autoFocus={autoFocus}
          aria-required={isRequired}
          aria-invalid={!!feil}
          aria-describedby={`${description ? `${id}-hjelp ` : ''}${id}-feil`}
          value={utkast ?? visDato(value)}
          onChange={(e) => {
            const tekst = e.target.value;
            setUtkast(tekst);
            // Text that is not a date is kept as typed, so validation stops saving instead of dropping it.
            onChange(lesDato(tekst) ?? (tekst.trim() || null));
          }}
          onBlur={() => {
            setUtkast(null);
            setForlate(true);
          }}
        />
        <button type="button" style={s.knapp} aria-label={`Vel dato i kalender: ${label}`} onClick={() => kalender.current?.showPicker()}>
          Kalender
        </button>
        <input
          ref={kalender}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          style={s.skjult}
          value={value && erDato(value) ? value : ''}
          onChange={(e) => onChange(e.target.value || null)}
        />
      </div>
      <span style={s.feil} id={`${id}-feil`} role="status">
        {feil}
      </span>
    </div>
  );
}

/**
 * Keystatic's lists print a column with `value + ''` and sort with `<`. This value prints as dd.mm.åååå and sorts
 * as ISO. Only used in the browser: the site build gets plain ISO strings.
 */
const listeverdi = (iso: string) =>
  ({ [Symbol.toPrimitive]: (hint: string) => (hint === 'number' ? iso : visDato(iso)) }) as unknown as string;

/** Date field shown as dd.mm.åååå. Use this instead of fields.date. */
export function datoFelt<R extends boolean = false>({
  label,
  description,
  isRequired,
}: {
  label: string;
  description?: string;
  isRequired?: R;
}): BasicFormField<string | null, R extends true ? string : string | null> {
  type Ut = R extends true ? string : string | null;
  const oppsett = { label, description, isRequired: !!isRequired };
  const grunn = fields.date({ label, description });
  const validate = (v: string | null) => {
    const feil = feilmelding(v, oppsett);
    if (feil) throw new Error(feil);
    return v as Ut;
  };
  return {
    ...grunn,
    Input: (props) => <DatoInput {...props} {...oppsett} />,
    validate,
    reader: {
      parse: (v) => {
        const dato = validate(grunn.parse(v));
        return dato && typeof window !== 'undefined' ? (listeverdi(dato) as Ut) : dato;
      },
    },
  };
}
