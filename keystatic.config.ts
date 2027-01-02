import { config, collection, fields, singleton } from '@keystatic/core';
import { editorval, lagBlokker, rikTekst, tekstblokker, tekstval } from './src/lib/blokker';
import { galleriBileteFelt } from './src/components/keystatic/BileteVeljar';
import { datoFelt } from './src/components/keystatic/DatoFelt';
import { MANADSNAMN } from './src/lib/manader';
import { PLATTFORMER } from './src/lib/plattformer';
import { TIDSLINJEKATEGORIAR } from './src/lib/tidslinje';

/** Year per slug, for the default sort in Keystatic's lists: it only passes the slug to parseSlugForSort. */
const aarPerSlug = (filer: Record<string, { ar?: number }>): Record<string, number | undefined> =>
  Object.fromEntries(Object.entries(filer).map(([fil, data]) => [fil.replace(/^.*\/|\.json$/g, ''), data.ar]));
const UTGJEVINGSAR = aarPerSlug(import.meta.glob('./src/content/utgivelser/*.json', { eager: true, import: 'default' }));
const TIDSLINJEAR = aarPerSlug(import.meta.glob('./src/content/tidslinje/*.json', { eager: true, import: 'default' }));
/** Oldest first. The years are a snapshot taken when the admin is built; entries added since the last deploy go last. */
const sorterEtterAar = (kart: Record<string, number | undefined>) => (slug: string) => `${String(kart[slug] ?? 9999).padStart(4, '0')} ${slug}`;

/**
 * Content model for the site. Field labels are in Nynorsk because editors see them in Keystatic.
 *
 * Collections:
 *  - artikler     : articles (Markdoc) with original publishing date, scheduled publishing and old address
 *  - tekster      : poems and stories (Markdoc: paragraph = stanza, hard break = line, bold/italic kept)
 *  - tema         : themes for the digital library; texts point to them (`tema` on tekster, multi-relationship)
 *  - forfattarar  : authors for the digital library; texts, publications and poems in «omtalar» point to them
 *  - utgivelser   : books and new editions
 *  - sider        : ordinary pages (About, contact etc.)
 *  - herobilete   : front-page hero images; the build picks the image for the month (src/lib/content.ts)
 *  - bilete       : the image library («Biletgalleri»): one file with alt text, credit and source, reused by
 *                   reference from other content (src/lib/content.ts: getBilete, Galleribilete.astro)
 *  - tidslinje    : events for the timeline (front page section and /per-sivle/tidslinje/)
 *  - quizliv      : stops and questions for the quiz about his life (/quiz/tidslinje-liv-og-virke/)
 *  - sitat, minnesmerke, kalender, opplegg : content for the front-page sections and the calendar
 * Singletons: quiz (the texts in the quiz /quiz/utgjeving-og-tekstar/), heim («Framsida og nyhende») and innstillingar («Innstillingar»).
 *
 * Text and publication are kept apart: `forstUtgittAr` on the text is the year it first came out,
 * while `ar` on the publication applies to that edition only. A text can appear in several
 * publications, with its own order in each.
 *
 * All dates are fixed values entered by the editor. Nothing is taken from the file system or Git.
 */

const MANADER = MANADSNAMN.map((label, i) => ({ label, value: String(i + 1) }));

/** Image from the image library («Biletgalleri»). Alt text and credit come from the library. */
const galleriBilete = (label: string, description = 'Vel frå «Biletgalleri». Alternativ tekst og «Foto: …» kjem derifrå.', isRequired = false) =>
  galleriBileteFelt({ label, description, isRequired });

/** Optional override of the library's alt text, for this use only. */
const altOverstyring = (label = 'Alternativ tekst her (valfri)') =>
  fields.text({ label, description: 'Tomt: teksten frå galleriet. Fyll ut berre om biletet skal skildrast annleis her.' });

/** One group of people in the singleton «Styret og valnemnd». Same fields in every group. */
const personliste = (label: string, description: string) =>
  fields.array(
    fields.object({
      namn: fields.text({ label: 'Namn', validation: { isRequired: true } }),
      rolle: fields.text({ label: 'Rolle (valfri)', description: 'Til dømes Styreleiar, Nestleiar eller Kasserar.' }),
      bilete: galleriBilete('Portrett (valfritt)', 'Vel frå «Biletgalleri». Tomt: initialane vert viste.'),
      telefon: fields.text({ label: 'Telefon (valfri)', description: 'Vert synleg for alle. Fyll ut berre når personen har sagt ja.' }),
      epost: fields.text({ label: 'E-post (valfri)', description: 'Vert synleg for alle. Fyll ut berre når personen har sagt ja.' }),
    }),
    { label, description, itemLabel: (props) => [props.fields.namn.value || 'Person', props.fields.rolle.value].filter(Boolean).join(', ') },
  );

/**
 * List of front-page cards (BentoKort.astro) in the singleton «Framsida og nyhende».
 * One definition for every card section, so the fields stay identical. `dome` gives the
 * editor an example address for the link field.
 */
const kortliste = (label: string, description: string, dome: string) =>
  fields.array(
    fields.object({
      merke: fields.text({ label: 'Overskrift med store bokstavar' }),
      tittel: fields.text({ label: 'Tittel (valfri)' }),
      tekst: rikTekst({ label: 'Tekst (valfri)' }),
      lenkje: fields.text({ label: 'Lenkje', description: `Til dømes ${dome}` }),
      merkeEn: fields.text({ label: 'Overskrift på engelsk (valfri)', description: 'Til den engelske framsida. Tomt: den norske teksten.' }),
      tittelEn: fields.text({ label: 'Tittel på engelsk (valfri)' }),
      tekstEn: rikTekst({ label: 'Tekst på engelsk (valfri)' }),
    }),
    { label, description, itemLabel: (props) => props.fields.merke.value || 'Kort' },
  );

/** Call-to-action card (heading, text, button label) in «Framsida og nyhende». */
const ctaKort = (label: string, description?: string) =>
  fields.object(
    {
      tittel: fields.text({ label: 'Overskrift' }),
      tekst: rikTekst({ label: 'Tekst' }),
      knapp: fields.text({ label: 'Tekst på knappen' }),
    },
    { label, description },
  );

const spraakform = fields.select({
  label: 'Språkform',
  description: 'Styrer lang-attributtet på sida og vert vist til lesaren.',
  options: [
    { label: 'Nynorsk', value: 'nn' },
    { label: 'Bokmål', value: 'nb' },
    { label: 'Eldre riksmål (før 1907)', value: 'riksmal-eldre' },
    { label: 'Eldre nynorsk/landsmål', value: 'nynorsk-eldre' },
    { label: 'Engelsk', value: 'en' },
    { label: 'Tysk', value: 'de' },
    { label: 'Kinesisk', value: 'zh' },
    { label: 'Ukrainsk', value: 'uk' },
  ],
  defaultValue: 'nn',
});

export default config({
  // Local storage during `npm run dev`, Keystatic Cloud in production builds.
  // The project name (team/project) is created on keystatic.cloud and set as the
  // environment variable PUBLIC_KEYSTATIC_CLOUD_PROJECT at the host. See DEPLOY.md.
  storage: import.meta.env.PROD ? { kind: 'cloud' } : { kind: 'local' },
  cloud: { project: import.meta.env.PUBLIC_KEYSTATIC_CLOUD_PROJECT ?? 'SETT-INN/team-prosjekt' },
  ui: {
    brand: { name: 'Sivle-laget' },
    navigation: {
      Innhald: ['artikler', 'tekster', 'forfattarar', 'tema', 'utgivelser', 'tidslinje', 'sider', 'bilete'],
      Framsida: ['heim', 'herobilete', 'sitat', 'minnesmerke', 'kalender', 'opplegg'],
      'Sivle-quiz': ['quiz', 'quizliv'],
      'Sivle-laget': ['styret'],
      Oppsett: ['innstillingar'],
    },
  },

  singletons: {
    heim: singleton({
      label: 'Framsida og nyhende',
      path: 'src/content/heim',
      format: { data: 'json' },
      schema: {
        nyheitslinje: fields.array(
          fields.object({
            tekst: fields.text({ label: 'Tekst', validation: { isRequired: true } }),
            lenkje: fields.text({ label: 'Lenkje (valfri)', description: 'Til dømes /jubileum/ eller https://…' }),
          }),
          {
            label: 'Faste punkt i nyhendekortet (fana «Nytt frå laget» på heroen)',
            description: 'Nyaste artikkel og neste aktivitet vert lagde til automatisk først. Hald lista kort.',
            itemLabel: (props) => props.fields.tekst.value || 'Punkt',
          },
        ),
        jubileumsmerke: fields.checkbox({
          label: 'Vis «25 år»-merket i toppmenyen',
          description: 'Lenkjer til /jubileum/.',
          defaultValue: false,
        }),
        jubileumPille: fields.object(
          {
            vis: fields.checkbox({ label: 'Vis merket i introen om Per Sivle', defaultValue: false }),
            tekst: fields.text({ label: 'Tekst', defaultValue: '170 år sidan han vart fødd · 2027' }),
          },
          { label: 'Merke i introen (seksjon oppdag)' },
        ),
        festaArtiklar: fields.array(
          fields.object({
            artikkel: fields.relationship({
              label: 'Artikkel',
              collection: 'artikler',
              validation: { isRequired: true },
            }),
            festaTil: datoFelt({
              label: 'Festa til og med (valfri)',
              description: 'Etter denne datoen er artikkelen ikkje festa lenger (etter bygginga same natt). Tomt: festa til du fjernar han her.',
            }),
          }),
          {
            label: 'Seksjon aktuelt: festa artiklar (inntil to)',
            description:
              'Vert viste først i «Nytt frå Sivle-laget», i rekkjefølgja her: den første er det store kortet. Dei nyaste artiklane fyller resten av dei fire plassane. Tomt: dei fire nyaste. Ein planlagd artikkel vert vist når han er publisert.',
            itemLabel: (props) => {
              const { artikkel, festaTil } = props.fields;
              return `${artikkel.value || 'Vel artikkel'}${festaTil.value ? ` (til og med ${festaTil.value})` : ''}`;
            },
            validation: { length: { max: 2 } },
          },
        ),
        manadensDikt: fields.relationship({
          label: 'Månadens dikt (fest)',
          description: 'Tomt: vel automatisk kvar månad blant tekstane «Med i utvalet til framsida».',
          collection: 'tekster',
        }),
        oppdagKort: kortliste(
          'Seksjon oppdag: korta til høgre for introen',
          'Vert viste i rekkjefølgja her. Tre kort passar best på éi rad.',
          '/per-sivle/liv-og-virke/',
        ),
        forfattarskapKort: kortliste(
          'Seksjon forfattarskap: kategorikort',
          'Kort mellom Månadens dikt og Smakebit. Fem kort fyller rutenettet.',
          '/dikt/',
        ),
        quizKort: kortliste('Seksjon quiz: kort', 'Tre kort fyller éi rad.', '/quiz/tidslinje-forfattarskap/'),
        skular: ctaKort('Seksjon skular'),
        formaal: rikTekst({
          label: 'Seksjon om-laget: føremålsparagrafen',
          description: 'Vert vist i kortet «Føremål» til venstre.',
        }),
        omLagetKort: kortliste(
          'Seksjon om-laget: kort',
          'Seks kort fyller to rader til høgre for «Føremål».',
          '/sivle-laget/vedtekter/',
        ),
        bliMedlem: ctaKort('Seksjon bli-medlem: kortet «Bli medlem»'),
        folgOss: fields.object(
          {
            tittel: fields.text({ label: 'Overskrift' }),
            tekst: rikTekst({ label: 'Ingress' }),
          },
          { label: 'Seksjon folg-oss: overskrift og ingress', description: 'Profilane vert redigerte i Innstillingar.' },
        ),
        nyheitsbrev: ctaKort(
          'Seksjon bli-medlem: kortet for nyhende',
          'For dei som vil følgje med utan å melde seg inn. Knappen går til adressa for påmelding i Innstillingar, elles til ei mellombels side.',
        ),
      },
    }),
    quiz: singleton({
      label: 'Quiz: dikt og forteljingar på rett bok',
      path: 'src/content/quiz',
      format: { data: 'json' },
      schema: {
        lettBoker: fields.multiRelationship({ label: 'Bøker på nivået «Lett»', collection: 'utgivelser' }),
        middelsBoker: fields.multiRelationship({
          label: 'Bøker på nivået «Middels»',
          description: '«Vanskeleg» har alltid alle bøkene som tekstane under høyrer til.',
          collection: 'utgivelser',
        }),
        lappar: fields.array(
          fields.object({
            tekst: fields.relationship({ label: 'Dikt eller forteljing', collection: 'tekster', validation: { isRequired: true } }),
            hint: fields.text({ label: 'Hint (valfritt)', description: 'Éi kort setning som ikkje røper boka.' }),
          }),
          {
            label: 'Dikt og forteljingar i quizen',
            description:
              'Fasiten er den første boka teksten stod i, henta frå «Utgjevingar teksten står i» på sjølve teksten. Boka må ha «Sjanger» for å vere med.',
            itemLabel: (props) => props.fields.tekst.value || 'Vel ein tekst',
          },
        ),
      },
    }),
    styret: singleton({
      label: 'Styret og valnemnd',
      path: 'src/content/styret',
      format: { data: 'json' },
      schema: {
        ingress: rikTekst({ label: 'Ingress (valfri)', description: 'Vert vist under tittelen på /sivle-laget/styret/.' }),
        styre: personliste('Styre', 'Vert viste i denne rekkjefølgja. Gå gjennom alle fire listene etter kvart årsmøte.'),
        vara: personliste('Varamedlemmer', 'Rolla kan stå tom.'),
        revisor: personliste('Revisor', 'Rolla kan stå tom.'),
        valnemnd: personliste('Valnemnd', 'Rolla kan stå tom.'),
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
          description: 'Til dømes eit påmeldingsskjema hos Brevo. Tomt: knappane går til ei mellombels side.',
        }),
        innmeldingUrl: fields.url({
          label: 'Innmelding (ekstern adresse, til dømes Zubarus)',
          description: 'Brukt på sida «Bli medlem».',
        }),
        sosialeMedium: fields.array(
          fields.object({
            plattform: fields.select({
              label: 'Plattform',
              options: PLATTFORMER.map(({ value, label }) => ({ value, label })),
              defaultValue: 'facebook',
            }),
            namn: fields.text({ label: 'Namn på profilen', description: 'Til dømes «Per Sivle».' }),
            tekst: rikTekst({ label: 'Kva de deler der (kort)' }),
            url: fields.url({ label: 'Adresse til profilen' }),
          }),
          {
            label: 'Sosiale media',
            description:
              'Vert viste i seksjonen «folg-oss» på framsida (i denne rekkjefølgja) og i bunnteksten. Profilar utan adresse vert ikkje viste i bunnteksten.',
            itemLabel: (props) => `${props.fields.namn.value || 'Profil'} (${props.fields.plattform.value})`,
          },
        ),
      },
    }),
  },

  collections: {
    // Image library. One entry per image; content refers to it by relationship instead of uploading the
    // file again, so alt text, credit and source are written once. Store a web master (about 3200 px on
    // the long edge, JPEG), not the camera original: every build clones the whole repository.
    bilete: collection({
      label: 'Biletgalleri',
      slugField: 'title',
      path: 'src/content/bilete/*',
      format: { data: 'json' },
      columns: ['title', 'foto'],
      schema: {
        title: fields.slug({
          name: {
            label: 'Namn',
            description: 'Kva biletet viser, slik at det er lett å finne att i lista. Til dømes «Stalheim – utsikt mot Nærøydalen». Namnet kan endrast.',
          },
          slug: {
            label: 'Adresse (slug)',
            description: 'Andre sider peikar på biletet med denne. Ikkje endre ho etter at biletet er teke i bruk.',
          },
        }),
        fil: fields.image({
          label: 'Biletfil',
          description:
            'JPEG for fotografi, PNG berre for grafikk med skarpe kantar. Helst 2400–3200 px på den lengste sida. Fjern GPS-data før opplasting. Nettstaden lagar mindre utgåver og raske format (AVIF/WebP) sjølv.',
          directory: 'src/assets/bilete',
          publicPath: '/src/assets/bilete/',
          validation: { isRequired: true },
        }),
        alt: fields.text({
          label: 'Alternativ tekst',
          description:
            'Kva biletet viser, for skjermlesarar. Vert brukt overalt der biletet er sett inn, om ikkje teksten der overstyrer han. Skal fyllast ut (byggjeloggen listar bilete utan). Tomt berre om biletet er pynt.',
        }),
        altEn: fields.text({ label: 'Alternativ tekst på engelsk (valfri)', description: 'Til den engelske versjonen. Tomt: den norske.' }),
        foto: fields.text({
          label: 'Foto / opphav',
          description: 'Vert vist som «Foto: …». Til dømes «Fredrik Galtung» eller «Ukjend / Nasjonalbiblioteket».',
        }),
        kjelde: fields.text({
          label: 'Kjelde (valfri)',
          description: 'Kvar biletet er henta frå, til dømes arkiv, bok eller nettadresse. Berre til bruk her i Keystatic.',
        }),
        loyve: fields.text({
          label: 'Lisens eller løyve (valfri)',
          description: 'Til dømes «CC BY 4.0» eller «Løyve frå fotografen 2026». Berre til bruk her i Keystatic.',
        }),
        stad: fields.text({ label: 'Stad (valfri)' }),
        ar: fields.integer({ label: 'Årstal (valfritt)', description: 'Når biletet vart teke, om det er kjent. Ukjent: tomt.' }),
        merknad: fields.text({ label: 'Merknad (valfri)', description: 'Intern merknad. Vert ikkje vist på nettstaden.', multiline: true }),
      },
    }),

    artikler: collection({
      label: 'Artiklar',
      slugField: 'title',
      path: 'src/content/artikler/*',
      format: { contentField: 'content' },
      columns: ['title', 'publiserFraa', 'publishedAt'],
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        publiserFraa: datoFelt({
          label: 'Publiser frå',
          description:
            'Planlagd publisering: artikkelen vert synleg på nettstaden natt til denne datoen. Tomt: synleg med ein gong. Alle planlagde i datorekkjefølgje: klikk éin gong på kolonnen «Publiser frå» i artikkellista.',
        }),
        publishedAt: datoFelt({
          label: 'Opphavleg publisert',
          description: 'Den faktiske publiseringsdatoen. Ikkje dagens dato når artikkelen er flytt hit.',
          isRequired: true,
        }),
        legacyUrl: fields.url({
          label: 'Gammal adresse',
          description: 'Adressa på den gamle nettstaden. Vert brukt til vidaresending.',
        }),
        language: spraakform,
        summary: rikTekst({ label: 'Ingress' }),
        hovudbilete: galleriBilete('Hovudbilete'),
        hovudbileteAlt: fields.text({
          label: 'Alternativ tekst for hovudbiletet her (valfri)',
          description: 'Tomt: teksten frå galleriet.',
        }),
        content: fields.markdoc({
          label: 'Innhald',
          options: editorval('artikler'),
          components: lagBlokker('artikler'),
        }),
      },
    }),

    tekster: collection({
      label: 'Dikt og forteljingar',
      slugField: 'title',
      path: 'src/content/tekster/*',
      format: { contentField: 'body' },
      columns: ['title', 'type', 'forfattar'],
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Dikt', value: 'dikt' },
            { label: 'Forteljing', value: 'fortelling' },
            { label: 'Roman', value: 'roman' },
            { label: 'Foredrag', value: 'foredrag' },
            { label: 'Sakprosa (til dømes ei melding eller beretning)', value: 'sakprosa' },
          ],
          defaultValue: 'dikt',
        }),
        tema: fields.multiRelationship({
          label: 'Tema',
          description: 'Temasidene i Digitalt bibliotek. Ein tekst kan høyre til fleire tema.',
          collection: 'tema',
        }),
        forfattar: fields.relationship({
          label: 'Forfattar',
          description: 'Styrer forfattarfilteret i Digitalt bibliotek. Manglar namnet, legg det til under «Forfattarar» først.',
          collection: 'forfattarar',
          validation: { isRequired: true },
        }),
        signatur: fields.text({
          label: 'Namn eller signatur på prent (valfri)',
          description: 'Berre når teksten stod under eit anna namn enn forfattarnamnet, til dømes «S.» eller «Simon de Vita». Vert vist for lesarane.',
        }),
        signaturKjelde: fields.text({
          label: 'Kvar signaturen stod (valfri)',
          description: 'Avisa, bladet eller boka, til dømes «Fedraheimen».',
        }),
        omsettAv: fields.text({
          label: 'Omsett av (valfri)',
          description: 'Namnet på omsetjaren, for omsetjingar.',
        }),
        original: fields.relationship({
          label: 'Originalen (for omsetjingar)',
          description: 'Diktet dette er ei omsetjing av. Vert lenkja til begge vegar.',
          collection: 'tekster',
        }),
        utgave: fields.select({
          label: 'Merking av utgåva',
          description: 'Vert vist for lesarane, i biblioteket og øvst på sida.',
          options: [
            { label: 'Inga merking', value: '' },
            { label: 'Originaltekst', value: 'original' },
            { label: 'Modernisert språk', value: 'modernisert' },
            { label: 'Ufullstendig', value: 'ufullstendig' },
          ],
          defaultValue: '',
        }),
        originaltekst: fields.relationship({
          label: 'Originalteksten (når denne er modernisert eller ufullstendig)',
          description: 'Same teksten slik han stod i boka. Vert lenkja til begge vegar.',
          collection: 'tekster',
        }),
        versjonAv: fields.relationship({
          label: 'Annan versjon av (valfri)',
          description: 'Når forfattaren sjølv har skrive teksten i fleire versjonar, til dømes ei forteljing på både riksmål og landsmål. Vert lenkja til begge vegar, så fyll ut berre den eine teksten.',
          collection: 'tekster',
        }),
        forstUtgittAr: fields.integer({
          label: 'Først utgjeven (år)',
          description: 'Tomt om året er ukjent. Ikkje gjett.',
        }),
        language: spraakform,
        innleiing: rikTekst({
          label: 'Innleiing (valfri)',
          description: 'Vert vist over teksten, til dømes bakgrunn eller melodi.',
        }),
        body: fields.markdoc({
          label: 'Tekst',
          description: 'Enter: ny strofe/nytt avsnitt. Shift+Enter: ny linje i same strofe. Overskrifter og skiljelinje er til kapittel i prosa.',
          options: tekstval,
          components: tekstblokker,
        }),
        source: rikTekst({ label: 'Kjelde' }),
        verified: fields.checkbox({ label: 'Kontrollert mot kjelde', defaultValue: false }),
        legacyUrl: fields.url({
          label: 'Gammal adresse',
          description: 'Adressa på den gamle nettstaden. Vert brukt til vidaresending.',
        }),
        iRotasjon: fields.checkbox({
          label: 'Med i utvalet til framsida',
          description: 'Kan bli «Månadens dikt» (dikt) og «Smakebit». Utan avkryssa tekstar vert alle dikta brukte.',
          defaultValue: false,
        }),
        utgivelser: fields.array(
          fields.object({
            utgivelse: fields.relationship({
              label: 'Utgjeving',
              collection: 'utgivelser',
              validation: { isRequired: true },
            }),
            rekkefolge: fields.integer({ label: 'Plass i utgjevinga', validation: { isRequired: true } }),
            side: fields.integer({ label: 'Side (valfritt)' }),
            hovedkilde: fields.checkbox({ label: 'Hovudkjelde for teksten som vert vist', defaultValue: false }),
          }),
          {
            label: 'Utgjevingar teksten står i',
            itemLabel: (props) => props.fields.utgivelse.value ?? 'Utgjeving',
          },
        ),
      },
    }),

    forfattarar: collection({
      label: 'Forfattarar (Digitalt bibliotek)',
      slugField: 'namn',
      path: 'src/content/forfattarar/*',
      format: { data: 'json' },
      columns: ['namn', 'rekkefolge'],
      schema: {
        namn: fields.slug({
          name: { label: 'Namn' },
          slug: {
            label: 'Adresse',
            description: 'Del av adressa (/dikt/forfattar/…/). Ikkje endre ho etter at tekstar er knytte til forfattaren.',
          },
        }),
        eigeFilter: fields.checkbox({
          label: 'Eige val i forfattarfilteret',
          description: 'Utan kryss: tekstane står under «Andre forfattarar», med namnet ved kvar tekst. Ein forfattar utan tekstar vert ikkje vist.',
          defaultValue: true,
        }),
        rekkefolge: fields.integer({
          label: 'Plass i filteret',
          description: 'Låg verdi først. Tomt: etter dei med plass, alfabetisk.',
        }),
      },
    }),

    tema: collection({
      label: 'Tema (Digitalt bibliotek)',
      slugField: 'title',
      path: 'src/content/tema/*',
      format: { data: 'json' },
      columns: ['title', 'rekkefolge'],
      schema: {
        title: fields.slug({
          name: { label: 'Namn på temaet' },
          slug: {
            label: 'Adresse',
            description: 'Del av adressa (/dikt/tema/…/). Endrar du ho, må tekstane som høyrer til temaet veljast på nytt.',
          },
        }),
        titleEn: fields.text({ label: 'Namn på engelsk (valfri)' }),
        beskriving: rikTekst({
          label: 'Kort skildring (valfri)',
          description: 'Vert vist øvst på temasida.',
        }),
        rekkefolge: fields.integer({
          label: 'Plass i lista',
          description: 'Låg verdi først. Tomt: etter dei med plass, alfabetisk.',
        }),
      },
    }),

    utgivelser: collection({
      label: 'Utgjevingar',
      slugField: 'title',
      path: 'src/content/utgivelser/*',
      format: { data: 'json' },
      // Year first after Keystatic's own Slug column (which is always leftmost and cannot be moved).
      columns: ['ar', 'title'],
      parseSlugForSort: sorterEtterAar(UTGJEVINGSAR),
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        ar: fields.integer({
          label: 'Utgjevingsår',
          description: 'Året for akkurat denne utgåva. Tomt berre for samlingar som ikkje er ei trykt bok.',
        }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Original', value: 'original' },
            { label: 'Nyutgåve', value: 'nyutgivelse' },
            { label: 'Samling (ikkje ei trykt bok)', value: 'samling' },
          ],
          defaultValue: 'original',
        }),
        sjanger: fields.text({
          label: 'Sjanger (valfri)',
          description:
            'Til dømes «Diktsamling», «Forteljingar» eller «Roman». Vert vist i Sivle-quizane. Originalutgåver av Per Sivle med sjanger og utgjevingsår er med i quizen om forfattarskapen.',
        }),
        gruppe: fields.select({
          label: 'Gruppe i Bibliografi',
          options: [
            { label: 'Etter forfattar (vanleg)', value: 'forfattar' },
            { label: 'Per Sivle: utgjevne etter 1904', value: 'posthum' },
            { label: 'Om Per Sivle (biografiar o.l.)', value: 'om' },
          ],
          defaultValue: 'forfattar',
        }),
        forfattar: fields.relationship({
          label: 'Forfattar (når det ikkje er Per Sivle)',
          description: 'Utgjevingane er grupperte etter forfattar. Tomt for bøkene til Per Sivle, òg nyare diktsamlingar og utval.',
          collection: 'forfattarar',
        }),
        signatur: fields.text({
          label: 'Namn eller signatur på boka (valfri)',
          description: 'Berre når boka kom ut under eit anna namn enn forfattarnamnet, til dømes «Simon de Vita». Vert vist for lesarane.',
        }),
        redaktor: fields.text({ label: 'Redaktør (nyutgåver)' }),
        forlag: fields.text({ label: 'Forlag' }),
        pdf: fields.file({
          label: 'Boka som PDF',
          description:
            'Valfritt. Skanna utgåve som lesarar kan opne frå sida til boka. Berre bøker der vernetida er ute (70 år etter at opphavspersonen døydde). Helst under 10 MB.',
          directory: 'public/filer/utgjevingar',
          publicPath: '/filer/utgjevingar/',
        }),
        kjeldeUrl: fields.url({
          label: 'Lenkje til kjelde (valfri)',
          description:
            'Der boka kan lesast eller er registrert, til dømes Nasjonalbiblioteket (https://www.nb.no/items/…). Heile adressa, med https://. Vert vist på sida til boka.',
        }),
        kjeldeMerknad: fields.text({
          label: 'Merknad til lenkja (valfri)',
          description: 'Når kjelda viser ei anna utgåve enn denne, til dømes «4. utgåva, 1907».',
        }),
        innhaldUtanTekst: fields.array(
          fields.object({
            tittel: fields.text({ label: 'Tittel', validation: { isRequired: true } }),
            rekkefolge: fields.integer({ label: 'Plass i utgjevinga', validation: { isRequired: true } }),
            side: fields.integer({ label: 'Side (valfritt)' }),
          }),
          {
            label: 'Innhald som ikkje ligg i Digitalt bibliotek',
            description:
              'Berre titlar på dikt og forteljingar som manglar i biblioteket. Tekstar som ligg der, vert kopla frå sjølve teksten («Utgjevingar teksten står i»).',
            itemLabel: (props) => `${props.fields.rekkefolge.value ?? '–'}. ${props.fields.tittel.value || 'Utan tittel'}`,
          },
        ),
        omslag: galleriBilete('Omslag (valfritt)', 'Vel frå «Biletgalleri». Vert vist på sida til boka.'),
        notes: rikTekst({ label: 'Merknad' }),
      },
    }),

    tidslinje: collection({
      label: 'Tidslinje',
      slugField: 'tittel',
      path: 'src/content/tidslinje/*',
      format: { data: 'json' },
      columns: ['ar', 'tittel', 'kontrollert'],
      parseSlugForSort: sorterEtterAar(TIDSLINJEAR),
      schema: {
        tittel: fields.slug({
          name: { label: 'Hending', description: 'Kort, til dømes «Per Sivle vert fødd i Flåm».' },
          slug: { label: 'Adresse', description: 'Brukt i lenkjer rett til hendinga (/per-sivle/tidslinje/#…).' },
        }),
        ar: fields.integer({ label: 'År', validation: { isRequired: true } }),
        dato: fields.text({
          label: 'Dato, slik han skal stå (valfri)',
          description: 'Utan årstal, til dømes «6. april», «hausten» eller «mai». Tomt når berre året er kjent. Ikkje gjett.',
        }),
        manad: fields.integer({
          label: 'Månad, 1–12 (valfri)',
          description: 'Berre for rekkjefølgja innan året. Tomt: etter hendingane med månad.',
          validation: { min: 1, max: 12 },
        }),
        dag: fields.integer({
          label: 'Dag, 1–31 (valfri)',
          description: 'Berre for rekkjefølgja innan månaden.',
          validation: { min: 1, max: 31 },
        }),
        kategori: fields.select({
          label: 'Kategori',
          description: 'Lesaren kan velje kategori på tidslinjesida.',
          options: TIDSLINJEKATEGORIAR.map(({ value, label }) => ({ value, label })),
          defaultValue: 'liv',
        }),
        tekst: rikTekst({ label: 'Tekst (valfri)', description: 'Éi til tre korte setningar.' }),
        stad: fields.text({ label: 'Stad (valfri)' }),
        framside: fields.checkbox({
          label: 'Vis på framsida (seksjon tidslinje)',
          description: 'Alle hendingar står på tidslinjesida. Framsida bør ha 10–15 hovudpunkt.',
          defaultValue: false,
        }),
        skjult: fields.checkbox({
          label: 'Ikkje vis på nettstaden enno',
          description: 'For hendingar som må avklarast først. Skriv kva som manglar i merknaden.',
          defaultValue: false,
        }),
        tekster: fields.multiRelationship({ label: 'Dikt og forteljingar (valfritt)', description: 'Vert lenkja til Digitalt bibliotek.', collection: 'tekster' }),
        utgivelser: fields.multiRelationship({ label: 'Utgjevingar (valfritt)', description: 'Vert lenkja til sida om boka.', collection: 'utgivelser' }),
        lenkjer: fields.array(
          fields.object({
            namn: fields.text({ label: 'Tekst på lenkja', validation: { isRequired: true } }),
            url: fields.text({ label: 'Adresse', description: 'Til dømes /artiklar/… eller https://…', validation: { isRequired: true } }),
          }),
          { label: 'Andre lenkjer (valfritt)', itemLabel: (props) => props.fields.namn.value || 'Lenkje' },
        ),
        kjelder: fields.array(
          fields.object({
            namn: fields.text({ label: 'Kjelde', validation: { isRequired: true } }),
            url: fields.text({ label: 'Adresse (valfri)', description: 'Til dømes https://snl.no/Per_Sivle' }),
          }),
          { label: 'Kjelder', description: 'Vert viste på tidslinjesida.', itemLabel: (props) => props.fields.namn.value || 'Kjelde' },
        ),
        kontrollert: fields.checkbox({ label: 'Kontrollert mot kjelde', description: 'Berre til bruk her i Keystatic.', defaultValue: false }),
        merknad: fields.text({ label: 'Merknad (valfri)', description: 'Intern merknad. Vert ikkje vist på nettstaden.', multiline: true }),
      },
    }),

    quizliv: collection({
      label: 'Quiz: liv og virke',
      slugField: 'tittel',
      path: 'src/content/quizliv/*',
      format: { data: 'json' },
      columns: ['ar', 'tittel'],
      schema: {
        tittel: fields.slug({ name: { label: 'Stopp på tidslinja', description: 'Til dømes «Fødd i Flåm».' } }),
        ar: fields.integer({ label: 'År', description: 'Styrer òg rekkjefølgja.', validation: { isRequired: true } }),
        samandrag: fields.text({ label: 'Samandrag', description: 'Vert vist når spelaren er ferdig med stoppet. To til fire setningar, utan formatering.' }),
        sporsmal: fields.array(
          fields.object({
            niva: fields.select({
              label: 'Nivå',
              options: [
                { label: 'Lett', value: '1' },
                { label: 'Middels', value: '2' },
                { label: 'Vanskeleg', value: '3' },
              ],
              defaultValue: '1',
            }),
            sporsmal: fields.text({ label: 'Spørsmål', validation: { isRequired: true } }),
            rett: fields.text({ label: 'Rett svar', validation: { isRequired: true } }),
            feil: fields.array(fields.text({ label: 'Feil svar' }), {
              label: 'Feile svar (tre)',
              description: 'Rekkjefølgja vert stokka i spelet.',
              itemLabel: (props) => props.value || 'Feil svar',
              validation: { length: { min: 3, max: 3 } },
            }),
            forklaring: fields.text({ label: 'Forklaring', description: 'Vert vist etter svaret. Éi til to setningar.' }),
          }),
          {
            label: 'Spørsmål',
            description: 'Minst eitt lett eller middels og to på middels eller vanskeleg, så stoppet fungerer på alle tre nivåa.',
            itemLabel: (props) => props.fields.sporsmal.value || 'Spørsmål',
          },
        ),
      },
    }),

    herobilete: collection({
      label: 'Herobilete (framsida, reserve for Supabase)',
      slugField: 'title',
      path: 'src/content/herobilete/*',
      format: { data: 'json' },
      columns: ['title'],
      schema: {
        title: fields.slug({
          name: { label: 'Namn', description: 'Berre til bruk her i Keystatic, til dømes «Nærøydalen».' },
        }),
        bilete: galleriBilete(
          'Bilete',
          'Vel frå «Biletgalleri». Liggjande bilete, helst minst 2400 px breitt. Alternativ tekst og namnet på fotografen kjem frå galleriet.',
          true,
        ),
        alt: altOverstyring(),
        manader: fields.multiselect({
          label: 'Vis i desse månadene',
          description:
            'Tomt: heile året. Med månader valde vert biletet berre vist i dei, og då som det første. Er det fleire bilete, byter framsida mellom dei kvart 30. sekund.',
          options: MANADER,
          defaultValue: [],
        }),
        standard: fields.checkbox({
          label: 'Standardbilete',
          description: 'Vert vist først i månader utan eige bilete, og når lenkjer til nettstaden vert delte. Kryss av på eitt bilete.',
          defaultValue: false,
        }),
        stad: fields.text({
          label: 'Skildring av biletet (motiv og stad)',
          description: 'Vist nedst til høgre på biletet. Til dømes «Utsikta mot Nærøydalen frå Stalheim, Vossestrand, Voss».',
        }),
        stadLang: fields.select({
          label: 'Språk for skildringa',
          options: [
            { label: 'Nynorsk', value: 'nn' },
            { label: 'Bokmål', value: 'nb' },
          ],
          defaultValue: 'nn',
        }),
        stadEn: fields.text({
          label: 'Skildring på engelsk (valfri)',
          description: 'Til den engelske framsida. Tomt: den norske skildringa vert vist.',
        }),
        lokasjon: fields.relationship({
          label: 'Minnesmerke eller stad (valfri)',
          description:
            'Frå «Minnesmerke og stader». Skildringa på biletet vert ei lenkje når staden har ei eiga side: lag henne i «Sider» med adressa /minnesmerke/<adressa til staden>/, til dømes /minnesmerke/sivlesteinen-stalheim/.',
          collection: 'minnesmerke',
        }),
        kreditering: fields.select({
          label: 'Kreditering av fotografen',
          description: 'Vist under skildringa. Namnet kjem frå «Foto / opphav» i galleriet.',
          options: [
            { label: '© Namn, attgjeve med løyve', value: 'loyve' },
            { label: 'Foto: Namn (til dømes frie bilete)', value: 'foto' },
          ],
          defaultValue: 'loyve',
        }),
        tekstPaaBiletet: fields.text({
          label: 'Sitat eller tekst på biletet (valfri)',
          description: 'Vert vist stort og sentrert midt på biletet, i handskrift. Enter gir linjeskift. Tomt: ingen tekst.',
          multiline: true,
        }),
        tekstPaaBiletetEn: fields.text({
          label: 'Sitat eller tekst på engelsk (valfri)',
          description: 'Til den engelske framsida. Tomt: den norske teksten vert vist.',
          multiline: true,
        }),
      },
    }),

    sitat: collection({
      label: 'Sitat (Vekas sitat)',
      slugField: 'namn',
      path: 'src/content/sitat/*',
      format: { data: 'json' },
      schema: {
        namn: fields.slug({ name: { label: 'Namn', description: 'Berre til bruk i Keystatic.' } }),
        tekst: fields.text({
          label: 'Sitat',
          description:
            'Enter gir linjeskift alltid. Skriv | der linja skal brytast berre på mobil, til dømes «Mannen kan siga, | med Merket det må,».',
          multiline: true,
          validation: { isRequired: true },
        }),
        kjeldeTekst: fields.text({ label: 'Kjelde', description: 'Til dømes «Frå «Tord Foleson»».' }),
        kjelde: fields.relationship({
          label: 'Teksten sitatet er henta frå',
          description: 'Gjer sitatet klikkbart, med lenkja «Les heile diktet», «Les heile forteljinga» eller liknande etter teksttypen.',
          collection: 'tekster',
        }),
        iRotasjon: fields.checkbox({ label: 'Med i vekesutvalet', defaultValue: true }),
        manader: fields.multiselect({
          label: 'Vis i desse månadene',
          description: 'Tomt: heile året. Med månader valde vert sitatet berre vist i dei.',
          options: MANADER,
          defaultValue: [],
        }),
        dag: fields.text({
          label: 'Fast dag (DD.MM)',
          description: 'Til dømes 17.05. Sitatet vert då vist i veka med denne dagen, og ikkje elles. Går føre månadene.',
          validation: {
            pattern: { regex: /^$|^(0[1-9]|[12]\d|3[01])\.(0[1-9]|1[0-2])$/, message: 'Skriv dagen som DD.MM, til dømes 17.05.' },
          },
        }),
        festa: fields.checkbox({
          label: 'Fest som Vekas sitat',
          description: 'Vert vist kvar veke til du fjernar avkryssinga.',
          defaultValue: false,
        }),
      },
    }),

    minnesmerke: collection({
      label: 'Minnesmerke og stader',
      slugField: 'namn',
      path: 'src/content/minnesmerke/*',
      format: { data: 'json' },
      columns: ['namn', 'type'],
      schema: {
        namn: fields.slug({ name: { label: 'Namn', description: 'Finst minnesmerket fleire stader: «Minnesmerke - Stad», til dømes «Sivlesteinen - Stalheim».' } }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Fødestaden', value: 'fodestad' },
            { label: 'Minnesmerke', value: 'minnesmerke' },
            { label: 'Grav', value: 'grav' },
            { label: 'Stad', value: 'stad' },
          ],
          defaultValue: 'minnesmerke',
        }),
        kortTekst: rikTekst({ label: 'Kort tekst', description: 'Vist på kortet på framsida.' }),
        bilete: galleriBilete('Bilete (valfritt)', 'Vel frå «Biletgalleri». Utan bilete vert det vist ei teikning av fjell.'),
        alt: altOverstyring(),
        framheva: fields.checkbox({ label: 'Vis på framsida (seksjon stader)', defaultValue: false }),
        rekkjefolgje: fields.integer({ label: 'Rekkjefølgje på framsida', description: 'Lågaste først.' }),
      },
    }),

    kalender: collection({
      label: 'Kalender',
      slugField: 'tittel',
      path: 'src/content/kalender/*',
      format: { data: 'json' },
      columns: ['tittel', 'publiserFraa', 'start', 'gjentak'],
      schema: {
        tittel: fields.slug({ name: { label: 'Tittel' } }),
        publiserFraa: datoFelt({
          label: 'Publiser frå',
          description:
            'Når aktiviteten vert synleg på nettstaden (natt til denne datoen), på framsida, i kalenderen og i bjella. Tomt: synleg med ein gong.',
        }),
        start: datoFelt({
          label: 'Dato',
          description: 'For årlege aktivitetar: datoen første gong. Kalenderen reknar ut dei neste åra, etter valet under «Gjentaking».',
          isRequired: true,
        }),
        slutt: datoFelt({ label: 'Sluttdato (valfri)', description: 'Berre for aktivitetar over fleire dagar.' }),
        gjentak: fields.select({
          label: 'Gjentaking',
          description:
            '«Same vekedag i månaden» følgjer datoen over: er han den andre søndagen i november, vert det den andre søndagen ' +
            'i november kvart år (farsdag, morsdag). Den femte vekedagen i ein månad tyder den siste.',
          options: [
            { label: 'Ingen (éin gong)', value: 'ingen' },
            { label: 'Kvart år på same dato', value: 'arleg' },
            { label: 'Kvart år på same vekedag i månaden', value: 'vekedag' },
          ],
          defaultValue: 'ingen',
        }),
        gjentakTil: fields.integer({
          label: 'Gjenta til og med år (valfritt)',
          description: 'Tomt: held fram kvart år.',
        }),
        klokkeslett: fields.text({ label: 'Klokkeslett', description: 'Til dømes «19.00».' }),
        stad: fields.text({ label: 'Stad' }),
        ingress: rikTekst({ label: 'Kort tekst' }),
        bilete: galleriBilete('Bilete (valfritt)'),
        alt: altOverstyring(),
      },
    }),

    opplegg: collection({
      label: 'Undervisningsopplegg',
      slugField: 'tittel',
      path: 'src/content/opplegg/*',
      format: { data: 'json' },
      columns: ['tittel', 'trinn'],
      schema: {
        tittel: fields.slug({ name: { label: 'Tittel' } }),
        trinn: fields.select({
          label: 'Trinn',
          options: [
            { label: '1.–4. trinn', value: '1-4' },
            { label: '5.–7. trinn', value: '5-7' },
            { label: '8.–10. trinn', value: '8-10' },
            { label: 'Vidaregåande', value: 'vgs' },
          ],
          defaultValue: '8-10',
        }),
        skildring: rikTekst({ label: 'Kort skildring' }),
        bilete: galleriBilete('Bilete (valfritt)'),
        alt: altOverstyring(),
        kahootUrl: fields.url({ label: 'Kahoot-lenkje (valfri)' }),
        framheva: fields.checkbox({ label: 'Vis på framsida (seksjon skular)', defaultValue: true }),
      },
    }),

    omtalar: collection({
      label: 'Omtalar og minneord',
      slugField: 'title',
      path: 'src/content/omtalar/*',
      format: { contentField: 'content' },
      columns: ['title', 'namn', 'rekkefolge'],
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        namn: fields.text({ label: 'Skrive av', description: 'Namnet på den som skreiv omtalen eller minneordet.', validation: { isRequired: true } }),
        forfattar: fields.relationship({
          label: 'Forfattar i Digitalt bibliotek (berre for dikt)',
          description:
            'Tekstar med typen «Dikt» står automatisk i Digitalt bibliotek òg, så dei skal ikkje leggjast inn der ein gong til. ' +
            'Tomt: diktet står under «Andre forfattarar».',
          collection: 'forfattarar',
        }),
        type: fields.select({
          label: 'Type',
          options: [
            { label: 'Omtale', value: 'omtale' },
            { label: 'Minneord', value: 'minneord' },
            { label: 'Nekrolog', value: 'nekrolog' },
            { label: 'Dikt', value: 'dikt' },
          ],
          defaultValue: 'omtale',
        }),
        presentasjon: rikTekst({
          label: 'Kort presentasjon av forfattaren',
          description: 'Nokre setningar om kven personen var. Vert vist med biletet over teksten og i lista.',
        }),
        bilete: galleriBilete('Bilete av forfattaren (valfri)'),
        bileteAlt: altOverstyring(),
        kjelde: rikTekst({ label: 'Kjelde', description: 'Kvar teksten er henta frå, til dømes bok og år.' }),
        rekkefolge: fields.integer({ label: 'Plass i lista', description: 'Lågaste tal først. Tomt kjem sist.' }),
        legacyUrl: fields.url({
          label: 'Gammal adresse',
          description: 'Adressa på den gamle nettstaden. Vert brukt til vidaresending.',
        }),
        content: fields.markdoc({
          label: 'Tekst',
          description: 'Shift+Enter gir linjeskift i same strofe (dikt).',
          options: editorval('omtalar'),
          components: lagBlokker('omtalar'),
        }),
      },
    }),

    sider: collection({
      label: 'Sider',
      slugField: 'title',
      path: 'src/content/sider/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Tittel' } }),
        adresse: fields.text({
          label: 'Adresse (valfri)',
          description:
            'Til dømes /sivle-laget/vedtekter/ for ei side under ein meny. Tom: adressa vert /<namnet i adressefeltet>/. ' +
            'Berre små bokstavar, tal, bindestrek og skråstrek.',
          validation: { pattern: { regex: /^$|^\/?[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/, message: 'Til dømes /sivle-laget/vedtekter/' } },
        }),
        summary: rikTekst({ label: 'Ingress' }),
        legacyUrl: fields.url({
          label: 'Gammal adresse (valfri)',
          description: 'Adressa på den gamle nettstaden. Vert brukt til vidaresending.',
        }),
        content: fields.markdoc({
          label: 'Innhald',
          options: editorval('sider'),
          components: lagBlokker('sider'),
        }),
      },
    }),
  },
});
