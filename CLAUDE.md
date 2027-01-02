# Arbeidsregler for AI i dette repoet

Nettstedet til Sivle-laget, bygget med Astro (statisk HTML) og Keystatic (redigering).
Denne filen leses av Claude og andre AI-verktøy før de endrer noe. Hold den kort og oppdatert.

**Status, åpne avgjørelser og neste steg står i `docs/status.md`.** Les den ved start av en ny økt, og
oppdater den i samme PR når en avgjørelse tas eller et punkt blir ferdig.

**Utseende og struktur følger `docs/stilguide.md` (v2.2).** Ved motstrid gjelder denne fila for
arbeidsmåte og sikkerhet, og stilguiden for utseende, tekster i grensesnittet og innhold på framsida.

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
| `src/site.config.ts` | Navn, beskrivelse, standardspråk, **menyen** (toppmeny, nedtrekk, bunntekst, juridisk rad) |
| `keystatic.config.ts` | Innholdsmodellen: artikler, tekster, forfattarar, tema, utgivelser, tidslinje, omtalar, sider, biletgalleri |
| `src/lib/content.ts` | Henting av innhold, språkformer, datoformat, bilder, Markdoc-tre |
| `src/lib/bibliotek.ts` | Digitalt bibliotek: forbokstav, sortering (nb, «aa» = «å»), tema, første verselinje |
| `src/lib/quiz.ts`, `src/scripts/quiz/` | Sivle-quizane (`/quiz/…`): data med fasit frå innhaldet, og spela |
| `src/lib/tidslinje.ts` | Kategoriar og periodar på tidslinja |
| `src/lib/manader.ts` | Månadsnamn (delt av Keystatic, framsida og kalenderen) |
| `src/lib/gjentaking.ts` | Datoar for årlege aktivitetar: same dato, eller same vekedag i månaden (farsdag, morsdag) |
| `src/lib/blokker.ts` | Blokkene i Keystatic-editoren (Tekst med bilete, Album, Sitat med kjelde, Kolonnar) |
| `src/components/keystatic/Formatering.tsx` | Felles tekstformatering i alle editorane: midtstilt, høgrestilt, tekstfarge, understreking |
| `src/components/Spraakflagg.astro` | Flagg for språk: språkvalet og omsetjingar |
| `src/components/RikTekst.astro` | Viser korte tekstar frå `rikTekst()` (ingress, korttekst, presentasjon …) |
| `src/components/Markdoc.astro` | Tegner Markdoc-innhold og blokker (`src/components/blokker/`) uten `set:html` |
| `src/layouts/Base.astro` | Felles sideskall |
| `src/components/sideskall/` | Hovedmeny med nedtrekk, hamburgermeny, språkvalg (flagg), søkepanel (`HeaderSok`), bjella (`Varsel`), bunntekst |
| `src/scripts/meny.ts` | JavaScript for nedtrekk, hamburgermeny og toppmenyen som skjuler seg ved rulling |
| `src/i18n/ui.ts` | Ordbok for grensesnittet (nynorsk/engelsk) og språkhjelpere |
| `src/pages/en/` | Engelsk framside og engelske sider for menylenkene |
| `src/pages/[...side].astro` | Midlertidig side (EKSEMPELTEKST) for menylenker som ikke har egen side ennå |
| `src/styles/tokens.css` | Alle fargetema og felles mål (stilguiden §2.3). Eneste fil med fargekoder. |
| `src/styles/global.css` | All annen CSS. Bruker bare tokens. |
| `src/scripts/theme.ts` | Temavelgeren: all bruk av `localStorage` (stilguiden §3.2) |
| `src/components/` | Gjenbrukbare komponenter. Felles mønster: `MediaKort` (kort med bilete), `Linjer` (tekst med linjeskift), `Lenkjeliste` (lenkjer frå `site.config.ts`) |
| `src/pages/` | Ruter. Filnavn gir adresse. Adresser er på nynorsk (`/artiklar/`, `/utgjevingar/`); samlingene heter `artikler` og `utgivelser`. |
| `src/content/` | Innhold redigert i Keystatic. Endres normalt ikke av AI. |
| `src/assets/site/` | Nettstedets egne bilder: logo, portrett, eksempelbilder til stilguiden (`eksempel/`). Eies av utviklingen. |
| `src/components/keystatic/` | Egne felt i Keystatic-editoren (bildevelgeren `BileteVeljar.tsx`) og forhåndsvisning av bildeblokkene i editoren (`BlokkVisning.tsx`, `ContentView`). Lastes bare i `/keystatic`, aldri for besøkende. |
| `src/assets/bilete/` | Alle bilder i innholdet, lastet opp i «Biletgalleri» i Keystatic (undermappe per oppføring). |
| `.github/workflows/manadsbilete.yml` | «Planlagd bygging»: hver natt (herobilde, rotasjon, kalender, planlagte artikler). Se `DEPLOY.md`. |
| `scripts/importer-tekster.mjs` | Engangsimport av dikt og forteljingar frå det gamle nettstaden (.md → `.mdoc`). Hoppar over filer som finst. |
| `scripts/importer-boker.mjs` | Engangsimport av heile bøker (Vossa-Stubba, Streik, Blandet Selskab, Nye Vossa-Stubbar, Sivle-Stubbar I, Nationalt Selvmord, Folk og Fæ, Blaaskrinet av Wenche Sivle) med utgjeving og sidetal. Ordlyden vert ikkje endra, utanom rettingar mot den trykte boka (`RETTINGAR`). Hoppar over tekstar som finst. Felles hjelparar i `scripts/lib/tekstimport.mjs`. |
| `scripts/importer-artiklar.mjs` | Engangsimport av nyhendeartiklar med bilete frå det gamle nettstaden (.md → `.mdoc`, bilete til `src/assets/artikler/<slug>/`). Hoppar over filer som finst. |
| `scripts/importer-biletgalleri.mjs` | Engangsflytting av bilete i innhald til «Biletgalleri» (like filer slått saman, foto-PNG → JPEG, `cover` → `hovudbilete`, innebygde bilete → blokka «Bilete frå galleriet»). Bruker `sharp` frå Astro. |
| `scripts/hent-herobilete.mjs` | Før bygging: herobilder fra Supabase til `src/assets/supabase/` (ikke i Git), uten EXIF/GPS. Krever `SUPABASE_PUBLISHABLE_KEY` (aldri «Secret key»). Se `DEPLOY.md` §5. |
| `scripts/sitemap.mjs` | `sitemap.xml` og `robots.txt` etter bygging: alle sider med canonical (ikke `noindex`). Uten `URL` bare `robots.txt`. |
| `scripts/redirects.mjs` | `_redirects` etter bygging: 301 fra «Gammal adresse» (`legacyUrl`, bare sivlelaget.no) på artikler, tekster, omtalar og sider til ny side, bare når siden er bygget. Faste regler for gamle oversiktssider i `FASTE`. Gamle nyhende (`/informasjon/nyheter/vis/?ID=`) via `/artiklar/gammal/<id>`. |
| `src/pages/admin/`, `src/scripts/admin.ts`, `src/lib/admin.ts` | Oversikt for styret (`/admin/`): innlogging, besøk, arbeidsliste, status, lenker, tilgang. Oppsett i `DEPLOY.md` §8. |
| `netlify/edge-functions/` | `tel-vising.ts` (besøksstatistikk på serveren) og `admin-data.ts` (krever tilgang til `/admin/data/`) |
| `supabase/migrations/` | Tabeller og tilgangsregler i Supabase for `/admin/`. Bare struktur, aldri nøkler, navn eller innhold. |
| `docs/framside.md` | Seksjonene på framsida: faste navn, rekkefølge og hvor innholdet redigeres |
| `src/components/framside/` | Seksjonskomponentene på framsida |
| `public/` | Filer som leveres uendret med fast adresse: `favicon.ico`, `apple-touch-icon.png`, og skanna bøker som PDF (`filer/utgjevingar/<slug>/`, feltet «Boka som PDF» på utgivelser) |

## Faste regler

1. **Ikke dikt opp innhold om Per Sivle.** Ingen årstall, sitater, dikttekster, utgivelser eller biografiske
   opplysninger fra modellens hukommelse. Bruk bare tekst som ligger i repoet eller som brukeren gir.
   Trengs plassholder, merk den tydelig med `EKSEMPELTEKST`.
2. **Ikke endre filer i `src/content/`** med mindre oppgaven gjelder innhold eller migrering. Redaktørene eier dem.
3. **Datoer er faste verdier** (`publishedAt`, `forstUtgittAr`, `ar`). Aldri fra filsystem, Git eller dagens dato.
   Ukjent dato er tomt felt, ikke en gjetning. Unntak: valg av herobilde etter måned ved bygging
   (`getHerobilete` i `src/lib/content.ts`) er visningslogikk og bruker dagens måned i norsk tid. Det samme
   gjelder «Sist oppdatert» i bunnteksten (`BYGGJEDATO`) og framsidas rotasjon (`idagOslo()`):
   Vekas sitat, Månadens dikt, Smakebit og «Neste i kalenderen», og kalenderens
   utregning av årlige arrangement (`getForekomstar`). Planlagt publisering (`publiserFraa` på artikler og kalender)
   og sluttdato for festede artikler (`festaTil`) sammenlignes også med dagens dato i norsk tid.
4. **Linjeskift i dikt skal bevares.** Dikt og forteljingar lagres som Markdoc (`src/content/tekster/*.mdoc`):
   avsnitt = strofe, `\` på slutten av linja = linjeskift (Shift+Enter i editoren). Feit og kursiv bevares.
   Innrykk er hardt mellomrom (U+00A0). Vises via `Poem.astro`; ren tekst til framsida via `markdocStrofer()`.
   Tekstfelt med løpende tekst lages med `rikTekst()` i `src/lib/blokker.ts` (samme editor overalt), aldri `fields.text` med `multiline`,
   og vises med `RikTekst.astro` (`reinTekst()` til metadata). Unntak, fordi de har eget linjeoppsett eller ikke vises: sitat,
   tekst på herobilder og intern merknad i Biletgalleri.
5. **Endring i innholdsmodellen** (`keystatic.config.ts`) krever at eksisterende innholdsfiler fortsatt bygger.
   Legg til felt som valgfrie, eller migrer alle filer i samme endring.
6. **Ingen nye avhengigheter** uten at brukeren har godkjent det. Foretrekk ren CSS og Astro-komponenter.
7. **Null JavaScript til besøkende** som standard. Unntak: søkesiden, temavelgeren, menyen (nedtrekk og
   hamburgermeny, `src/scripts/meny.ts`), telleren på bjella (`Varsel.astro`), heroen (`src/scripts/hero.ts`), delinga (`src/scripts/deling.ts`) quizane (`src/scripts/quiz/`, bare på `/quiz/…`) og styresida `/admin/` (`src/scripts/admin.ts`, lastes bare der). Øvrige unntak er listet i
   stilguiden §0. Alt skal fungere uten JavaScript (da gjelder Klassisk + systemets lys/mørk).
8. **Farger bare via semantiske tokens** (`var(--color-*)`). Ingen fargekoder utenfor `tokens.css`.
   Stilguidesiden viser avvik under «Avvik å rydde».
9. **Tilgjengelighet:** semantisk HTML, `alt` på bilder, riktig `lang` per tekst, synlig fokus, fungerer med tastatur.
10. **Ingen hemmeligheter i repoet.** Miljøvariabler settes hos verten. `.env` er ignorert av Git.
11. **Små, avgrensede endringer.** Én oppgave per commit, med beskrivende melding på norsk.
12. **Aldri push direkte til `main`.** Arbeid på en egen gren (`claude/<kort-beskrivelse>`), kjør
    `npm run verify`, push grenen og åpne en pull request mot `main`. Har du ikke verktøy for å åpne
    pull requests, gi brukeren lenken `https://github.com/<eier>/<repo>/compare/main...<gren>`.
    Flett aldri din egen pull request. Brukeren fletter når «Verifiser» er grønn.
    Unntak: redaktørenes lagringer via Keystatic går rett til `main`, og skal ikke endres.

## Design

- Tokens i `src/styles/tokens.css`, kopiert fra stilguiden §2.3. Endre dem der, ikke i komponenter.
- Fire fargetema (Klassisk, Natur, Poetisk, Poetisk 2), hver i lys og mørk: `data-palette`
  (`klassisk`/`natur`/`poetisk`/`poetisk2`) og `data-mode` på `<html>`. Alt nytt må testes i alle åtte
  kombinasjoner (axe, WCAG 2.1 AA). Avvik fra stilguiden: Natur har egne farger (skoggrønn og fjordblå,
  ingen rød), og Poetisk 2 har lys modus etter brukerens palett og samme mørke modus som Poetisk.
  Nytt tema: tokens i `tokens.css`, id i `src/lib/tema.ts` (`PALETTES`) og navn (`theme.<id>`) i
  `src/i18n/ui.ts`. Temavelgeren, skriptet i `Base.astro` og stilguiden henter listen derfra.
  Kontroller kontrast før det legges inn.
- Skrifter: Playfair Display (overskrifter, dikt) og Source Sans 3 (brødtekst), selvhostet via Fontsource.
  I tillegg Parisienne (håndskrift, bare teksten midt på herobildet, `@fontsource/parisienne`, godkjent av
  brukeren). Ingen skrifter fra CDN.
- Avstander bare via `--space-1` … `--space-9`, skriftstørrelser bare via `--fs-*`. Ingen nye faste
  rem-verdier i `margin`, `padding`, `gap` eller `font-size`.
- Ingen eksterne komponent- eller stilrammeverk (Lumos, Tailwind o.l.).
- Konsistens sikres med egne komponenter i `src/components/` og en stilguide på `/stilguide/`
  (skjult fra menyen) som viser alle tokens, alle seks tema og komponentene.
- Bruk eksisterende komponenter. Et nytt visuelt mønster legges først til som komponent og vises på
  stilguiden, før det tas i bruk på andre sider.
- Søket i toppmenyen er et forstørrelsesglass som åpner et bredt søkepanel (`HeaderSok.astro`, `<details>`,
  virker uten JavaScript): overskrift og søkefelt til venstre, to kolonner med hurtigsøk til høyre. Det skal
  alltid finnes og sende til `/sok/?q=`. Hurtigsøkene (`hurtigsok` i `site.config.ts`) er brukerens eksempler,
  plassholdere til de byttes med de mest brukte søkene fra Google Search Console.
- Bjella i toppmenyen (`Varsel.astro`): før besøkende har åpnet den, lagres ingenting, og den viser ikke noe tall
  (for en ny besøkende er alt nytt). Første gang den åpnes, blir alt på nettstedet «nullstilt» (grunnlinje). Senere er alt i
  `/nytt.json` (`src/lib/varsel.ts`: artikler, Månadens dikt, Vekas sitat, arrangement, utgivelser, omtalar, tekster, sider)
  som ikke er i grunnlinjen «nytt». Rød sirkel = nye som ikke er sett (aldri «alle minus leste»), maks «25+»; hver
  tekst i en stor import teller for seg. «Sett» = klikket i bjella, siden åpnet på annen måte, eller et element med
  `data-varsel-id` vist på skjermen i ett sekund (Vekas sitat og Månadens dikt på framsida), eller knappen «Merk alt som lese». Panelet lister de nye, usette
  først, med en prikk i aksentfargen. Sette går inn i grunnlinjen etter 14 dager. Ny innholdstype: legg den i
  `varsel.ts` med eget prefiks i id-en; det som finnes fra før, varsles ikke. Lagres i `localStorage` (`sivle-sett`)
  **bare etter at bjella er åpnet** (aktivt valg, ingen samtykkebanner etter ekomloven 2025), aldri ved
  vanlig sidevisning. Ingen informasjonskapsler.
- Ikonknappene i toppmenyen har en forklaring ved mus over og tastaturfokus (`Tips.astro`, ren CSS; Escape skjuler den), som også
  er navnet skjermlesere får. Ny ikonknapp i toppmenyen: bruk `Tips`, ikke `title` eller `aria-label`. Bjella inviterer til å
  klikke (`bell.start`) til den er åpnet første gang, deretter `bell.label`. Vises ikke på berøringsskjerm.
  Samme invitasjon står som en linje i seksjonen `aktuelt` (`data-varsel-hint`) på alle skjermer til bjella er åpnet.
- «Bli medlem» i toppmenyen er mindre enn vanlige knapper (`.header-cta`), og logoen er større (`--logo-height`).
- Rekkefølgen til høyre i toppmenyen (brukerens valg): bjelle, søk, lys/mørk, flagg, fargetema, «Bli medlem».
  `ThemeSwitcher` tegnes derfor i to deler (`vis="modus"` og `vis="tema"`) med flagget imellom.
  Flagget er en `.icon-btn` som de andre ikonene. Ved mus over får ikonene en ring i aksentfargen, og alle
  menypunktene (lenker og nedtrekk) får aksentfarge og strek under, som logoen. Menypunktene har `--space-5` mellom seg.
- Menyen endres bare i `site.config.ts`. Den følger stilguiden §6.2 med brukerens endringer: «Verka» heter
  «Arkiv» (id og adresser er fortsatt `bibliotek`; Bibliografi, Digitalt Bibliotek, Sitat, Musikk, Lydklipp, Film & Video, Bilete, Andre referansar), «Sitat»
  er flyttet dit fra «Per Sivle», og «Aktuelt» er flyttet fra toppmenyen til bjellepanelet. Nedtrekk er `<details>` og virker uten JavaScript. Under 72rem (1152px)
  vises hamburgermeny (stilguiden sier 1100px, men seks menypunkt, søk og «Bli medlem» får ikke plass smalere).
  Lenker uten egen side får en midlertidig side; lag en ekte side i `src/pages/` eller som «Side» i Keystatic.
  En «Side» med feltet «Adresse» (f.eks. `/sivle-laget/vedtekter/`) bygges der av `[...side].astro`, ellers på `/<slug>/`.
  Begge tegnes av `SideInnhald.astro`. Sider med tre eller flere h2 får innholdsliste (`Innhaldsliste.astro`,
  anker fra `src/lib/kapittel.ts`).
- Planlagt publisering: artikler med «Publiser frå» i framtiden bygges ikke (ingen side, ikke i lister,
  søk eller tall). Bruk alltid `getArtikler()`, aldri `reader.collections.artikler.all()` direkte i sider.
  Datosortert liste over planlagte: kolonnen «Publiser frå» i artikkellista i Keystatic, og byggeloggen.
  Kalenderoppføringer har samme felt: `getArrangement()` utelater dem til datoen (framside, kalender, bjelle). Aldri `reader.collections.kalender.all()` i sider.
- Digitalt bibliotek (`/dikt/`, menylenka «Digitalt Bibliotek» og «Til Digitalt Bibliotek» i `forfattarskap`): alle
  dikt og forteljingar A–Å med hopp til forbokstav (`bibliotek/Bibliotekliste.astro`, klistrar seg under toppmenyen,
  ren CSS), forfattar og tema som brikker (`bibliotek/Brikkeliste.astro`), temasider `/dikt/tema/<tema>/` og `/dikt/forste-verselinje/`.
  Alle sidene er tegna av `bibliotek/Bibliotekside.astro`. Biblioteket er førehandsfiltrert på Per Sivle (`/dikt/` og `/dikt/tema/…`);
  andre forfattarar har statiske sider (`/dikt/forfattar/<forfattar>/`, `andre`, `alle`, òg med `tema/<tema>/`), så filteret virkar utan JavaScript.
  Forfattarar er samlinga «Forfattarar» (`forfattarar`): utan kryss for «Eige val i forfattarfilteret» står tekstane under «Andre forfattarar».
  Forfattarar utan tekstar vert ikkje viste. Dikt i «Omtalar og minneord» er automatisk med og vert lenkja dit, aldri lagra to gonger.
  Bruk `getBibliotek()` til lister; Månadens dikt og Smakebit brukar berre tekstar av Per Sivle. «Første verselinje» er berre for Per Sivle.
  Tema er samlinga «Tema» i Keystatic; kvar tekst peikar på sine tema (`tema`, fleirval). «Dikt» og «Forteljingar»
  er innebygde tema frå `type` (adressene `dikt` og `forteljingar` er reserverte). Tema utan tekstar vert ikkje viste.
  Tekstar har typen dikt, forteljing, roman, foredrag eller sakprosa (`TEKSTTYPE` i `content.ts`). Romanen ligg under «Forteljingar». Prosa kan ha
  mellomtitlar (h2) og skiljelinjer; tre eller fleire mellomtitlar gir innhaldsliste. Forfattarnotar står som heva tal med notane til slutt.
  Einaste blokka i tekstar er «Bilete frå galleriet» (`tekstblokker`, til illustrerte bøker). Utgjevingar kan ha boka som PDF (`pdf`) og «Omslag» (`omslag`, frå galleriet).
  «Merking av utgåva» (`utgave`): originaltekst, modernisert språk eller ufullstendig. Ei modernisert eller ufullstendig utgåve peikar på
  originalen (`originaltekst`); sidene vert lenkja begge vegar, og framsida brukar originalen.
  Utan avkryssa tekstar vel framsida («Smakebit») berre mellom dikta.
  Omsetjingar vert viste ved originalen med flagg og språknamn (`Spraakflagg.astro`, innebygd SVG, aldri emoji), ikkje som eigne linjer. Landskodar for
  lesarar er CN og UA; `lang` og innhaldet har framleis `zh` og `uk`. Nytt språk: flagg i `Spraakflagg.astro`, namn i `SPRAAKNAMN` (`bibliotek.ts`).
  «Annan versjon av» (`versjonAv`) koplar versjonar forfattaren sjølv har skrive («Gut»/«Sogor», «1889»/«Heis os et rødt»), lenkja begge vegar.
  Forfattarnamnet står alltid på tekstar og utgjevingar. Eit anna namn eller ein signatur på prent står i `signatur` (og `signaturKjelde` på tekstar), berre når det er kjent.
- Utgjevingar (`/utgjevingar/`, menylenka «Bibliografi») er grupperte etter forfattar (`getUtgivelserIGrupper()`, `Utgjevingsgruppe.astro`, `<details>`).
  Tomt forfattarfelt = Per Sivle. Feltet `gruppe` skil ut «Per Sivle: utgjevne etter 1904» og «Om Per Sivle» (biografiar); tomme grupper vert ikkje viste.
  Innhaldet er koplinga frå kvar tekst (`utgivelser`) pluss titlar som manglar i biblioteket (`innhaldUtanTekst`). Bøker utan innhald viser ikkje noko tal.
  Typen `samling` er ikkje ei trykt bok («Lause dikt (1877 - 1904)»: dikt som ikkje står i bøkene, utan omsetjingar). Nytt dikt som ikkje står i ei bok: kople det dit. «Lenkje til kjelde» (`kjeldeUrl`, til dømes nb.no) vert vist på sida til boka.
- Tidslinje (samlinga «Tidslinje», `getTidslinje()`): hovudpunkta med «Vis på framsida» står vassrett i seksjonen `tidslinje` (`Tidsband.astro`, òg på mobil),
  alle hendingane på `/per-sivle/tidslinje/` (`Tidshending.astro`, periodar og kategoriar i `src/lib/tidslinje.ts`). Ingen JavaScript: pilene er CSS `::scroll-button`
  (berre i nokre nettlesarar, elles rullefelt) og filteret er radioknappar med `:has()`. Ny kategori treng òg ei linje i `global.css` («tidsside»).
  Uavklarte hendingar har «Ikkje vis på nettstaden enno» og grunnen i `merknad`. Ikkje rekna med i bjella.
- Sivle-quiz (`/quiz/…`, tre sider, `Quizside.astro`): fasiten kjem frå innhaldet, aldri frå koden. «Forfattarskap» brukar originalutgåver av Per Sivle med «Sjanger» (`sjanger`).
  «Utgjeving og tekstar» brukar lista i singletonen `quiz`, og rett bok er den første teksten stod i (`utgivelser`). «Liv og virke» er samlinga `quizliv` pluss framsidehendingane på tidslinja.
  Poeng, rekord og merke vert ikkje lagra i nettlesaren. Rett/feil: `--color-rett`/`--color-feil`, alltid med ikon og ord. Endrar du eit årstal eller ei kopling i innhaldet, endrar fasiten seg.
- Omtalar og minneord (`/per-sivle/omtalar/`): samlinga «Omtalar og minneord» i Keystatic. Kvar tekst har forfattar med
  bilete og kort presentasjon (`Forfattarpresentasjon.astro`, initialar utan bilete), deretter teksten. Shift+Enter gir linjeskift i dikt.
- Styret (`/sivle-laget/styret/`): «Styret og valnemnd» i Keystatic (`src/content/styret.json`, `getStyret()`), fire lister. Telefon og e-post er
  valfrie og skal berre fyllast ut når personen har sagt ja (repoet er offentleg).
- Aktivitetskalenderen (`/aktuelt/kalender/`) bygges fra samlingen «Kalender» (nøkkel og mappe `kalender`, tidligere `arrangement`). Årlige aktiviteter
  gjentas på samme dato (29. februar blir 28. februar i vanlige år) eller samme ukedag i måneden (farsdag: andre søndag i november, lest fra startdatoen) til «Gjenta til og med år».
- Toppmenyen er glass (gjennomsiktig bakgrunn, uskarphet, `--shadow-header`) og skjuler seg når man ruller
  nedover, og kommer tilbake ved tydelig rulling oppover (48 px) eller fokus (`meny.ts`). Overrulling og adresselinja på mobil telles ikke. Uten JavaScript står den fast.
- Språkvalget er ett flagg mellom modusknappen og fargetemaet (`LangSwitch.astro`): flagget for språket siden
  *ikke* vises på. Norske sider viser et kombinert USA/Storbritannia-flagg delt på skrå, engelske sider det norske. Flaggfargene er
  tokens i `tokens.css` (`--flag-*`). Skjermlesere får språknavnet.
- Nyheitslinja fra stilguiden §6.1 er erstattet av bjella (`Varsel.astro`). Sidefanen på heroen er fjernet
  (desember 2026). Bjellepanelet viser også faste punkt fra «Framsida og nyhende» (`nyheitslinje`) og lenkene i
  menygruppen `aktuelt`. Gruppen har `iToppmeny: false`: den vises ikke i toppmenyen på store skjermer, men i
  bjellepanelet, hamburgermenyen, bunnteksten og sidekartet. Bunnteksten henter kontaktopplysninger fra «Innstillingar».
  Test av telleren: `?varsel-test=3` tar de tre nyeste ut av besøkendes grunnlinje; `?varsel-test=nullstill` sletter den.
- Framsida: hver seksjon har et fast navn (`namn` på `Band`, `id` på `Hero`) som står i `docs/framside.md`.
  Brukeren viser til seksjoner med dette navnet. Ny seksjon: gi den navn, legg den i tabellen, og en
  kommentar med navnet over den i `index.astro`. Seksjoner uten innhold skal ikke vises.
- Kort i rutenettene på framsida lages med `framside/BentoKort.astro` (merke, tittel, tekst, lenke), redigert
  som lister (hjelparen `kortliste` i `keystatic.config.ts`, henta med `kortFraa()`) i «Framsida og nyhende» (`oppdagKort`, `forfattarskapKort`, `quizKort`, `omLagetKort`). I seksjonen `oppdag` er sidens h1
  «Per Sivle» i introkortet, så kortene der har h2 (`niva={2}`).
  Kortene har valgfrie engelske felt (`merkeEn`, `tittelEn`, `tekstEn`); `kortFraa(liste, 'en')` bruker dem, ellers
  den norske teksten med `lang="nn"`. Den engelske framsida viser seksjonen `oppdag` med `<OppdagSivle locale="en" />`.
- Seksjoner i full bredde lages med `Band.astro`. Bakgrunnen veksler automatisk mellom `--color-bg` og
  `--color-surface-alt` (stilguiden §6). Ikke sett bakgrunn på enkeltseksjoner for hånd.
- Sosiale media: lista «Sosiale media» i «Innstillingar» (plattformer i `src/lib/plattformer.ts`) styrer seksjonen
  `folg-oss` (`ProfilKort.astro`, logo frå `PlattformLogo.astro`) og lenkjene i bunnteksten. Dei opnar i ny fane (`NyFane.astro`). Berre vanlege lenkjer, aldri innebygde straumar eller
  plattformskript (informasjonskapslar, sporing og CSP).
- Deling og søkemotorer: `Base.astro` lager canonical, Open Graph og Twitter-kort. Delingsbilde er `image` (1200×630,
  artikler bruker hovedbildet), ellers månedens herobilde. Sider med `noindex` får ikke canonical og kommer ikke i `sitemap.xml`.
  Strukturert data (JSON-LD, `src/lib/jsonld.ts`): organisasjon og nettsted på framsida, `Article`, dikt/forteljing
  (`CreativeWork`) og `Book` (utgivelser). Bare felt fra innholdet, ingen opplysninger om Per Sivle utenfra.
- Deling (`Deling.astro`, `src/lib/deling.ts`): under biletet i artiklar, etter teksten i dikt og forteljingar. E-post og Facebook er vanlege lenkjer
  (verkar utan JavaScript), aldri skript eller teljarar frå plattformene. Delte adresser får `?utm_source=<kanal>` (`KANALAR`, òg brukt av besøksstatistikken; ikkje gje dei nye namn),
  aldri noko om den som deler. Canonical og `og:url` er utan merket. «Instagram» teiknar eit bilete (canvas, 4:5 og 9:16) i fargane til temaet i nettlesaren til den besøkande:
  berre tekst, aldri foto (fotokrediteringa er ikkje avklart), og ikkje for omsetjingar (avtalane gjeld nettstaden og prent).
- Søkeskjema i innhold bruker `SearchForm.astro`. Søket i toppmenyen er eget mønster i `Base.astro`.
- Logoen vises som maske fylt med `--color-text` (samme farge som teksten i toppmenyen), så den følger temaet.
- Knappen for fargetema viser et RGB-ikon (tre sirkler, `--icon-rgb-*`), uansett antall tema.
- Temavelgeren (`ThemeSwitcher.astro`) lagrer bare etter et aktivt valg, aldri standardverdier,
  og bare i nøkkelen `sivle-tema`. Ingen informasjonskapsler. Den eneste andre nøkkelen er `sivle-sett`
  (bjella), og `sivle-admin` i `sessionStorage` (innlogging på `/admin/`). Ny lagring skal også inn i tabellen på `/informasjonskapslar/`.

## Bilder

- Bilder som skal optimaliseres (alt som vises på sidene) ligger i `src/assets/`, aldri i `public/`.
  Vis dem med `<Image>` fra `astro:assets`, så Astro lager WebP i flere bredder.
- `public/` brukes bare til filer som må ha fast adresse og ikke skal behandles (favicon o.l.).
- Biletgalleri: samlinga «Biletgalleri» (`bilete`, filer i `src/assets/bilete/`) har ett bilde per oppføring med
  alternativ tekst (skal fylles ut; byggeloggen lister bilder uten), engelsk alt-tekst, «Foto: …», kilde og lisens. Nytt innhold skal peke på galleriet
  (`fields.relationship({ collection: 'bilete' })` + valgfritt felt som overstyrer alt-teksten) i stedet for eget
  bildefelt. Vis med `Galleribilete.astro` (`slug` eller `bilete` fra `getBilete()` i `src/lib/content.ts`), som
  skriver «Foto: …» likt overalt. Tving ikke `format`: på Netlify velger Image CDN AVIF/WebP (adapterens `imageCDN`
  er på), så bildene lages ved visning og ikke ved bygging. Lagre nettutgaver (ca. 3200 px), ikke kameraoriginaler.
  Alle bildefelt i innholdet peker på galleriet (hjelperne `galleriBilete()` og `altOverstyring()` i
  `keystatic.config.ts`): `hovudbilete` på artikler (`artikkelbilete()`), `bilete` + `alt` på herobilete, minnesmerke,
  arrangement og opplegg, `bilete` + `bileteAlt` på omtalar. Hentefunksjonene i `content.ts` gir `galleri` (bilde,
  alt, foto). Blokkene «Bilete frå galleriet», «Tekst med bilete» og «Album» peker på galleriet; editorens innebygde
  bilde er slått av. Velgeren er et eget felt (`galleriBileteFelt` i `src/components/keystatic/BileteVeljar.tsx`, lagrer
  slug som `fields.relationship`): miniatyrer, søk i namn/slug/fil/alt/foto og filteret «Berre bilete utan alternativ
  tekst». Oversikten kommer fra `/bilete-indeks.json` (`src/pages/bilete-indeks.json.ts`), som lages ved bygging: nye bilder
  vises i velgeren etter neste bygging (slug kan skrives inn for hånd til da). Ikke endre slug etter bruk.
  Bildeblokkene viser bildene i editoren (`ContentView`, `BlokkVisning.tsx`), og album-elementene har bildets namn.
  Arbeidsliste for redaktørene: `/redaksjon/bilete/` (`src/pages/redaksjon/bilete.astro`, `noindex`, ikke i menyen):
  hva som mangler per bilde (alt, foto, engelsk alt, kilde/lisens), hvor mange innholdsfiler som bruker det, og lenke til Keystatic.
- Nytt datofelt i Keystatic: bruk `datoFelt()` (`src/components/keystatic/DatoFelt.tsx`, viser dd.mm.åååå), aldri `fields.date`.
- Nytt bildefelt: bruk `galleriBilete()`, aldri `fields.image` (unntatt `fil` i galleriet).
- Fjern EXIF/GPS fra fotografier før de legges i repoet.
- Logoen vises via `?url`-import i `Base.astro`, ikke som innebygd SVG, siden filen er stor.
- Bilder i brødtekst går via galleriet (blokkene over). Ny blokk: legg den i `src/lib/blokker.ts`,
  lag en komponent i `src/components/blokker/`, koble den i `Markdoc.astro` og vis den på stilguiden.
- Hero på forsiden lages med `Hero.astro`. På framsida vises bare bildet; introen om Per Sivle (tittel, ingress,
  søk) ligger i et eget `Band` rett under. Glaskortet brukes bare når `Hero` får innhold.
- Herobildene kommer fra Supabase (tabellen `images`, mappe `hero`), hentet ved bygging, aldri i nettleseren. Uten nøkkel, eller hvis
  lesingen feiler, brukes hele samlingen `herobilete` i Keystatic, som peker på galleriet. Aldri en blanding (`getHerobileta`). `focus_x`/`focus_y` (prosent fra venstre og toppen) sier hvor motivet er, så det ikke beskjæres bort på mobil. Bildene veksler hvert 30. sekund
  (`VEKSLING_SEKUND` i `Hero.astro`, `src/scripts/hero.ts`): gammel tekst toner ut før bildet byttes, og ny tekst toner inn etterpå (raskere med pilene), med piler for å bla, knapp for å stoppe (WCAG 2.2.2, skal alltid finnes) og knapp for
  å skjule sitatet. Knappene skal være små og diskrete (32 px sirkel, 44 px trykkflate). På mobil (under 34rem) er skildring og knapper midtstilt, med knappene nederst. Heroen er så høy at et helt 16:9-bilde vises på store skjermer, men aldri høyere enn vinduet under toppmenyen. Neste bilde lastes først når det skal vises. Språkbytte beholder bildet: `hero.ts` legger `#bilete=<slug>` på flagget, og to små inline-skript i `Hero.astro` viser det med en gang (ingenting lagres). Bilder uten måneder er med hele året, bilder med måneder bare i dem og da først;
  ellers er standardbildet først (`getHerobileta`). Første bilde er også delingsbilde. Skildring (`stad`) og kreditering
  («© Navn, attgjeve med løyve» / «© Name, used with permission», eller «Foto: Navn» når `kreditering` er `foto`) vises nederst til høyre uten glass eller ramme, med en myk skygge bare bak teksten (`--hero-caption-flate`, aldri på tvers av hele bildet), i samme kvite farge og skygge som «Tekst på biletet» (`--hero-vers-farge`, `--hero-vers-skugge`; avvik fra stilguidens «caption pill», brukerens valg), med eget `lang` og
  engelsk utgave i `stadEn`. Feltet `lokasjon` peker på «Minnesmerke og stader»: skildringen (og kortet i seksjonen `stader`) lenker til `/minnesmerke/<slug>/`
  bare når det finnes en «Side» med den adressen (`staderMedSide` i `content.ts`). Testmåned: `HERO_MANAD=3` lokalt, eller workflowen «Planlagd bygging»
  med testmåned (se `DEPLOY.md`). Ikke oversett eller rett stad-tekster uten at brukeren har gitt teksten.
- «Tekst på biletet» (valgfritt felt per herobilde) vises stort og hvitt i Parisienne, midtstilt øverst på bildet (`--hero-vers-topp`) så motivet dekkes minst mulig, i samme størrelse for alle sitat, men mindre på mobil (1.5rem) enn på PC (brukerens valg), med
  skygge og en myk mørk flate bak (`--hero-vers-farge`, `--hero-vers-skugge`, `--hero-vers-flate`). Linjeskift fra editoren bevares. Engelsk framside bruker «Tekst på biletet på engelsk» (`tekstPaaBiletetEn`, valgfritt), ellers den norske. Teksten er bevisst
  utenfor fargepalettene, siden den alltid ligger på et foto. Teksten har parallakse: den henger igjen
  (glir nedover i bildet) når man ruller, og stopper like over toppen av stad-merket (høyden på merket er
  `--hero-caption-h`: to linjer, tre linjer under 34rem). Ren CSS (`animation-timeline: scroll()`), uten JavaScript. Den er bare på med mus eller styreflate
  (`hover: hover` og `pointer: fine`), ikke på mobil og nettbrett der adresselinja får teksten til å hoppe. Den er av ved «redusert
  bevegelse» og i nettlesere uten støtte. Avvik fra stilguiden §6 («no parallax»), etter ønske fra brukeren.

## Sikkerhet

- Ikke bruk `set:html`. Eneste unntak: `src/components/seo/JsonLd.astro` (strukturert data), der inndata er et objekt
  serialisert av `serialiser()` i `src/lib/jsonld.ts` med alle `<` escapet, aldri HTML. Markdoc-innhold tegnes av `Markdoc.astro`, som bare slipper gjennom kjente element
  og trygge lenker (http(s), mailto, tel, interne).
- Kontaktskjemaet (`Kontaktskjema.astro`, `/sivle-laget/kontakt/`, godkjent av brukeren) er vanlig HTML som Netlify Forms tar imot og sender til post@sivlelaget.no.
  Feltet `email` blir svaradresse. Endres feltene eller lagringen, må personvernteksten (`contact.privacy*` i `ui.ts`) endres i samme PR. Oppsett i `DEPLOY.md` §9.
- Ingen andre skjema som sender data, ingen innlogging og ingen tredjeparts skript (analyse, chat, widgets) uten godkjenning.
- Sikkerhetshoder ligger i `netlify.toml`. Ikke svekk dem. Content-Security-Policy lages ved bygging av
  `scripts/csp.mjs` (`dist/_headers`, hash for inline-skript), foreløpig i rapportmodus (se `DEPLOY.md`).
  Nye inline-skript får hash automatisk; eksterne domener (skript, bilder, iframe) krever endring i policyen.
- `/admin/`: tilgangen håndheves i Supabase (RLS og `private.niva()`), aldri bare i nettsiden. Ny tabell skal ha RLS. Repoet er offentlig:
  legg aldri noe fortrolig i `status.json.ts` eller i Git. Tekst fra databasen settes inn som tekst, aldri som HTML.
  Roller er rader i `admin_roller`; én person kan ha flere.
- Besøksstatistikken lagrer bare summer (dag, side, kanal, nettstedet leseren kom fra). Aldri IP-adresse, nettleser, klokkeslett eller `fbclid`.
  Endres det som lagres, må `/informasjonskapslar/` endres i samme PR.
- Pakkeoppdateringer kommer som Dependabot-PR og flettes bare når «Verifiser» er grønn.

## Språk

- Grensesnittet er på **nynorsk**. Tekster i anførselstegn i stilguiden brukes ordrett.
- **Kodekommentarer skrives på engelsk** (brukerens valg). Grensesnittekster, Keystatic-etiketter,
  innhold og meldinger i byggeloggen er fortsatt på nynorsk. Navn på variabler og komponenter beholdes.
- Innhold finnes på nynorsk, bokmål og eldre skrivemåter. Feltet `language` styrer `lang`-attributtet.
- Brukerens nynorsknorm: «ynskje/ynskjer», ikke «ønskje/ønskjer».
- Ikke moderniser stavemåten i Sivles tekster. Eldre former er tilsiktet.
- Engelsk versjon (stilguiden §10): rammeverket finnes. Grensesnittekster ligger i `src/i18n/ui.ts` (nn/en);
  bruk `t(locale, nøkkel)` i stedet for faste tekster i komponenter som vises på begge språk. Engelske sider
  ligger under `/en/` med samme adresse som den norske (`/en/dikt/` osv.). Menyetiketter på engelsk står i
  `site.config.ts` (`en`). Sider uten engelsk innhold viser en melding og lenke til den norske siden.
  Engelske tekster utenom stilguidens ordliste er forslag og skal leses gjennom før lansering.

## Kjente begrensninger

- Pagefind matcher regelmessige bøyningsformer, men ikke uregelmessige (mellomtittel/mellomtitler)
  eller ulike ord i nb/nn (bilde/bilete).
- Keystatic viser årstall med tusenskille i skjemaet. Verdien lagres riktig.
- RSS er ikke bygget.
- Redigering i produksjon (Keystatic Cloud) er beskrevet i `DEPLOY.md`.
- Video-blokk er ikke bygget (krever avgjørelse om innebygging fra YouTube/Vimeo, personvern og sikkerhetshoder).
- Engelsk innhold, engelsk søkeindeks (søket går til norske treff) og engelske adresser (`/en/cookies` o.l.).
- Fra stilguiden er ikke bygget ennå: egne sider bak menylenkene (de fleste er midlertidige), lydopplesing og «Ny smakebit»-knappen i `forfattarskap`, «Bilete for [månad]»
  og lenke til minnesmerke i heroen, fade-up-animasjon. Eksempelinnhold i sitat, minnesmerke, arrangement
  og opplegg er merket EKSEMPELTEKST og skal erstattes av redaktørene.
