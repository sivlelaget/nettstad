# Testdeployering: Netlify + Keystatic Cloud

Formål: avgjøre om redaktører kan opprette og endre innhold på nettet uten teknisk hjelp.
Testen koster ingenting hvis du holder deg innenfor gratisnivåene, og kan slettes etterpå.

## Hva som er verifisert og ikke

| Verifisert (bygg og lokal funksjonskjøring) | Ikke verifisert (krever dine kontoer) |
|---|---|
| `NETLIFY=true npm run build` fungerer | Innlogging mot Keystatic Cloud |
| Alle 18 sider forblir statisk HTML | Lagring av endringer til GitHub |
| `/keystatic` leveres av serverfunksjonen (HTTP 200) | Automatisk ny deployering ved push |
| Pagefind-indeksen lages i samme bygg | Tid fra «Save» til endringen er synlig |
| Vanlig `npm run build` (uten Netlify) er fortsatt ren statisk HTML | Hva en redaktør faktisk opplever |

## Oppsett (omtrent 30 minutter)

### 1. Legg koden i et privat GitHub-repo

```bash
cd mockup
git init -b main
git add .
git commit -m "Mockup: Astro + Keystatic"
# Opprett et tomt, privat repo på github.com (uten README), og kopier adressen:
git remote add origin git@github.com:<bruker>/<repo>.git
git push -u origin main
```

Bruk gjerne en egen testkonto eller en organisasjon, ikke en privat hovedkonto.

### 2. Opprett prosjekt i Keystatic Cloud

1. Gå til keystatic.cloud og logg inn med GitHub.
2. Opprett et team. Gratisnivået har opptil 3 brukere per team.
3. Opprett et prosjekt og koble det til repoet fra steg 1.
4. Noter navnet i formen `<team>/<prosjekt>`.

### 3. Opprett nettstedet på Netlify

1. Logg inn på netlify.com og velg «Import an existing project» med GitHub.
2. Velg repoet. Bygg-innstillingene hentes fra `netlify.toml`.
3. Legg inn miljøvariabelen under «Site configuration → Environment variables»:
   `PUBLIC_KEYSTATIC_CLOUD_PROJECT` = `<team>/<prosjekt>`
4. Deployer. Åpne `<ditt-navn>.netlify.app` og deretter `/keystatic`.

### 4. Inviter en redaktør

Inviter en testperson som ikke er teknisk (helst den som faktisk skal redigere) til Keystatic Cloud-teamet.
Personen skal ikke trenge GitHub-konto.

## Redaktørtest

Gi redaktøren adressen og ingen annen veiledning enn det en ny redaktør ville fått. Noter tid og hva hun ikke forstår.

| # | Oppgave | Bestått hvis |
|---|---|---|
| T1 | Logg inn på `/keystatic` | Kommer til oversikten uten hjelp |
| T2 | Opprett en ny artikkel med tittel, original dato, ingress, bilde med alternativ tekst og tekst | Fullført uten hjelp |
| T3 | Trykk «Save» og vent | Tid til endringen er synlig på nettstedet er notert |
| T4 | Endre et dikt og behold linjeskift og strofer | Linjeskift er riktige på nettstedet |
| T5 | Last opp et stort JPEG-bilde (3–5 MB) | Bildet vises, og siden laster raskt (WebP-variant lages ved bygging) |
| T6 | Søk etter et ord fra den nye artikkelen | Artikkelen finnes i søk etter neste deployering |
| T7 | To personer endrer ulike oppføringer samtidig | Ingen endringer går tapt |
| T8 | To personer endrer samme oppføring samtidig | Noter hva som skjer (konflikt, overskriving, melding) |
| T9 | Lagre en oppføring med et ugyldig felt (for eksempel tom dato) | Admin stopper det, eller byggfeilen er forståelig, og forrige versjon av nettstedet blir stående |
| T10 | Angre en endring: tilbakestill i GitHub | Nettstedet går tilbake etter ny deployering |

## Vurdering

Ikke bestått hvis noen av disse gjelder:
- T1 eller T2 krever teknisk hjelp.
- T4 mister linjeskift.
- T7 eller T8 taper endringer uten varsel.
- T9 tar ned hele nettstedet.

Notér også: tid fra lagring til synlig endring, og hvor mange steg redaktøren synes er forvirrende.

## Forhold å avklare før en eventuell videreføring

- **Personvern:** Keystatic Cloud (Thinkmill, Australia) håndterer innlogging, og Netlify er amerikansk. For en liten organisasjon med få redaktører er risikoen trolig lav, men du bør vurdere det og eventuelt nevne det i personvernerklæringen.
- **Priser og grenser:** Kontroller gjeldende vilkår hos Keystatic Cloud og Netlify før du går fra test til drift. Priser og kvoter endres.
- **Ingen rollestyring:** Alle i Keystatic Cloud-teamet kan redigere alt innhold. Det er ikke mulig å begrense en redaktør til én samling.
- **Admin-ruten er offentlig tilgjengelig** som innloggingsside, men endringer krever godkjent innlogging. Sjekk dette selv i T-testene (forsøk å lagre uten innlogging).
- **Hver lagring gir en ny bygging.** Mange små endringer etter hverandre gir mange bygg. Se på byggetid og kvoter.

## Avvikling

Slett Netlify-nettstedet, Keystatic Cloud-prosjektet og GitHub-repoet når testen er over.
