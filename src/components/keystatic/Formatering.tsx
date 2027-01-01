/**
 * Shared text formatting for every rich-text editor in Keystatic: centre, right-align, text colour and underline.
 * (Bold, italic, links and the heading menu are built into the editor.) Used by src/lib/blokker.ts for both the
 * long texts and the short ones, so there is one definition of each button.
 *
 * All four are marks: select text, press the button. Stored as Markdoc tags, e.g. {% understrek %}…{% /understrek %},
 * and rendered by src/components/Markdoc.astro. `style` only affects the editor. Colours there are Keystatic's own
 * variables, so they follow its light and dark mode; on the site the colours are tokens (.tekst-farge in global.css).
 */
import { fields } from '@keystatic/core';
import { mark } from '@keystatic/core/content-components';

// Same format as Keystatic's own icons: 24 × 24, drawn with the current colour.
const ikon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const EDITORFARGE: Record<string, string> = {
  aksent: 'var(--kui-color-foreground-accent)',
  lenkje: 'var(--kui-color-foreground-positive)',
  dempa: 'var(--kui-color-foreground-neutral-tertiary)',
};

// The order is the nesting order in the saved text: alignment outermost.
export const formatering = {
  midtstilt: mark({
    label: 'Midtstilt',
    icon: ikon('M4 6h16M7 12h10M5 18h14'),
    schema: {},
    style: { display: 'block', textAlign: 'center' },
  }),
  hogrestilt: mark({
    label: 'Høgrestilt',
    icon: ikon('M4 6h16M10 12h10M6 18h14'),
    schema: {},
    style: { display: 'block', textAlign: 'right' },
  }),
  farge: mark({
    label: 'Tekstfarge',
    icon: ikon('M6 16 12 4l6 12M8.5 11h7M4 20h16'),
    schema: {
      verdi: fields.select({
        label: 'Farge',
        description: 'Fargane følgjer fargetemaet på nettstaden, slik at teksten alltid er lett å lese.',
        options: [
          { label: 'Aksent', value: 'aksent' },
          { label: 'Lenkjefarge', value: 'lenkje' },
          { label: 'Dempa', value: 'dempa' },
        ],
        defaultValue: 'aksent',
      }),
    },
    style: ({ value }) => ({ color: EDITORFARGE[value.verdi] }),
  }),
  understrek: mark({
    label: 'Understreking',
    icon: ikon('M6 4v6a6 6 0 0 0 12 0V4M4 20h16'),
    schema: {},
    tag: 'u',
  }),
};
