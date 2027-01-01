/**
 * Blocks in the Keystatic rich-text field (Markdoc): the «+» menu in the editor.
 *
 * Built into the editor (not defined here): headings, lists, links, Bilete (image with caption),
 * Linje (divider), Tabell (table) and Sitat (plain block quote).
 * Text formatting shared by every editor (underline, colour, alignment): src/components/keystatic/Formatering.tsx.
 * Short texts use the same editor without blocks: rikTekst() at the bottom.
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
import { formatering } from '../components/keystatic/Formatering';

export { formatering };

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
    ...formatering,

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

/** Poems, stories and prose («Dikt og forteljingar»): text formatting and one block, an image from the library (illustrated books). */
export const tekstblokker = { ...formatering, galleribilete: lagBlokker('sider').galleribilete };

/** Heading levels in every editor: «Overskrift», «Undertittel 1» and «Undertittel 2». The page title is the h1. */
const OVERSKRIFTER = [2, 3, 4] as const;

/**
 * Options for the editor's built-in features. The built-in image is off: images go through the blocks above,
 * which point to the image library.
 */
export function editorval(_samling: Samling) {
  return {
    heading: OVERSKRIFTER,
    image: false,
    divider: true,
    table: true,
    blockquote: true,
  } as const;
}

/**
 * Editor options for poems and stories («Dikt og forteljingar»): the shared formatting, headings, links and
 * dividers, but no lists or tables. The only block is an image (tekstblokker above).
 * Enter starts a new stanza (paragraph); Shift+Enter starts a new line (hard break).
 */
export const tekstval = {
  bold: true,
  italic: true,
  strikethrough: false,
  code: false,
  heading: OVERSKRIFTER,
  blockquote: false,
  orderedList: false,
  unorderedList: false,
  table: false,
  link: true,
  image: false,
  divider: true,
  codeBlock: false,
} as const;

/** Editor options for short texts (rikTekst). */
export const rikTekstval = { ...tekstval, divider: false } as const;

/**
 * Lists, quotes, dividers and code are off in short texts, so characters that Markdown reads as such at the start
 * of a line are plain text: «6. april 1857» is a date, not item six. Keystatic does not escape them when it saves,
 * and refuses to open an entry with a list where lists are off, so it is done here on both reading and saving.
 */
export function sikreLinjestart(tekst: string): string {
  return tekst
    .replace(/\r\n?/g, '\n')
    .replace(/^[ \t]+/gm, '')
    .replace(/^(\d+)([.)])(?=\s|$)/gm, '$1\\$2')
    .replace(/^([-+>=]|\*(?=[ \t])|`{3}|~{3})/gm, '\\$1');
}

/**
 * Short running text (ingress, card text, presentation …) with the shared editor. Stored as a Markdoc string in the
 * same place as a plain text field, so texts written before the editor are still valid. Show it with RikTekst.astro.
 */
export function rikTekst({ label, description }: { label: string; description?: string }) {
  const felt = fields.markdoc.inline({
    label,
    description: [description, RIK_TEKST_HJELP].filter(Boolean).join(' '),
    options: rikTekstval,
    components: formatering,
  });
  const sikker = (v: unknown) => (typeof v === 'string' ? sikreLinjestart(v) : v) as Parameters<typeof felt.parse>[0];
  return {
    ...felt,
    parse: (v, ekstra) => felt.parse(sikker(v), ekstra),
    serialize: (v, ekstra) => {
      const ut = felt.serialize(v, ekstra);
      // No trailing line break, and nothing at all for an empty text.
      const tekst = typeof ut.value === 'string' ? sikreLinjestart(ut.value).trim() : '';
      return { ...ut, value: tekst || undefined };
    },
    reader: { ...felt.reader, parse: (v) => felt.reader.parse(sikker(v)) },
  } satisfies typeof felt;
}

const RIK_TEKST_HJELP =
  'Storleik: Heading 2 = overskrift, Heading 3 = undertittel 1, Heading 4 = undertittel 2, Paragraph = vanleg tekst. Lenkje til ei side på nettstaden: merk teksten, trykk på lenkjeknappen og skriv adressa, til dømes /dikt/.';
