/**
 * Blokker i redigeringsfeltet (Markdoc) i Keystatic: «+»-menyen i editoren.
 *
 * Innebygde i editoren (ikkje definerte her): overskrifter, lister, lenkjer, Bilete (med bilettekst),
 * Linje (skiljelinje), Tabell og Sitat (enkelt blokksitat).
 * Eigne blokker under: Tekst med bilete, Album, Sitat med kjelde, Kolonnar (2–3).
 *
 * Kvar blokk har ein Astro-komponent i src/components/blokker/ som teiknar han på nettstaden.
 * Fila vert lasta både i Keystatic (nettlesaren) og ved bygging, så ho skal berre importere frå @keystatic/core.
 */
import { fields } from '@keystatic/core';
import { block, repeating, wrapper } from '@keystatic/core/content-components';

/** Samlingane som har redigeringsfelt. Bilete vert lagra i src/assets/<samling>/<oppføring>/. */
export type Samling = 'artikler' | 'sider';

const bilete = (samling: Samling, label = 'Bilete') =>
  fields.image({
    label,
    description: 'Fjern GPS-data frå fotografi før opplasting.',
    directory: `src/assets/${samling}`,
    publicPath: `/src/assets/${samling}/`,
    validation: { isRequired: true },
  });

const alt = fields.text({
  label: 'Alternativ tekst',
  description: 'Kva biletet viser, for skjermlesarar. La stå tomt berre om biletet er pynt.',
});

export function lagBlokker(samling: Samling) {
  return {
    tekstbilete: wrapper({
      label: 'Tekst med bilete',
      description: 'Bilete til venstre eller høgre, med tekst som flyt rundt.',
      schema: {
        bilete: bilete(samling),
        alt,
        bilettekst: fields.text({ label: 'Bilettekst (valfri)' }),
        plassering: fields.select({
          label: 'Plassering',
          options: [
            { label: 'Venstre', value: 'venstre' },
            { label: 'Høgre', value: 'hogre' },
          ],
          defaultValue: 'venstre',
        }),
      },
    }),

    album: block({
      label: 'Album',
      description: 'Fleire bilete i eit rutenett.',
      schema: {
        bilete: fields.array(
          fields.object({
            bilete: bilete(samling),
            alt,
            tekst: fields.text({ label: 'Bilettekst (valfri)' }),
          }),
          {
            label: 'Bilete',
            itemLabel: (props) => props.fields.alt.value || 'Bilete',
            validation: { length: { min: 2 } },
          },
        ),
      },
    }),

    sitat: wrapper({
      label: 'Sitat med kjelde',
      description: 'Uthevt sitat med kjelde under.',
      schema: {
        kjelde: fields.text({ label: 'Kjelde (valfri)', description: 'Til dømes «Frå «Tord Foleson»».' }),
      },
    }),

    kolonnar: repeating({
      label: 'Kolonnar',
      description: 'Tekst i to eller tre kolonnar. Vert til éin kolonne på mobil.',
      children: ['kolonne'],
      validation: { children: { min: 2, max: 3 } },
      schema: {},
    }),

    kolonne: wrapper({
      label: 'Kolonne',
      forSpecificLocations: true,
      schema: {},
    }),
  };
}

/** Innstillingar for det innebygde i editoren. Bilete vert lagra i src/assets/<samling>/, ikkje ved innhaldsfila. */
export function editorval(samling: Samling) {
  return {
    image: {
      directory: `src/assets/${samling}`,
      publicPath: `/src/assets/${samling}/`,
      schema: {
        alt: fields.text({ label: 'Alternativ tekst', description: 'Kva biletet viser, for skjermlesarar.' }),
        title: fields.text({ label: 'Bilettekst (valfri)' }),
      },
    },
    divider: true,
    table: true,
    blockquote: true,
  };
}
