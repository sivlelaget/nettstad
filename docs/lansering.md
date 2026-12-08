# Sjekkliste før lansering av sivlelaget.no

Nettstedet går live når alle punkt under «Må» er krysset av. Punktene under «Bør» kan tas rett etter.
Huk av i en pull request når et punkt er gjort, så historikken viser hvem og når.

## Etter flyttingen til `sivlelaget/nettstad`

- [ ] Organisasjonen `sivlelaget` har minst to eiere (Settings → People)
- [ ] Netlify er koblet til `sivlelaget/nettstad` og bygger fra `main`
- [ ] Keystatic Cloud-prosjektet er koblet til `sivlelaget/nettstad`; en lagring i `/keystatic` gir ny commit og bygging
- [ ] GitHub-secret `NETLIFY_BUILD_HOOK` er lagt inn på nytt, og «Planlagd bygging» er kjørt manuelt med grønt resultat
- [ ] `main` er beskyttet: krav om pull request og grønn «Verifiser» (Settings → Branches)
- [ ] Claude sin GitHub-app er installert på organisasjonen (for videre utvikling)
- [ ] «Automatically delete head branches» er slått på

## Må før lansering

### Innhold
- [ ] Alt merket EKSEMPELTEKST eller EKSEMPELDATA er erstattet eller fjernet (søk i `src/content/`)
- [ ] Eksempelartikler, eksempeldikt og eksempelutgivelser er slettet
- [ ] Forfatterskapet er importert fra den gamle nettstaden (importskript, se egen PR)
- [ ] Formålsparagrafen, kontaktopplysninger og organisasjonsnummer er kontrollert
- [ ] Adressene til profilene i sosiale medium er fylt inn (Innstillingar)
- [ ] Ekte sider for de viktigste menylenkene: Om laget, Vedtekter, Bli medlem, Kontakt, Personvern

### Teknisk
- [ ] Videresending fra gamle adresser (`legacyUrl` → `_redirects`) er bygget og testet mot en liste over gamle URL-er
- [ ] `sitemap.xml` og `robots.txt` er bygget
- [ ] Canonical-adresser og Open Graph-data peker til `https://sivlelaget.no`
- [ ] Content-Security-Policy: prøveperioden er over uten brudd, og `MODE` i `scripts/csp.mjs` er `'enforce'`
- [ ] `npm audit` er gjennomgått; kjente sårbarheter i byggeverktøy er rettet eller vurdert
- [ ] axe: 0 avvik i alle åtte temakombinasjoner på framsida, et dikt, en artikkel, søk og kalender

### Domene
- [ ] Domenet `sivlelaget.no` er lagt til i Netlify, med HTTPS
- [ ] DNS er flyttet (TTL senket et døgn før), og `www` videresender til hovedadressen
- [ ] E-post på domenet virker fortsatt etter DNS-endringen (MX-poster uendret)

## Bør rett etter lansering

- [ ] Google Search Console: eiendom for `sivlelaget.no`, sitemap sendt inn
- [ ] Netlify Analytics slått på (uten informasjonskapsler)
- [ ] Liste over 404-feil de første ukene gjennomgått, manglende videresendinger lagt til
- [ ] Påmelding til nyhetsbrev (Brevo) med databehandleravtale og dobbel bekreftelse
- [ ] Strukturert data (JSON-LD) for Per Sivle, Sivle-laget og diktene
- [ ] Det gamle nettstedet (Styreweb) stengt eller satt til å videresende
