/**
 * Blocks in the Keystatic rich-text field (Markdoc): the «+» menu in the editor.
 *
 * Built into the editor (not defined here): headings, lists, links, Bilete (image with caption),
 * Linje (divider), Tabell (table) and Sitat (plain block quote).
 * Custom blocks below: Bilete frå galleriet, Tekst med bilete, Album, Sitat med kjelde, Kolonnar (2–3).
 * Image blocks point to the image library («Biletgalleri», collection `bilete`) instead of uploading a file,
 * so alt text and credit are written once. `alt` in a block overrides the library's alt text for that use.
 *
 * Each block has an Astro component in src/components/blokker/ that renders it on the site.
 * This file is loaded both in Keystatic (the browser) and at build time, so it must only import from @keystatic/core.
 */
import { fields } from '@keystatic/core';
import { block, repeating, wrapper } from '@keystatic/core/content-components';

/** Collections with a rich-text field. Images are stored in src/assets/<collection>/<entry>/. */
export type Samling = 'artikler' | 'sider' | 'omtalar';

const galleribilete = (label = 'Bilete frå galleriet') =>
  fields.relationship({
    label,
    description: 'Vel eit bilete frå «Biletgalleri». Nytt bilete: legg det inn i «Biletgalleri» først.',
    collection: 'bilete',
    validation: { isRequired: true },
  });

const alt = fields.text({
  label: 'Alternativ tekst her (valfri)',
  description: 'Tomt: teksten frå galleriet. Fyll ut berre om biletet skal skildrast annleis her.',
});

// The collection argument is kept so every rich-text field gets the same blocks and can differ later.
export function lagBlokker(_samling: Samling) {
  return {
    galleribilete: block({
      label: 'Bilete frå galleriet',
      description: 'Eitt bilete med alternativ tekst og «Foto: …» frå galleriet.',
      schema: {
        bilete: galleribilete('Bilete'),
        alt,
        bilettekst: fields.text({ label: 'Bilettekst (valfri)' }),
      },
    }),

    tekstbilete: wrapper({
      label: 'Tekst med bilete',
      description: 'Bilete til venstre eller høgre, med tekst som flyt rundt.',
      schema: {
        bilete: galleribilete('Bilete'),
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
            bilete: galleribilete('Bilete'),
            alt,
            tekst: fields.text({ label: 'Bilettekst (valfri)' }),
          }),
          {
            label: 'Bilete',
            itemLabel: (props) => props.fields.bilete.value || 'Bilete',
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

/**
 * Options for the editor's built-in features. The built-in image uploads to src/assets/<collection>/ and is kept
 * for older content only; new images go through «Bilete frå galleriet».
 */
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

/**
 * Editor options for poems and stories («Dikt og fortellinger»): bold and italic only.
 * Enter starts a new stanza (paragraph); Shift+Enter starts a new line (hard break).
 */
export const tekstval = {
  bold: true,
  italic: true,
  strikethrough: false,
  code: false,
  heading: false,
  blockquote: false,
  orderedList: false,
  unorderedList: false,
  table: false,
  link: false,
  image: false,
  divider: false,
  codeBlock: false,
} as const;
