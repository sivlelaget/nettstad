# Testdeployering: Netlify + Keystatic Cloud

Formål: teste om innhold kan opprettes og endres på nettet uten teknisk hjelp, og hva oppsettet gir av resultater.
Inntil videre er eieren av repoet eneste tester.
Testen koster ingenting hvis du holder deg innenfor gratisnivåene, og kan slettes etterpå.

## Hva som er verifisert og ikke

| Verifisert (bygg og lokal funksjonskjøring) | Ikke verifisert (krever dine kontoer) |
|---|---|
| `NETLIFY=true npm run build` fungerer | Innlogging mot Keystatic Cloud |
| Alle 18 sider forblir statisk HTML | Lagring av endringer til GitHub |
| `/keystatic` leveres av serverfunksjonen (HTTP 200) | Automatisk ny deployering ved push |
| Pagefind-indeksen lages i samme bygg | Tid fra «Save» til endringen er synlig |
| Vanlig `npm run build` (uten Netlify) er fortsatt ren statisk HTML | Hvordan redigeringen oppleves i praksis |

## Oppsett (omtrent 30 minutter)

### 1. GitHub-repo

Koden ligger i `sivlelaget/nettstad` på GitHub (flyttet fra `fgaltung/testsiteai` i desember 2026;
GitHub videresender den gamle adressen). Organisasjonen `sivlelaget` skal ha minst to eiere.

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
   Mangler variabelen, stopper bygget med en feilmelding i stedet for å publisere en admin som ikke virker.
4. Deployer. Åpne `<ditt-navn>.netlify.app` og deretter `/keystatic`.

### 4. Planlagd bygging (kvar natt)

Framsida viser biletet som er valt for månaden i Keystatic (Herobilete). Sidan nettstaden er statisk,
må han byggjast på nytt når dato, veke eller månad skiftar. Det gjer GitHub Action-en «Planlagd bygging»,
som køyrer kvar natt kl. 00.15 (vinter) / 01.15 (sommar): herobilete, Vekas sitat, Smakebit, Månadens dikt,
aktivitetskalenderen og planlagde artiklar (sjå `docs/framside.md`).

1. Netlify: **Site configuration → Build & deploy → Build hooks → Add build hook**.
   Namn: `Planlagd bygging`, grein: `main`. Kopier adressa.
2. GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
   Namn: `NETLIFY_BUILD_HOOK`, verdi: adressa frå punkt 1. Lim ho aldri inn i chat, e-post eller repoet.
3. Test: **Actions → Planlagd bygging → Run workflow**.
   - Tomt felt: vanleg bygging. Framsida skal vise biletet for denne månaden.
   - Testmånad, til dømes `3`: framsida viser biletet for mars. Køyr på nytt med tomt felt etterpå.
   - Kontroll: sjå kjeldekoden til framsida. `data-herobilete` viser kva bilete som er valt, og
     `data-manad` viser månaden (med «(test)» ved testmånad). Netlify-loggen viser same linje: `[herobilete] …`.
4. Lokalt: `HERO_MANAD=3 npm run build && npm run preview`.

### 5. Herobilete frå Supabase

`scripts/hent-herobilete.mjs` hentar herobileta frå Supabase kvar gong nettstaden vert bygd. Besøkjande er aldri i
kontakt med Supabase. Utan nøkkelen, eller om Supabase er nede, brukar framsida bileta i «Herobilete» i Keystatic.

1. Supabase: **Project Settings → API Keys**. Kopier «Publishable key» (byrjar med `sb_publishable_`).
   Aldri «Secret key»: han går utanom tilgangsreglane, og skriptet avviser han.
2. Netlify: **Project configuration → Environment variables → Add a variable**.
   Namn: `SUPABASE_PUBLISHABLE_KEY`, verdi: nøkkelen frå punkt 1.
3. Bygg på nytt (sjå under). Byggeloggen skal vise `[supabase] … herobilete henta: …`.

Nytt herobilete, utan kodeendring:
1. Last opp fila i `public-media/hero` og fyll ut rada i tabellen `images`. Biletet er med når `storage_path` er
   fylt ut og `rights_cleared` er på.
2. Det kjem på nettstaden ved neste bygging: kvar natt av seg sjølv, eller med ein gong med
   GitHub → **Actions → Planlagd bygging → Run workflow** (tomt felt).

`months` styrer når biletet er med (tomt: heile året). Talet først i filnamnet har ingen verknad.
`focus_x` og `focus_y` (0–100, prosent frå venstre og frå toppen) seier kvar motivet er, så det ikkje vert skore bort på
mobil, som berre viser om lag ein tredel av breidda. Tomt: midten.
Rekkjefølgje: bilete for månaden, så `is_default`, så `sort_order`.

### 6. Content-Security-Policy (prøveperiode)

`scripts/csp.mjs` lagar policyen ved kvar bygging (`dist/_headers`), med hash for inline-skripta.
No står han i rapportmodus (`Content-Security-Policy-Report-Only`): nettlesaren blokkerer ingenting,
men skriv brot i konsollen.

Kontroll i prøveperioden:
1. Opne nettstaden i Chrome eller Firefox, opne utviklarverktøya (F12) → Console.
2. Gå gjennom framsida, eit dikt, ein artikkel, søket (søk etter noko) og `/keystatic`.
3. Meldingar som byrjar med «[Report Only] Refused to …» er brot. Send teksten til utviklaren.

Når prøveperioden har gått utan brot (Keystatic-admin kan krevje unntak), vert `MODE` i
`scripts/csp.mjs` sett til `'enforce'` i ein eigen pull request.

### 7. Flere redaktører (valgfritt, senere)

Inviter en testperson som ikke er teknisk (helst den som faktisk skal redigere) til Keystatic Cloud-teamet.
Personen skal ikke trenge GitHub-konto.

### 8. Oversikt for styret (`/admin/`) og besøksstatistikk

Sida er for tillitsvalde med eigen konto. Databasen kontrollerer tilgangen ved kvart oppslag (RLS), så ein konto utan
rolle ser ingenting. Tabellane og reglane står i `supabase/migrations/20270102_admin_dashboard.sql`.

| Rolle | Arbeidslista | Styre tilgang |
|---|---|---|
| Administrator, Styreleiar | alt | ja |
| Redaktør for medlemsbladet | legge til, endre, slette | nei |
| Styremedlem, Vara | ta oppgåver, endre status, skrive merknader | nei |
| Kasserar, Revisor | lese | nei |

Éin person kan ha fleire roller. Ny rolle: legg til ei rad i tabellen `admin_roller` (`niva`: `les`, `bidra`, `rediger` eller `admin`).

**Fyrste gong**
1. Supabase → **Authentication → Sign In / Providers**: slå av «Allow new users to sign up».
2. **Authentication → Users → Add user → Create new user**: e-post og eit mellombels passord, med «Auto Confirm User» på.
   Gje passordet vidare på telefon, ikkje på e-post eller i chat.
3. Den fyrste administratoren, i **SQL Editor**:
   `select public.gi_tilgang('<e-post>', 'admin', '<namn>');` og det same med `'styreleiar'`.
4. Logg inn på `/admin/` og byt passord under «Konto». Resten av rollene gjev du der.

**Slå på teljinga**
1. Supabase → **SQL Editor**: `select private.ny_teljenokkel();` Nøkkelen vert vist éin gong.
2. Netlify → **Project configuration → Environment variables**: `STATISTIKK_NOKKEL` = nøkkelen, merkt som hemmeleg.
   `SUPABASE_PUBLISHABLE_KEY` (§5) må òg vere tilgjengeleg for «Functions».
3. Bygg på nytt. Opne framsida, og sjå at talet på `/admin/` aukar.
Ny nøkkel: gjer det same på nytt. Den gamle sluttar å verke med ein gong.

**Når nokon går ut av styret:** ta bort rollene på `/admin/`, og slett kontoen i Supabase.

**Ny styreleiar eller administrator:** desse to rollene kan gjevast på `/admin/`, men ikkje takast bort der, verken frå ein sjølv
eller andre (`verna` i `admin_roller`, handheva i databasen). Etter eit val:
1. Gje den nye personen rolla på `/admin/`.
2. Den som eig Supabase-prosjektet, tek bort den gamle i **SQL Editor** (byt ut e-posten, og rolla om det trengst):
   `select public.fjern_tilgang((select id from auth.users where email = '<e-post>'), 'styreleiar');`
Difor bør minst to personar ha tilgang til Supabase-prosjektet.

### 9. Kontaktskjema (Netlify Forms)

Netlify tek imot skjemaet på `/sivle-laget/kontakt/` og sender meldinga til post@sivlelaget.no. Det er inkludert i
Pro-abonnementet (kredittbaserte planar), og krev verken eiga e-postteneste eller nøklar.

**Fyrste gong**
1. Netlify → prosjektet `sivlelaget` → **Forms** → **Enable form detection**. Verkar frå neste bygging.
2. Bygg på nytt. **Forms** skal då vise `kontakt` og `kontakt-en`.
3. **Forms → Submission notifications**: legg til e-postvarsel for alle skjema (any form) til `post@sivlelaget.no`.
4. Netlify sender ein stadfestingse-post til adressa. Trykk **Confirm** der. Før det kjem det ingen meldingar.
5. Send ei prøvemelding med ei ekte e-postadresse og heile setningar (elles kan ho hamne i «Spam submissions»).

**Drift**
- Trykk «Svar» på e-posten: svaret går til den som skreiv. Avsendaren er `formresponses@netlify.com`.
- Kjem det ikkje noko: sjå i søppelposten, og i **Forms → Spam submissions**.
- Netlify slettar ikkje meldingar av seg sjølv. Personvernteksten på sida lovar sletting innan **tre månader**, så nokon må
  gå gjennom **Forms** minst kvar månad og slette gamle meldingar, både «Verified» og «Spam».

## Redaktørtest

Gjør oppgavene selv, og noter tid og hva som er uklart. T7 og T8 kan gjøres med to nettleservinduer.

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

Notér også: tid fra lagring til synlig endring, og hvilke steg som er forvirrende.

## Forhold å avklare før en eventuell videreføring

- **Personvern:** Keystatic Cloud (Thinkmill, Australia) håndterer innlogging, og Netlify er amerikansk. For en liten organisasjon med få redaktører er risikoen trolig lav, men du bør vurdere det og eventuelt nevne det i personvernerklæringen.
- **Priser og grenser:** Kontroller gjeldende vilkår hos Keystatic Cloud og Netlify før du går fra test til drift. Priser og kvoter endres.
- **Ingen rollestyring:** Alle i Keystatic Cloud-teamet kan redigere alt innhold. Det er ikke mulig å begrense en redaktør til én samling.
- **Admin-ruten er offentlig tilgjengelig** som innloggingsside, men endringer krever godkjent innlogging. Sjekk dette selv i T-testene (forsøk å lagre uten innlogging).
- **Hver lagring gir en ny bygging.** Mange små endringer etter hverandre gir mange bygg. Se på byggetid og kvoter.

## Avvikling

Slett Netlify-nettstedet, Keystatic Cloud-prosjektet og GitHub-repoet når testen er over.
