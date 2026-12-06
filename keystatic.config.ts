import { config, collection, fields, singleton } from '@keystatic/core';
import { editorval, lagBlokker } from './src/lib/blokker';

/**
 * Innholdsmodell for nettstedet. Fem samlinger:
 *
 *  - artikler    : tekstartikler (Markdoc) med original publiseringsdato og gammel adresse
 *  - tekster     : dikt og fortellinger, lagret som JSON så linjeskift bevares
 *  - utgivelser  : bøker og nyutgivelser
 *  - sider       : vanlige sider (Om, kontakt osv.)
 *  - herobilete  : bilete øvst på framsida. Byggjet vel biletet for månaden (src/lib/content.ts).
 *
 * Tekst og utgivelse er holdt adskilt: `forstUtgittAr` på teksten er året den først
 * kom ut, mens `ar` på utgivelsen gjelder akkurat den utgaven. En tekst kan stå i
 * flere utgivelser, med egen rekkefølge i hver.
 *
 * Alle datoer er faste verdier som redaktøren fyller inn. Ingenting hentes fra
 * filsystemet eller Git.
 */

const MANADER = [
  'januar', 'februar', 'mars', 'april', 'mai', 'juni',
  'juli', 'august', 'september', 'oktober', 'november', 'desember',
].map((label, i) => ({ label, value: String(i + 1) }));

const spraakform = fields.select({
  label: 'Språkform',
  description: 'Styrer lang-attributtet på siden og vises til leseren.',
  options: [
    { label: 'Nynorsk', value: 'nn' },
    { label: 'Bokmål', value: 'nb' },
    { label: 'Eldre riksmål (før 1907)', value: 'riksmal-eldre' },
    { label: 'Eldre nynorsk/landsmål', value: 'nynorsk-eldre' },
  ],
  defaultValue: 'nn',
});

export default config({
  // Lokal lagring under `npm run dev`, Keystatic Cloud i produksjonsbygg.
  // Prosjektnavnet (team/prosjekt) opprettes på keystatic.cloud og settes som
  // miljøvariabel PUBLIC_KEYSTATIC_CLOUD_PROJECT på verten. Se DEPLOY.md.
  storage: import.meta.env.PROD ? { kind: 'cloud' } : { kind: 'local' },
  cloud: { project: import.meta.env.PUBLIC_KEYSTATIC_CLOUD_PROJECT ?? 'SETT-INN/team-prosjekt' },
  ui: {
    brand: { name: 'Sivle-laget' },
    navigation: {
      Innhald: ['artikler', 'tekster', 'utgivelser', 'sider'],
      Framsida: ['heim', 'herobilete'],
      Oppsett: ['innstillingar'],
    },
  },

  singletons: {
    heim: singleton({
      label: 'Framsida og nyheitslinja',
      path: 'src/content/heim',
      format: { data: 'json' },
      schema: {
        nyheitslinje: fields.array(
          fields.object({
            tekst: fields.text({ label: 'Tekst', validation: { isRequired: true } }),
            lenkje: fields.text({ label: 'Lenkje (valfri)', description: 'Til dømes /jubileum/ eller https://…' }),
          }),
          {
            label: 'Faste punkt i nyheitslinja',
            description: 'Nyaste artikkel vert lagd til automatisk først. Hald lista kort.',
            itemLabel: (props) => props.fields.tekst.value || 'Punkt',
          },
        ),
        jubileumsmerke: fields.checkbox({
          label: 'Vis «25 år»-merket i toppmenyen',
          description: 'Lenkjer til /jubileum/.',
          defaultValue: false,
        }),
      },
    }),
    innstillingar: singleton({
      label: 'Innstillingar',
      path: 'src/content/innstillingar',
      format: { data: 'json' },
      schema: {
        epost: fields.text({ label: 'E-post' }),
        orgnr: fields.text({ label: 'Organisasjonsnummer' }),
        ansvarlegRedaktor: fields.text({ label: 'Ansvarleg redaktør', description: 'Vert vist nedst i bunnteksten.' }),
        nyheitsbrevUrl: fields.url({
          label: 'Påmelding til nyheitsbrev (ekstern adresse)',
          description: 'Knappen «Nyheitsbrev» vert berre vist når adressa er fylt ut.',
        }),
        innmeldingUrl: fields.url({
          label: 'Innmelding (ekstern adresse, til dømes Zubarus)',
          description: 'Brukt på sida «Bli medlem».',
        }),
        facebook: fields.url({ label: 'Facebook' }),
        instagram: fields.url({ label: 'Instagram' }),
        youtube: fields.url({ label: 'YouTube' }),
      },
    }),
  },

  collections: {
    artikler: collection({
      label: 'Artikler',
      slugField: 'title',
      path: 'src/content/artikler/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        publishedAt: fields.date({
          label: 'Opprinnelig publisert',
          description: 'Faktisk publiseringsdato. Ikke dagens dato ved migrering.',
          validation: { isRequired: true },
        }),
        legacyUrl: fields.url({
          label: 'Gammel adresse',
          description: 'Brukes til omdirigeringer fra det gamle nettstedet.',
        }),
        language: spraakform,
        summary: fields.text({ label: 'Ingress', multiline: true }),
        cover: fields.image({
          label: 'Hovedbilde',
          directory: 'src/assets/artikler',
          publicPath: '/src/assets/artikler/',
        }),
        coverAlt: fields.text({ label: 'Alternativ tekst for hovedbildet' }),
        content: fields.markdoc({
          label: 'Innhold',
          options: editorval('artikler'),
          components: lagBlokker('artikler'),
        }),
      },
    }),

    tekster: collection({
      label: 'Dikt og fortellinger',
      slugField: 'title',
      path: 'src/content/tekster/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Dikt', value: 'dikt' },
            { label: 'Fortelling', value: 'fortelling' },
          ],
          defaultValue: 'dikt',
        }),
        forstUtgittAr: fields.integer({
          label: 'Først utgitt (år)',
          description: 'Tomt hvis ukjent. Ikke gjett.',
        }),
        language: spraakform,
        body: fields.text({
          label: 'Tekst',
          description: 'Linjeskift og blanke linjer (strofer/avsnitt) bevares.',
          multiline: true,
          validation: { isRequired: true },
        }),
        source: fields.text({ label: 'Kilde', multiline: true }),
        verified: fields.checkbox({ label: 'Kontrollert mot kilde', defaultValue: false }),
        utgivelser: fields.array(
          fields.object({
            utgivelse: fields.relationship({
              label: 'Utgivelse',
              collection: 'utgivelser',
              validation: { isRequired: true },
            }),
            rekkefolge: fields.integer({ label: 'Plass i utgivelsen', validation: { isRequired: true } }),
            side: fields.integer({ label: 'Side (valgfritt)' }),
            hovedkilde: fields.checkbox({ label: 'Hovedkilde for teksten som vises', defaultValue: false }),
          }),
          {
            label: 'Utgivelser teksten står i',
            itemLabel: (props) => props.fields.utgivelse.value ?? 'Utgivelse',
          },
        ),
      },
    }),

    utgivelser: collection({
      label: 'Utgivelser',
      slugField: 'title',
      path: 'src/content/utgivelser/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        ar: fields.integer({
          label: 'Utgivelsesår',
          description: 'Året for akkurat denne utgaven.',
          validation: { isRequired: true },
        }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Original', value: 'original' },
            { label: 'Nyutgivelse', value: 'nyutgivelse' },
          ],
          defaultValue: 'original',
        }),
        redaktor: fields.text({ label: 'Redaktør (nyutgivelser)' }),
        forlag: fields.text({ label: 'Forlag' }),
        notes: fields.text({ label: 'Merknad', multiline: true }),
      },
    }),

    herobilete: collection({
      label: 'Herobilete (framsida)',
      slugField: 'title',
      path: 'src/content/herobilete/*',
      format: { data: 'json' },
      columns: ['title'],
      schema: {
        title: fields.slug({
          name: { label: 'Namn', description: 'Berre til bruk her i Keystatic, til dømes «Nærøydalen».' },
        }),
        bilete: fields.image({
          label: 'Bilete',
          description: 'Liggjande bilete, helst minst 2000 px breitt. Fjern GPS-data før opplasting.',
          directory: 'src/assets/herobilete',
          publicPath: '/src/assets/herobilete/',
          validation: { isRequired: true },
        }),
        alt: fields.text({
          label: 'Alternativ tekst',
          description: 'Kva biletet viser, for skjermlesarar. Til dømes «Utsikt over Nærøydalen».',
          validation: { isRequired: true },
        }),
        manader: fields.multiselect({
          label: 'Vis i desse månadene',
          description: 'Biletet vert vist på framsida i dei valde månadene. Byttet skjer natt til den 1.',
          options: MANADER,
          defaultValue: [],
        }),
        standard: fields.checkbox({
          label: 'Standardbilete',
          description: 'Vert brukt i månader utan eige bilete. Kryss av på eitt bilete.',
          defaultValue: false,
        }),
        stad: fields.text({
          label: 'Stad',
          description: 'Vist nedst til høgre på biletet. Til dømes «Utsikta mot Nærøydalen frå Stalheim, Vossestrand, Voss».',
        }),
        stadLang: fields.select({
          label: 'Språk for stad',
          options: [
            { label: 'Nynorsk', value: 'nn' },
            { label: 'Bokmål', value: 'nb' },
          ],
          defaultValue: 'nn',
        }),
        stadEn: fields.text({
          label: 'Stad på engelsk',
          description: 'Til den engelske versjonen av nettstaden (ikkje bygd enno).',
        }),
        fotograf: fields.text({ label: 'Fotograf', description: 'Valfritt. Vert vist som «Foto: …».' }),
      },
    }),

    sider: collection({
      label: 'Sider',
      slugField: 'title',
      path: 'src/content/sider/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        summary: fields.text({ label: 'Ingress', multiline: true }),
        content: fields.markdoc({
          label: 'Innhold',
          options: editorval('sider'),
          components: lagBlokker('sider'),
        }),
      },
    }),
  },
});
