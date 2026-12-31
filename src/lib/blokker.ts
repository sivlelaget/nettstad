/**
 * Blocks in the Keystatic rich-text field (Markdoc): the «+» menu in the editor.
 *
 * Built into the editor (not defined here): headings, lists, links, Bilete (image with caption),
 * Linje (divider), Tabell (table) and Sitat (plain block quote).
 * Custom blocks below: Bilete frå galleriet, Tekst med bilete, Album, Sitat med kjelde, Kolonnar (2–3).
 * Image blocks point to the image library («Biletgalleri», collection `bilete`) instead of uploading a file,
 * so alt text and credit are written once. `alt` in a block overrides the library's alt text for that use.
 *
 * The image blocks have a preview in the editor (ContentView, src/components/keystatic/BlokkVisning.tsx).
 * Each block has an Astro component in src/components/blokker/ that renders it on the site.
 * This file is loaded both in Keystatic (the browser) and at build time, so it must only import from @keystatic/core
 * and the admin components in src/components/keystatic/.
 */
import { fields } from '@keystatic/core';
import { block, repeating, wrapper } from '@keystatic/core/content-components';
import { biletnamn, galleriBileteFelt } from '../components/keystatic/BileteVeljar';
import { AlbumVisning, GalleribileteVisning, TekstbileteVisning } from '../components/keystatic/BlokkVisning';

/** Collections with a rich-text field. Images are stored in src/assets/<collection>/<entry>/. */
export type Samling = 'artikler' | 'sider' | 'omtalar';

const galleribilete = (label = 'Bilete frå galleriet') =>
  galleriBileteFelt({
    label,
    description: 'Vel eit bilete frå «Biletgalleri». Nytt bilete: legg det inn i «Biletgalleri» først.',
    isRequired: true,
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
      ContentView: GalleribileteVisning,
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
      ContentView: TekstbileteVisning,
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
            itemLabel: (props) => biletnamn(props.fields.bilete.value) ?? (props.fields.bilete.value || 'Bilete'),
            validation: { length: { min: 2 } },
          },
        ),
      },
      ContentView: AlbumVisning,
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
 * Options for the editor's built-in features. The built-in image is off: images go through the blocks above,
 * which point to the image library.
 */
export function editorval(_samling: Samling) {
  return {
    image: false,
    divider: true,
    table: true,
    blockquote: true,
  } as const;
}

/**
 * Editor options for poems and stories («Dikt og fortellinger»): bold and italic, plus chapter headings (h2)
 * and dividers for prose.
 * Enter starts a new stanza (paragraph); Shift+Enter starts a new line (hard break).
 */
export const tekstval = {
  bold: true,
  italic: true,
  strikethrough: false,
  code: false,
  heading: [2],
  blockquote: false,
  orderedList: false,
  unorderedList: false,
  table: false,
  link: false,
  image: false,
  divider: true,
  codeBlock: false,
} as const;
