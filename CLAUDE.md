# Arbeidsregler for AI i dette repoet

Nettstedet til Sivle-laget, bygget med Astro (statisk HTML) og Keystatic (redigering).
Denne filen leses av Claude og andre AI-verktøy før de endrer noe. Hold den kort og oppdatert.

## Kommandoer

| Kommando | Når |
|---|---|
| `npm install` | Første gang og etter endringer i `package.json` |
| `npm run dev` | Lokal utvikling. Redigering på `/keystatic`. Søk virker ikke her. |
| `npm run verify` | **Etter hver endring.** Typekontroll og full bygging med søkeindeks. |
| `npm run preview` | Se ferdig bygg, inkludert søk |

En oppgave er ikke ferdig før `npm run verify` går uten feil.

## Struktur

| Sted | Innhold |
|---|---|
| `src/site.config.ts` | Navn, beskrivelse, meny, standardspråk |
| `keystatic.config.ts` | Innholdsmodellen: artikler, tekster, utgivelser, sider |
| `src/lib/content.ts` | Henting av innhold, språkformer, datoformat, bilder |
| `src/layouts/Base.astro` | Felles sideskall |
| `src/styles/global.css` | Designtokens øverst, deretter all CSS |
| `src/components/` | Gjenbrukbare komponenter |
| `src/pages/` | Ruter. Filnavn gir adresse. |
| `src/content/` | Innhold redigert i Keystatic. Endres normalt ikke av AI. |
| `src/assets/site/` | Nettstedets egne bilder: logo, hero. Eies av utviklingen. |
| `src/assets/<samling>/` | Bilder lastet opp via Keystatic (`artikler/`, senere `tekster/`, `utgivelser/`, `minnesmerker/`, `sider/`) |
| `public/` | Filer som leveres uendret med fast adresse: `favicon.ico`, `apple-touch-icon.png` |

## Faste regler

1. **Ikke dikt opp innhold om Per Sivle.** Ingen årstall, sitater, dikttekster, utgivelser eller biografiske
   opplysninger fra modellens hukommelse. Bruk bare tekst som ligger i repoet eller som brukeren gir.
   Trengs plassholder, merk den tydelig med `EKSEMPELTEKST`.
2. **Ikke endre filer i `src/content/`** med mindre oppgaven gjelder innhold eller migrering. Redaktørene eier dem.
3. **Datoer er faste verdier** (`publishedAt`, `forstUtgittAr`, `ar`). Aldri fra filsystem, Git eller dagens dato.
   Ukjent dato er tomt felt, ikke en gjetning.
4. **Linjeskift i dikt skal bevares.** Dikttekst lagres i `body` som ren tekst og vises via `Poem.astro`.
5. **Endring i innholdsmodellen** (`keystatic.config.ts`) krever at eksisterende innholdsfiler fortsatt bygger.
   Legg til felt som valgfrie, eller migrer alle filer i samme endring.
6. **Ingen nye avhengigheter** uten at brukeren har godkjent det. Foretrekk ren CSS og Astro-komponenter.
7. **Null JavaScript til besøkende** som standard. Unntak: søkesiden. Interaktive komponenter må begrunnes.
8. **Farger bare via CSS-variabler** i `global.css`, slik at mørk modus kan legges til som én blokk.
9. **Tilgjengelighet:** semantisk HTML, `alt` på bilder, riktig `lang` per tekst, synlig fokus, fungerer med tastatur.
10. **Ingen hemmeligheter i repoet.** Miljøvariabler settes hos verten. `.env` er ignorert av Git.
11. **Små, avgrensede endringer.** Én oppgave per commit, med beskrivende melding på norsk.
12. **Aldri push direkte til `main`.** Arbeid på en egen gren (`claude/<kort-beskrivelse>`), kjør
    `npm run verify`, push grenen og åpne en pull request mot `main`. Har du ikke verktøy for å åpne
    pull requests, gi brukeren lenken `https://github.com/<eier>/<repo>/compare/main...<gren>`.
    Flett aldri din egen pull request. Brukeren fletter når «Verifiser» er grønn.
    Unntak: redaktørenes lagringer via Keystatic går rett til `main`, og skal ikke endres.

## Design

- All styling i `src/styles/global.css`. Endre tokens (farger, skrift, bredder) øverst før du skriver ny CSS.
- Ingen eksterne komponent- eller stilrammeverk (Lumos, Tailwind o.l.) og ingen eksterne skrifter uten godkjenning.
- Konsistens sikres med egne komponenter i `src/components/` og en stilguide på `/stilguide/`
  (skjult fra menyen) som viser alle tokens og komponenter.
- Bruk eksisterende komponenter. Et nytt visuelt mønster legges først til som komponent og vises på
  stilguiden, før det tas i bruk på andre sider.
- Søkefeltet i toppmenyen (`Base.astro`) skal alltid finnes og sende til `/sok/?q=`.
- Avstander og skriftstørrelser bare via skalaen (`--space-*`, `--text-*`). Ingen nye faste rem-verdier
  i `margin`, `padding`, `gap` eller `font-size`.
- Søkeskjema i innhold bruker `SearchForm.astro`. Søket i toppmenyen er eget mønster i `Base.astro`.
- Designvalg brukeren har bestemt, skrives inn her:
  - Fargepalett: papirbakgrunn `--paper` #fbf9f4 og rødbrun aksent `--accent` #7a2e1d (tokens i `global.css`).
  - Skrifter: systemskrifter. Serif (Iowan Old Style/Palatino/Georgia) for tekst, `system-ui` for grensesnitt.
  - Bredder: lesebredde `--measure` 38rem, sidebredde `--wide` 64rem, radius `--radius` 0.5rem.
  - Mørk modus skal lages, som én egen token-blokk. Ikke bygget ennå.

## Bilder

- Bilder som skal optimaliseres (alt som vises på sidene) ligger i `src/assets/`, aldri i `public/`.
  Vis dem med `<Image>` fra `astro:assets`, så Astro lager WebP i flere bredder.
- `public/` brukes bare til filer som må ha fast adresse og ikke skal behandles (favicon o.l.).
- Ny samling med bildefelt får egen mappe `src/assets/<samling>/`, satt i `keystatic.config.ts`.
- Fjern EXIF/GPS fra fotografier før de legges i repoet.
- Logoen vises via `?url`-import i `Base.astro`, ikke som innebygd SVG, siden filen er stor.
- Hero på forsiden lages med `Hero.astro` (tekst i lyst panel over bildet).

## Sikkerhet

- Aldri `set:html` med tekst som ikke kommer fra Markdoc-rendring av eget innhold.
- Ingen skjema som sender data, ingen innlogging og ingen tredjeparts skript (analyse, chat, widgets) uten godkjenning.
- Sikkerhetshoder ligger i `netlify.toml`. Ikke svekk dem.
- Pakkeoppdateringer kommer som Dependabot-PR og flettes bare når «Verifiser» er grønn.

## Språk

- Innhold finnes på nynorsk, bokmål og eldre skrivemåter. Feltet `language` styrer `lang`-attributtet.
- Målform for grensesnittet (meny, knapper) er ikke avgjort. Ikke endre den uten beskjed.
- Brukerens nynorsknorm: «ynskje/ynskjer», ikke «ønskje/ønskjer».
- Ikke moderniser stavemåten i Sivles tekster. Eldre former er tilsiktet.

## Kjente begrensninger

- Pagefind matcher regelmessige bøyningsformer, men ikke uregelmessige (mellomtittel/mellomtitler)
  eller ulike ord i nb/nn (bilde/bilete).
- Keystatic viser årstall med tusenskille i skjemaet. Verdien lagres riktig.
- Omdirigeringer fra gamle adresser (`legacyUrl`), RSS og sitemap er ikke bygget.
- Redigering i produksjon (Keystatic Cloud) er beskrevet i `DEPLOY.md`.
- Logoen (`src/assets/site/logo.svg`) har «SIVLE-LAGET» som tekst i skriften Bradley Hand ITC, som de fleste
  besøkende ikke har. Den vises da med feil skrift. Må erstattes av en versjon der teksten er gjort om til stier.
- Bilder satt inn inne i Markdoc-tekst i Keystatic lagres ved siden av innholdsfilen og vises ikke på
  nettstedet (404). Må løses før redaktører bruker bilder i brødtekst.
