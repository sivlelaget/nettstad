/**
 * Image picker for Keystatic: a field that points to an entry in «Biletgalleri» (stores its slug, exactly like
 * fields.relationship, so content files do not change). Shows the chosen image and a searchable grid of
 * thumbnails instead of a dropdown of slugs.
 *
 * Runs only in the Keystatic admin (React). The list of images comes from /bilete-indeks.json, which the site
 * builds (src/pages/bilete-indeks.json.ts). In production that is the last deploy: an image uploaded a minute
 * ago appears after the next build. The slug can always be typed by hand.
 *
 * Colours are CSS system colours and currentColor, so the picker follows Keystatic's light and dark mode
 * without colour codes (CLAUDE.md rule 8).
 */
import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react';
import type { BasicFormField, FormFieldInputProps } from '@keystatic/core';

export type IndeksBilete = {
  slug: string;
  namn: string;
  fil: string;
  alt: string;
  foto?: string;
  bredde: number;
  hogde: number;
  miniatyr: string;
};

// One fetch per page load, shared by every picker and block preview on the page.
let indeks: Promise<IndeksBilete[]> | undefined;
let lasta: IndeksBilete[] | undefined;
export function hentIndeks(): Promise<IndeksBilete[]> {
  indeks ??= fetch('/bilete-indeks.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => [])
    .then((l: IndeksBilete[]) => (lasta = l));
  return indeks;
}

/** Name of a gallery image if the index has loaded (for plain functions such as itemLabel, which cannot use hooks). */
export function biletnamn(slug: string | null | undefined): string | undefined {
  if (typeof window !== 'undefined') void hentIndeks();
  return slug ? lasta?.find((b) => b.slug === slug)?.namn : undefined;
}

/** The image index for React components in the admin. `undefined` while loading. */
export function useBileteIndeks(): IndeksBilete[] | undefined {
  const [liste, setListe] = useState<IndeksBilete[]>();
  useEffect(() => {
    let aktiv = true;
    hentIndeks().then((l) => aktiv && setListe(l));
    return () => {
      aktiv = false;
    };
  }, []);
  return liste;
}

const s = {
  felt: { display: 'grid', gap: '0.5rem', fontFamily: 'system-ui, sans-serif' },
  etikett: { fontWeight: 600, fontSize: '0.875rem' },
  hjelp: { fontSize: '0.8125rem', opacity: 0.75 },
  valt: { display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.5rem', border: '1px solid', borderColor: 'color-mix(in srgb, currentColor 25%, transparent)', borderRadius: '0.5rem' },
  miniatyrStor: { width: '7rem', height: '5rem', objectFit: 'cover', borderRadius: '0.25rem', flex: 'none' },
  knappar: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  knapp: { font: 'inherit', fontSize: '0.875rem', padding: '0.375rem 0.75rem', borderRadius: '0.375rem', border: '1px solid', borderColor: 'color-mix(in srgb, currentColor 35%, transparent)', background: 'transparent', color: 'inherit', cursor: 'pointer' },
  panel: { display: 'grid', gap: '0.5rem', padding: '0.75rem', border: '1px solid', borderColor: 'color-mix(in srgb, currentColor 25%, transparent)', borderRadius: '0.5rem' },
  sok: { font: 'inherit', padding: '0.375rem 0.5rem', borderRadius: '0.375rem', border: '1px solid', borderColor: 'color-mix(in srgb, currentColor 35%, transparent)', background: 'transparent', color: 'inherit' },
  rutenett: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(8.5rem, 1fr))', gap: '0.5rem', maxHeight: '26rem', overflowY: 'auto', padding: '0.125rem' },
  rute: { display: 'grid', gap: '0.25rem', padding: '0.25rem', textAlign: 'left', font: 'inherit', fontSize: '0.75rem', color: 'inherit', background: 'transparent', border: '2px solid transparent', borderRadius: '0.375rem', cursor: 'pointer' },
  ruteValt: { borderColor: 'Highlight' },
  miniatyr: { width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '0.25rem', display: 'block' },
  merke: { fontSize: '0.6875rem', fontWeight: 600, opacity: 0.8 },
  feil: { fontSize: '0.8125rem', fontWeight: 600 },
} satisfies Record<string, CSSProperties>;

const normaliser = (t: string) => t.toLocaleLowerCase('nb').normalize('NFKD').replace(/[̀-ͯ]/g, '');

type Oppsett = { label: string; description?: string; isRequired: boolean };

function BileteVeljarInput({ value, onChange, forceValidation, label, description, isRequired }: FormFieldInputProps<string | null> & Oppsett) {
  const liste = useBileteIndeks();
  const [open, setOpen] = useState(false);
  const [sok, setSok] = useState('');
  const [utanAlt, setUtanAlt] = useState(false);
  const id = useId();
  const valt = value ? liste?.find((b) => b.slug === value) : undefined;

  const treff = useMemo(() => {
    if (!liste) return [];
    const ord = normaliser(sok).split(/\s+/).filter(Boolean);
    return liste.filter((b) => {
      if (utanAlt && b.alt.trim()) return false;
      const tekst = normaliser(`${b.namn} ${b.slug} ${b.fil} ${b.alt} ${b.foto ?? ''}`);
      return ord.every((o) => tekst.includes(o));
    });
  }, [liste, sok, utanAlt]);

  const vel = (slug: string | null) => {
    onChange(slug);
    setOpen(false);
  };

  return (
    <div style={s.felt}>
      <span style={s.etikett} id={`${id}-etikett`}>
        {label}
        {isRequired && ' *'}
      </span>
      {description && <span style={s.hjelp}>{description}</span>}

      {value && (
        <div style={s.valt}>
          {valt ? <img src={valt.miniatyr} alt="" style={s.miniatyrStor} /> : null}
          <div style={{ display: 'grid', gap: '0.125rem', minWidth: 0 }}>
            <strong>{valt?.namn ?? value}</strong>
            <span style={s.hjelp}>{value}</span>
            {valt && !valt.alt.trim() && <span style={s.merke}>Manglar alternativ tekst i galleriet</span>}
            {liste && !valt && <span style={s.merke}>Ikkje i oversikta enno: kjem med etter neste publisering, eller sjekk adressa.</span>}
          </div>
        </div>
      )}
      {forceValidation && isRequired && !value && <span style={s.feil}>Vel eit bilete.</span>}

      <div style={s.knappar}>
        <button type="button" style={s.knapp} aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => setOpen(!open)}>
          {open ? 'Lukk biletoversikta' : value ? 'Byt bilete' : 'Vel bilete'}
        </button>
        {value && !isRequired && (
          <button type="button" style={s.knapp} onClick={() => vel(null)}>
            Fjern
          </button>
        )}
      </div>

      {open && (
        <div style={s.panel} id={`${id}-panel`} role="group" aria-labelledby={`${id}-etikett`}>
          <input
            type="search"
            style={s.sok}
            placeholder="Søk i namn, filnamn, alternativ tekst eller foto"
            aria-label="Søk i biletgalleriet"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            autoFocus
          />
          <label style={s.hjelp}>
            <input type="checkbox" checked={utanAlt} onChange={(e) => setUtanAlt(e.target.checked)} /> Berre bilete utan
            alternativ tekst
          </label>
          <span style={s.hjelp} aria-live="polite">
            {liste ? `${treff.length} av ${liste.length} bilete` : 'Hentar bileta …'}
          </span>
          <div style={s.rutenett}>
            {treff.map((b) => (
              <button
                key={b.slug}
                type="button"
                style={{ ...s.rute, ...(b.slug === value ? s.ruteValt : {}) }}
                aria-pressed={b.slug === value}
                title={b.alt || b.namn}
                onClick={() => vel(b.slug)}
              >
                <img src={b.miniatyr} alt="" loading="lazy" style={s.miniatyr} />
                <span>{b.namn}</span>
                {!b.alt.trim() && <span style={s.merke}>Utan alt-tekst</span>}
              </button>
            ))}
          </div>
          <label style={s.hjelp}>
            Eller skriv adressa (slug) til biletet:{' '}
            <input
              style={s.sok}
              defaultValue={value ?? ''}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== (value ?? '')) onChange(v || null);
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}

/**
 * Field that picks an image from «Biletgalleri». Stores the slug (same format as fields.relationship).
 * The build warns about slugs that do not exist (getBilete in src/lib/content.ts).
 */
export function galleriBileteFelt<R extends boolean = false>({
  label,
  description,
  isRequired,
}: {
  label: string;
  description?: string;
  isRequired?: R;
}): BasicFormField<string | null, R extends true ? string : string | null> {
  const parse = (v: unknown): string | null => {
    if (v === undefined || v === null || v === '') return null;
    if (typeof v !== 'string') throw new Error(`${label}: må vere ei tekst (slug)`);
    return v;
  };
  return {
    kind: 'form',
    label,
    Input: (props) => <BileteVeljarInput {...props} label={label} description={description} isRequired={!!isRequired} />,
    defaultValue: () => null,
    parse,
    serialize: (v) => ({ value: v ?? undefined }),
    validate: (v) => {
      if (isRequired && !v) throw new Error(`${label} må fyllast ut`);
      return v as R extends true ? string : string | null;
    },
    reader: { parse: (v) => parse(v) as R extends true ? string : string | null },
  };
}
