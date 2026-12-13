/**
 * Previews of the image blocks inside the Keystatic editor (ContentView), so editors see the actual images
 * instead of an empty grey box. Only used in the admin; the site renders the blocks with the Astro components
 * in src/components/blokker/.
 *
 * Images come from the same index as the picker (/bilete-indeks.json). A slug that is not in the index yet
 * (uploaded after the last build) is shown as text. Colours: system colours and currentColor only.
 */
import type { CSSProperties, ReactNode } from 'react';
import { useBileteIndeks, type IndeksBilete } from './BileteVeljar';

const s = {
  figur: { margin: 0, display: 'grid', gap: '0.25rem', fontFamily: 'system-ui, sans-serif' },
  bilete: { display: 'block', maxWidth: '100%', maxHeight: '20rem', width: 'auto', height: 'auto', borderRadius: '0.25rem' },
  tekst: { fontSize: '0.8125rem', opacity: 0.8 },
  merknad: { fontSize: '0.75rem', fontWeight: 600 },
  tom: { display: 'grid', placeItems: 'center', minHeight: '5rem', padding: '0.5rem', fontSize: '0.8125rem', border: '1px dashed', borderColor: 'color-mix(in srgb, currentColor 35%, transparent)', borderRadius: '0.25rem', textAlign: 'center', wordBreak: 'break-word' },
  album: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(9rem, 1fr))', gap: '0.5rem' },
  albumBilete: { display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '0.25rem' },
  flyt: { display: 'flow-root' },
} satisfies Record<string, CSSProperties>;

function finn(indeks: IndeksBilete[] | undefined, slug: string | null | undefined) {
  return slug ? indeks?.find((b) => b.slug === slug) : undefined;
}

/** One image with caption and notes. `stil` styles the image itself (album tiles are cropped). */
function Forhandsbilete({
  indeks,
  slug,
  alt,
  tekst,
  stil = s.bilete,
}: {
  indeks: IndeksBilete[] | undefined;
  slug: string | null | undefined;
  alt?: string;
  tekst?: string;
  stil?: CSSProperties;
}) {
  const b = finn(indeks, slug);
  const altTekst = alt || b?.alt || '';
  return (
    <figure style={s.figur}>
      {b ? (
        <img src={b.miniatyr} alt={altTekst} style={stil} loading="lazy" />
      ) : (
        <div style={s.tom}>
          {!slug ? 'Inkje bilete valt' : indeks ? `«${slug}» er ikkje i oversikta enno` : 'Lastar …'}
        </div>
      )}
      {tekst && <figcaption style={s.tekst}>{tekst}</figcaption>}
      {b && !altTekst && <span style={s.merknad}>Manglar alternativ tekst</span>}
    </figure>
  );
}

type BileteVerdi = { bilete: string | null; alt: string; bilettekst: string };

export function GalleribileteVisning({ value }: { value: BileteVerdi }) {
  const indeks = useBileteIndeks();
  return (
    <div style={{ maxWidth: '32rem' }}>
      <Forhandsbilete indeks={indeks} slug={value.bilete} alt={value.alt} tekst={value.bilettekst} />
    </div>
  );
}

export function TekstbileteVisning({
  value,
  children,
}: {
  value: BileteVerdi & { plassering: string };
  children: ReactNode;
}) {
  const indeks = useBileteIndeks();
  const side: CSSProperties =
    value.plassering === 'hogre'
      ? { float: 'right', marginLeft: '1rem' }
      : { float: 'left', marginRight: '1rem' };
  return (
    <div style={s.flyt}>
      <div style={{ ...side, width: '40%', maxWidth: '16rem', marginBottom: '0.5rem' }} contentEditable={false}>
        <Forhandsbilete indeks={indeks} slug={value.bilete} alt={value.alt} tekst={value.bilettekst} />
      </div>
      {children}
    </div>
  );
}

export function AlbumVisning({
  value,
}: {
  value: { bilete: readonly { bilete: string | null; alt: string; tekst: string }[] };
}) {
  const indeks = useBileteIndeks();
  return (
    <div style={s.album}>
      {value.bilete.map((b, i) => (
        <Forhandsbilete key={i} indeks={indeks} slug={b.bilete} alt={b.alt} tekst={b.tekst} stil={s.albumBilete} />
      ))}
    </div>
  );
}

