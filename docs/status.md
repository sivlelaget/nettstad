# Status og åpne avgjørelser

Kort oversikt for den som tar opp arbeidet i en ny økt (menneske eller AI). Les denne etter `CLAUDE.md`.
Oppdater fila når en avgjørelse tas eller et punkt blir ferdig, i samme PR som endringen.
Detaljert sjekkliste før lansering: `docs/lansering.md`.

Sist oppdatert: 2. januar 2027.

## Der vi står

- Repoet er flyttet fra `fgaltung/testsiteai` til `sivlelaget/nettstad` (offentlig, eid av organisasjonen
  `sivlelaget`). Netlify og Keystatic Cloud er koblet til det nye repoet; deploy preview virker på PR-er.
- Netlify-prosjektet heter `sivlelaget` (https://sivlelaget.netlify.app, omdøpt desember 2026; den gamle adressen gir 404).
- Roterende hero på framsida (avgjort 29.12.2026): bildene i «Herobilete» byttes hvert 30. sekund (teksten toner ut før bildet byttes), med knapper for å stoppe
  vekslingen og for å skjule sitatet. Kreditering: «© Navn, attgjeve med løyve» / «© Name, used with permission».
  Herobildene er koblet til et sted i «Minnesmerke og stader» (`lokasjon`, begge til `sivlesteinen-stalheim`); lenken vises når stedet har egen side.
  Herobildene hentes fra Supabase (tabellen `images`, bucket `public-media`) **ved bygging** når
  `SUPABASE_PUBLISHABLE_KEY` er satt i Netlify (`DEPLOY.md` §5). Ellers, eller hvis lesingen feiler, brukes bildene i Keystatic.
  Tretten bilder er registrert i Supabase (30.12.2026). Det gamle Nærøydalen-bildet er tatt ut av heroen; reserven i Keystatic er
  bare Sivlesteinen. Bildene vises på nettstedet, og språkbytte beholder bildet man ser på. Mangler: større fil av statuen i Drammen (1152 px).
- Framsida viser alle seksjoner fra stilguiden. `folg-oss` har adresser og plattformlogoer (31.12.2026, `PlattformLogo.astro`), og lenkjene opnar i ny fane, òg i bunnteksten. «Vekas sitat» lenkjer til teksten det er henta frå (feltet «Teksten sitatet er henta frå»), har 52 sitat (20 valde av brukaren 31.12.2026 og 30 til 1.1.2027) og held fram gjennom lista over nyttår, med valfrie månader eller fast dag per sitat. `quiz` er vist igjen med plassholdere (30.12.2026),
  så brukeren kan bestemme innholdet. Den må få innhold eller skjules før lansering. Rekkefølge og navn: `docs/framside.md`.
- Tidslinje (2.1.2027): samlinga «Tidslinje» i Keystatic, 68 hendingar fra brukerens fil `per_sivle_tidslinje_v3.json` (84 rader: doble slått sammen, museer uten årstall utelatt,
  «Mor si grav» 2007 lagt til). 60 vises, 15 av dem på framsida. Åtte er skjult til de er avklart (se `merknad`, «MÅ AVKLARAST»): diktet i Vossingen 1872, landbruksskulen 1875,
  «Thord Folesson» 1884/1885, avhaldslandsmøtet 1897, varden på Nordhue, NRK-filmen «Eit liv i strid», «Sivle-songbok» 2011 og «Shelley» 2016. Dagen for «Dan fyrste Songen» (21. eller 24. november 1877) er òg open.
  Dataene i brukerens HTML-fil (`sivle_tidslinje.html`) er ikke brukt: de strider mot SNL (andre foreldre, annen ektefelle, bøker som ikke finnes). Nynorsken skal korrekturleses av brukeren.
- Seksjonen `aktuelt` (avgjort 30.12.2026): én stor og tre små artikler i stedet for artikkel + aktivitet, inntil to festet i «Framsida og nyhende»
  (`festaArtiklar`, med valgfri sluttdato), lenken går til `/artiklar/`. Aktiviteter vises bare i kalenderen til høyre (inntil fem).
  «Neste i kalenderen» lenker til `/aktuelt/kalender/` (1.1.2027), som er gruppert per år og måned og også ligger under «Sivle-laget» i toppmenyen.
- Under hver artikkel vises de fem nyeste andre artiklene og et kort til alle artikler (`FleireArtiklar.astro`, 31.12.2026).
- Utseende-revisjon etter Hallmark (13. desember 2026, rapport i prosjektfilene `audit/hallmark-2026-12-13.md`):
  pil på «meir»-lenkjer, lesesider sentrert, hovudbilete i artiklar avgrensa i høgd, «Opphavleg adresse» fjerna,
  «Ikkje kontrollert mot kjelde» vises ikkje lenger for lesarar, færre midtprikkar (kalender, bunntekst).
  Åpne forslag fra rapporten: færre kort og eyebrows på framsida, ny rekkefølge så h1 kommer høyere.
- De fleste menylenker går til midlertidige sider (EKSEMPELTEKST).
- Digitalt bibliotek (`/dikt/`, desember 2026): A–Å med hopp til forbokstav, temasider og «Første verselinje»,
  erstatter `/Per_Sivle/Bibliotek/`. Tema redigeres i Keystatic (samlinga «Tema» + feltet «Tema» på hver tekst).
  Det gamle nettstedet hadde temanavn, men ingen koblinger: koblingene som ligger inne er forslag ut fra titler
  og må gås gjennom av redaktørene. Temaene «Natur», «Skaldedikt», «Danmarks-visene» og
  «Tryggleik & Beredskap» er tomme og vises ikke før de får tekster.
- Forfattarfilter i Digitalt bibliotek (1.1.2027): biblioteket opnar på Per Sivle, med val for andre forfattarar før «Tema».
  Forfattarane ligg i samlinga «Forfattarar» i Keystatic (Per Sivle, Wenche Sivle, Anders Hovden). Dei fire hyllestdikta i «Omtalar og minneord» er med
  (Hovden med eige val, Skaatan og Tyssen under «Andre forfattarar»). Wenche Sivle vert synleg når den fyrste teksten hennar er lagd inn.
  «Blaaskrinet» (1898) av Wenche Sivle er lagd inn 1.1.2027: seks tekstar (tema «Barn»), lesne mot den skanna boka, og ei utgjeving med boka som PDF (feltet «Boka som PDF»).
  Ho døydde 21.10.1932 (Store norske leksikon), så vernetida gjekk ut med 2002. Teiknaren av omslaget er ikkje namngjeven i boka.
  «10-Aars Beretning for Drammens Kvindesagsforening 1896—1906» (1906) er lagd inn 1.1.2027 som sakprosa, lesen mot skanninga, med PDF, omslag og tre bilete. To rettingar mot trykket:
  «men ikke mindst» og «Lagerløffs». Trykkfeila i originalen står. Omslaget er truleg signert Marie Hauge (død 1931); fotografane er ukjende.
  «en vakker Sang» (s. 11) er lenkja til «Til Norges Kvinder» etter ynske frå brukaren. Beretninga nemner ikkje tittelen; koplinga byggjer på artikkelen «Medan far kjem heim til jul».
  Tekstar kan no ha blokka «Bilete frå galleriet» (`tekstblokker`), og utgjevingar har feltet «Omslag».
- Forfatterskapet er importert (9.12.2026): 176 dikt og forteljingar fra det gamle nettstedet
  (`scripts/importer-tekster.mjs`), med «Forfattar» (Per Sivle), «Gammal adresse» og «Innleiing».
  Teksten er Markdoc, så feit og kursiv bevares (avgjort av brukeren). Seks omsetjingar (engelsk, tysk,
  kinesisk) har «Omsett av» og «Originalen» (lenkje begge vegar) og er ikkje med i rotasjonen på framsida.
  Dei fire engelske er av Finn Tømmerberg; Sivle-laget har skriftleg avtale om å publisere dei på nett og på prent (2.1.2027).
  Omsetjar for den tyske og den kinesiske er ukjend, og løyve for den kinesiske er ikkje avklart. «Det uekte femte verset» er lagt inn 1.1.2027 som side (`/per-sivle/det-uekte-femte-verset/`, uten dato), og «Den fyrste songen» lenkjer til alle utgåvene.
- Artiklane er importerte (9.12.2026): 48 nyhendeartiklar frå det gamle nettstaden med bilete
  (`scripts/importer-artiklar.mjs`), med opphavleg publiseringsdato og «Gammal adresse». Gamle adresser
  (`/informasjon/nyheter/vis/?…&ID=<id>`) vert vidaresende via `/artiklar/gammal/<id>` (`scripts/redirects.mjs`).
  Språkform er gjetta, ingress og alternativ tekst manglar, bilete er krympte til maks 2400 px og strippa for EXIF/GPS.
  Biletet i «Påskekrim frå virkeligheten» mangla i eksporten.
  31.12.2026: tre nye artiklar kopierte over (ID 66549, 66617, 66639), no 51. Artiklar som vert lagde ut på den gamle nettstaden etter dette, må kopierast for hand.
  Dei sju siste tekstane i det gamle biblioteket er importerte 31.12.2026 («En digters drøm», «Han Kolbein Hausa», «Præsident Kruger»,
  «Rypen med det røde Baand», «Slumpelukko», «Til Norges Kvinder», «Vetle-Raurn»), no 190 tekstar i alt med omsetjingar. Dei manglar tema og korrektur.
  31.12.2026: seks bøker importerte (`scripts/importer-boker.mjs`): 26 forteljingar, romanen «Streik» (éi side med innhaldsliste) og
  foredraget «Nationalt Selvmord», no 221 tekstar. Kvar er kopla til utgjevinga med sidetal. Tekstane er ikkje ferdig korrekturlesne og manglar tema.
  Dei seks forteljingane i «Blandet Selskab» er lagde inn 1.1.2027 etter gjennomgang av brukaren, no 233 tekstar, og deretter lesne side for side
  mot skanninga hjå Nasjonalbiblioteket (ord, hermeteikn, tankestrekar, kursiv og avsnitt). Fire stader i «Den trettende» (s. 36) står som
  «[uklart ord]»/«[uklart tal]», fordi skanninga er skadd; dei må lesast i ei trykt bok. Opplagde setjefeil i boka er retta (t.d. «knnde», «eneske»).
  `verified` er av til andre har dobbeltsjekka. Året er 1891 (avgjort 31.12.2026); boka hjå Nasjonalbiblioteket er ei seinare utgåve.
  Dei seks andre bøkene er samanlikna med skanningane hjå Nasjonalbiblioteket 1.1.2027 («Vossa-Stubba», «Nye Vossa-Stubbar», «Sivle-Stubbar I»,
  «Nationalt Selvmord» og «Folk og Fæ» side for side). «Streik» er samanlikna ord for ord med OCR-teksten, men berre 18 sider er sedde på, så kursiv kan mangle der.
  Opplagde setjefeil er retta; resten står som i boka. Ingen tekst er merkt `verified`. Stader som korrekturlesarane bør sjå på, står i korrekturlista (Claude Doc).
  «Præsident Kruger» er fjerna 1.1.2027 (same ordlyd som «Præsident Krüger»), med vidaresending. Teksten låg på den gamle sida «Ingegerd»; eit eige dikt med den tittelen er ikkje funne.
  Skal ikkje lenkjast saman (avgjort 1.1.2027): «Erla liti» / «Olav og Erla liti», «Her spirer i Norge» / «Vi vil os et Land».
  «1889» er fyrste versjonen av «Heis os et rødt», og dei to er lenkja saman (avgjort 2.1.2027).
  Diktet «Vinter» heiter no «Vinteren» (avgjort 2.1.2027, adressa er vidaresend) og høyrer til «Lause dikt».
  «Gut» (2. opplaget, 1897) er lagd inn 2.1.2027: fem forteljingar på riksmål, lesne side for side mot skanninga og kopla til dei same forteljingane i «Sogor».
  Opplagde setjefeil er retta, og fleire tankestrekar på rad er korta ned. Ikkje merkte `verified`.
  Ikkje importert: forordet til «Vossa-Stubba» og bokutgåvene av fem tekstar med same ordlyd eller små skilnader.
  Originaltekstane er hovudsaka (avgjort 31.12.2026): «Tobaks-Svult», «Ei feit Steik» og «Erling skakke og Sverre Konung» er lagde til ved sida av
  dei gamle utgåvene, som er merkte «Modernisert språk» (dei to fyrste) og «Ufullstendig» (Erling Skakke manglar ei strofe).
- Toppmenyen (desember 2026): søkepanel bak forstørrelsesglass, bjelle med «nytt siden sist», mindre
  «Bli medlem» og større logo. Sidefanen på heroen er fjernet; bjella har tatt over innholdet.
- Bjella (avgjort 9.12.2026): grunnlinje når bjella åpnes første gang (ikke ved første besøk, som ville
  krevd samtykkebanner); teller bare nye etter grunnlinjen, maks «25+»; prikk for uleste.
  Endret 1.1.2027: ingen telling før første åpning (erstatter «artikler fra de siste 14 dagene»). Etterpå teller alt nytt,
  også omtalar, Månadens dikt og Vekas sitat, og en sak er kvittert ut når den besøkende har sett på den, uansett vei dit.
  Telling starter når bjella åpnes første gang (avgjort 1.1.2027); forklaring ved mus over på alle ikonknappene i toppmenyen.
- Stad-merket nederst til høyre på herobildet er glass (9.12.2026).
- Parallaksen på herobildet (avgjort 9.12.2026): teksten stopper like over toppen av stad-merket.
- Ikonrekkefølge i toppmenyen: bjelle, søk, lys/mørk, ett flagg (det andre språket), fargetema, «Bli medlem».
- Kodegjennomgang er gjort (desember 2026): felles komponenter, temaliste i `src/lib/tema.ts`,
  kodekommentarer på engelsk.
- Content-Security-Policy kjører i **rapportmodus** (`scripts/csp.mjs`). Prøveperioden pågår.
- Redigeringsmiljø (avgjort 13.12.2026): vi blir på Keystatic og forbedrer redigeringen (bildevelger med miniatyrer
  og søk, bilder synlige i blokkene, oversikt over bilder uten alt-tekst). Sanity er alternativet hvis en redaktørtest
  viser at det ikke holder; Cloudinary vurderes ved ca. 800 bilder. Lansering kan vente til redigeringen fungerer.
  Steg 1 (bildevelger med miniatyrer, søk og filter for manglende alt-tekst) steg 2 (bildeblokkene viser
  bildene i editoren) og steg 3 (arbeidsliste `/redaksjon/bilete/`) er gjort.
- Teksteditor (1.1.2027): alle felt med løpende tekst bruker samme editor (`rikTekst()`): overskrift og to undertitler (Heading 2–4),
  feit, kursiv, understreking, tekstfarge, midtstilt/høgrestilt og lenkjer. Artikler, sider, omtalar og dikt fikk de samme knappene.
  Samlinga «Aktivitetar» heter nå «Kalender» i Keystatic, og adressa og mappa er endra frå `arrangement` til `kalender`. Ikke bygget: søkbar sidevelger for lenkjer (adressen skrives inn).
- Datoer i Keystatic (1.1.2027, brukerens valg): dd.mm.åååå i alle datofelt og i listene, uansett språk i nettleseren. Filene lagrer fortsatt ÅÅÅÅ-MM-DD.
- Nynorske adresser (1.1.2027, brukerens valg): `/artiklar/`, `/utgjevingar/` og `/filer/utgjevingar/` med 301 fra de gamle (`OMDOYPTE` i `scripts/redirects.mjs`).
  Samlingene i Keystatic og mappene i `src/content/` heter fortsatt `artikler` og `utgivelser`. «Nyhende», ikke «nyheiter» («nyheitsbrev» beholdes).
  «Per Sivle på 2 minutt» og merknadene på utgjevingane er oversatt til nynorsk; venter på korrektur fra brukeren.
- Utgjevingar (1. og 2.1.2027, brukerens valg): `/utgjevingar/` er gruppert per forfattar i grupper som kan foldes sammen, med «Lenkje til kjelde» (nb.no) for
  alle bøker der brukeren har gitt adressen (mangler: «Digte» 1879 og de to av Wenche Sivle, som har PDF). Innhold og rekkefølge er koblet etter brukerens lister.
  Posthume utgivelser har egen gruppe (første: «Skrifter 1», 1909, bare avdelingen «Lause Dikt»); flere kommer, også biografier («Om Per Sivle»).
  «Lause dikt (1877 - 1904)» er nettstedets egen samling. Dikt fra minnebøker o.l. skal bekreftes før de legges inn.
  Mangler: innholdet i «Digte». Navn på forfatter vises alltid, med «Namn på prent» når det var et annet («Simon de Vita», «S.»);
  brukeren finner ut hvilke dikt som var signert P.S. Omsetjinger har flagg og språknavn (2.1.2027).
  «Fædrelandssang» er fra «Dikt i samling» (1978), s. 239–241; «yngste Gast.» står med punktum der, trolig trykkfeil for komma.
  «Dikt i samling» er lagt inn med innhold (157 dikt, alle i biblioteket). De 11 ekstra diktene i «Lause dikt» står ikke i den.
  Toppmenyen «Bibliotek» heter nå «Arkiv»; adressene er uendret. «Den fyrste songen» finnes på ukrainsk (Oksana Smerek, løyve er gitt).
- Kalender (1.1.2027): feltet «Publiser frå» skjuler en oppføring til datoen, som for artikler.
- Kalender (1.1.2027): valget «Kvart år på same vekedag i månaden» finner riktig dato for farsdag og morsdag hvert år.
- Biletgalleri (avgjort 12.12.2026): samlinga «Biletgalleri» i Keystatic (`bilete`), ikke Cloudinary eller Git LFS.
  Ett bilde = én oppføring med alternativ tekst, «Foto: …», kilde og lisens; innhold peker på bildet og kan
  overstyre alt-teksten. I repoet ligger en nettutgave (ca. 3200 px, JPEG), originalene i brukerens eget arkiv.
  Netlify Image CDN lager størrelser og AVIF/WebP ved visning, ikke ved bygging. Trinn 1 (samling, komponent
  `Galleribilete.astro`, stilguiden) er gjort. Trinn 2 og 3 (12.12.2026): 84 bildebruk i 48 artikler/sider er flyttet
  til 80 galleri-oppføringer (4 like filer slått sammen, 19 foto-PNG gjort om til JPEG, 45 MB → 24 MB), og blokkene
  peker på galleriet. Alle 80 mangler alt-tekst og «Foto» (byggeloggen lister dem).
  Trinn 4 (12.12.2026): alle bildefelt (herobilete, omtalar, minnesmerke, arrangement, opplegg, artikler) peker på
  galleriet; gamle felt og editorens innebygde bilde er fjernet. 
- Deling (2.1.2027, ønsket av brukeren): artikler, dikt og forteljinger har knapper for e-post, Facebook, Instagram og kopiering av lenke (`Deling.astro`).
  Delte lenker er merket med kanal (`utm_source`) til besøksstatistikken. Instagram: ferdig bilde til innlegg eller story, siden Instagram ikke har delingslenke for nettsteder.
  Ikke testet ennå: forhåndsvisning på Facebook (nettstedet er passordbeskyttet) og deling av bildet fra en ekte telefon. «Omtalar og minneord» har ikke deling (løyve mangler for flere tekster).
- Mål: nettstedet klart til offentliggjøring tidlig i januar 2027, på `www.sivlelaget.no`.

## Åpne avgjørelser (brukeren bestemmer)

| Tema | Alternativer | Merknad |
|---|---|---|
| Besøksstatistikk | Netlify Analytics (serverlogger, ingen tid på side) · Umami/Plausible (tid på side, ferdig dashbord, skript må godkjennes) · egen teller med eget dashbord (nytt JS-unntak) | Google Analytics er frarådet: informasjonskapsler krever samtykke etter ekomloven 2025 |
| Nyhetsbrev | Brevo, via påmeldingsside hos Brevo (ingen skjema på nettstedet) | Krever databehandleravtale og dobbel bekreftelse |
| Beskyttelse av `main` | Kan nå settes opp gratis (repoet er offentlig) | Anbefalt: krav om PR og grønn «Verifiser» |
| Hurtigsøk i søkepanelet | Brukerens eksempler (nå) · de mest brukte søkene fra Google Search Console | Krever tilgang til Search Console |
| Chatbot over forfatterskapet | Senere, når forfatterskapet er importert og kontrollert | Krever serverfunksjon og språkmodell; bryter med «null JS» og «ingen tredjepart» |

## Detaljar som må avklarast

Éi felles liste (oppdatert 2.1.2027). Delinga i før og etter lansering er eit framlegg som brukaren ikkje har stadfesta.
Ta bort eit punkt når det er avgjort. Tekniske punkt og domenebytet står i `docs/lansering.md`.

### Før lansering

| Punkt | Kva som manglar | Kven |
|---|---|---|
| Plassholdarar på framsida | Innhald til `tidslinje` og `quiz`, minnesmerke og opplegg for skular, eller skjule seksjonane | Brukaren |
| Eksempelinnhald | Slette `eksempel-planlagd-artikkel`, `eksempelfortelling` og dei tre eksempelopplegga | Utviklar, etter klarsignal |
| Personvern, Vilkår, Tilgjenge, Opphavsrett, Kontakt, Bli medlem, Styret | Ekte tekst; sidene er mellombelse no | Brukaren |
| Andre tomme menylenkjer | Innhald, eller ta dei ut av menyen til dei er klare | Brukaren |
| «Liv og virke» og presentasjonane i «Omtalar og minneord» | Tekst til 15 kapittel og forfattarpresentasjonar, eller skjule plassholdarane | Brukaren |
| Rettar til nyare omtalar | Løyve for Hauge, Sørebø, Fidjestøl og Theil | Brukaren |
| Omsetjingane til kinesisk og tysk | Omsetjar og løyve er ukjende; kan skjulast til det er avklart | Brukaren |
| «Det uekte femte verset» | Løyve for sitata frå Dag og Tid (2017) | Brukaren |
| «Torvslaget i Drammen» | Står som Per Sivle, men er nr. 36 i J. P. Dahl, «En ring lyriske digte» (1885), s. 60. Trykket frå 1881 er signert «S.» | Må sjekkast nærare (brukaren 2.1.2027); inga endring på nettstaden no |
| «Aanden i Drammen» | Omstridd: Syn og segn 1922 seier Sivle, Fremtiden 16.5.1923 (s. 2) seier bokhaldar Martinius Olsen. | Må sjekkast nærare (brukaren 2.1.2027); inga endring på nettstaden no |
| Tidslinja (PR 115) | Korrektur av dei nynorske tekstane | Brukaren |
| «Per Sivle på 2 minutt» | Korrektur av den nynorske teksten | Brukaren |
| Engelske tekstar på framsida | Korrektur; dei er framlegg | Brukaren |
| Nye artiklar på den gamle nettstaden | Samanlikne listene rett før domenebytet | Utviklar |
| Gamle adresser | Liste frå Styreweb og Google Search Console, og test av vidaresendingane | Brukaren, så utviklar |
| Redigering i Keystatic Cloud | Prøve biletveljar, tekstfelt, datofelt og «Omslag» i produksjon | Brukaren |

### Kan vente til etter lansering

| Punkt | Kva som manglar |
|---|---|
| Kjelder til dei andre ekstra dikta i «Lause dikt» | Prenta kjelder er funne for ni av elleve (ikkje i «Dikt i samling»); skal leggjast inn på tekstane. Skrivemåten i «Til Norges Kvinder», «Velkomsthilsen» og «I Bergen – I Drammen» avvik frå prenta |
| Tidslinja: uavklarte hendingar (dei åtte fyrste er skjulte på nettstaden) | 1) Fyrste prenta dikt: Vossingen 1872 (Norsk biografisk leksikon) eller «Den fyrste songen» 1877 (Vossestrand Sogelag). 2) Landbruksskulen i Sandnes 1875: berre ein blogg som kjelde. 3) «Thord Folesson»: ferdig i København 1884 eller send heim 1885. 4) Fråhaldsmøtet på Elverum 1897: berre ein blogg som kjelde. 5) Året for Sivle-varden på Nordhue (berre «før 1936»). 6) Sendeår for «Per Sivle – eit liv i strid» på NRK (2007 er ikkje stadfesta). 7) «Sivle-songbok» 2011 er ikkje stadfesta. 8) Filmen «Shelley» 2016: kva tekst av Sivle? 9) «Dan fyrste Songen» i Fedraheimen: 21. eller 24. november 1877 (viser «november 1877») |
| «Til Norges Kvinder», framføringa i 1902 | Kjelde for at Sivle sjølv framførte diktet på festen i Drammen 17.5.1902 (artikkelen «Medan far kjem heim til jul», setninga står som ho er). Det er mogleg: festen var kl. 12 (Buskeruds Blad 17.5.1902, s. 3), og Sivle stod på programmet i Bondeungdomslaget i Kristiania kl. 6 same dag (Dagbladet 15.5.1902, s. 3). Beretninga frå 1906 seier berre at han skreiv songen |
| «Arbeideren i Drammen» og «November-Marsch» | Står i Syn og segn 1922 (s. 168–172) som songar av Sivle («Per Poor», 1882), men manglar i biblioteket |
| «1889» | 14 linjer er ikkje kontrollerte; Kristianiaposten 3.1.1889 kan avgjere |
| «Digte» (1879) | Innhaldsliste og lenkje til kjelde |
| «Skrifter 1» (1909) | Resten av innhaldet; berre «Lause Dikt» er lagd inn |
| Signaturar | Kva dikt som var signerte P.S. (òg «P. P.» / «Per Poor» er funne) |
| «Blandet Selskab», «Den trettende» s. 36 | Fire stader er uleselege i skanninga; treng ei trykt bok |
| Korrektur av tekstane | Ingen av tekstane er merkte `verified`, heller ikkje «Gut»; «Streik» kan mangle kursiv |
| Tema | Koplingane er framlegg, og mange tekstar manglar tema |
| Artiklar | Språkform og ingress |
| Bilete | 80 av 91 manglar alternativ tekst, og mange manglar fotograf (`/redaksjon/bilete/`). Alternativ tekst på framsida og dei nyaste artiklane bør kome før lansering |
| Statuen i Drammen | Større biletfil til heroen (no 1152 px) |
| Stadsider | Eigne sider for minnesmerka, så skildringa i heroen får lenkje |
| Hurtigsøk | Byte til dei mest brukte søka når Search Console har tal |

## Neste tekniske steg (i anbefalt rekkefølge)

0. Kontroll av importerte artiklar (redaktørene): språkform, ingress og alternativ tekst på bilete. Videoar
   (Vimeo/YouTube) står som vanlege lenkjer til video-blokka er avgjord.

1. Kontroll av importerte tekster (redaktørene): språkform er gjettet, strofeskille i Flaggsong,
   «Ivar Aasen (daa han døyde)» og «Eg har ei visa, eg» er rekonstruert, og innleiinga på «Den fyrste songen»
   viser til sider som ikke er importert. Alle står som «Ikkje kontrollert».
2. Teste videresendingene (`scripts/redirects.mjs`, 182 gamle adresser fra importen) mot listen over gamle URL-er
   fra Styreweb og Google Search Console. Gamle adresser som ikke er tekster eller artikler (forside, om laget o.l.)
   må legges til for hånd, for eksempel i `netlify.toml`.
3. Ekte sider for resten av menylenkene (Bli medlem, Kontakt, Personvern o.l.). Om laget, Vedtekter, «Per Sivle på 2 minutt»
   og Liv og virke er laget fra det gamle nettstedet. Kapitlene i Liv og virke er EKSEMPELTEKST til teksten kommer.
   Omtalar og minneord: 12 tekster importert; presentasjon og bilde av forfatterne mangler (EKSEMPELTEKST), unntatt
   Einar Skaatan. «Den spontane begravelsestalen» (Hovden) og «Etterskrift» (Fyrde) hadde ingen tekst på det gamle nettstedet.
   Rettighetene til nyere tekster (Hauge, Sørebø, Fidjestøl, Theil) bør bekreftes før lansering.
4. Biletgalleri, trinn 5 (redaktørene): fyll inn alt-tekst, «Foto» og beskrivende namn for de 84 bildene i galleriet.
   Arbeidslista `/redaksjon/bilete/` viser hva som mangler, mest brukte først.
   Herobildet (800×450) trenger en større kildefil.
5. Avslutte CSP-prøveperioden: `MODE = 'enforce'` i `scripts/csp.mjs`, med eventuelle unntak for Keystatic-admin.
5. Gjenstående `npm audit`-funn (tar, glob, minimatch) ligger i byggeverktøyet til `@astrojs/netlify` og når ikke
   besøkende. `npm audit fix` er kjørt (desember 2026); resten krever `--force`, som nedgraderer adapteren til 6.x.
   Vent på oppdatering fra Netlify (Dependabot).

## Domenebytte (januar 2027)

- Nå: verifiser `sivlelaget.no` i Google Search Console med en TXT-post hos Domeneshop.
- Byttedagen: legg til `www.sivlelaget.no` i Netlify (www som primærdomene); hos Domeneshop
  `www` CNAME → `<prosjekt>.netlify.app` og rotdomenet A → `75.2.60.5`. Ikke rør MX/SPF/DKIM.
  Senk TTL 1–2 døgn før. Kontroller at innlogging i `/keystatic` virker på det nye domenet.
- Ingen kodeendring trengs: nettstedets adresse hentes fra Netlifys `URL` ved bygging (canonical, Open Graph,
  `sitemap.xml`). Etter byttet: send inn `https://www.sivlelaget.no/sitemap.xml` i Google Search Console.
