# nettstad

Kjeldekoden til nettstaden til Sivle-laget (`github.com/sivlelaget/nettstad`).

Nytt nettsted for Sivle-laget, bygget med [Astro](https://astro.build) og [Keystatic](https://keystatic.com).
Startpunktet er en testet mockup med maler, design i lys modus og søk. **Alt innhold i `src/content/` er
foreløpig eksempelmateriale** (merket EKSEMPELTEKST/EKSEMPELDATA) og skal byttes ut.

## Kom i gang

Krever Node.js 22 eller nyere.

```bash
npm install
npm run dev       # http://localhost:4321, redigering på /keystatic
npm run verify    # typekontroll + bygging + søkeindeks (kjør etter hver endring)
npm run preview   # se ferdig bygg med søk
```

## Arbeide med AI

- Arbeidsreglene står i `CLAUDE.md` (og `AGENTS.md` for andre verktøy). Les dem før du ber AI endre noe.
- GitHub kjører `npm run verify` på hver push (`.github/workflows/verify.yml`). Rødt kryss betyr at endringen ikke bygger.
- Be om én avgrenset endring om gangen, og sjekk resultatet i `npm run dev` før du godtar den.

## Innhold

| Samling | Format | Merknad |
|---|---|---|
| Artikler | `.mdoc` | `publishedAt` er original publiseringsdato, `legacyUrl` er gammel adresse |
| Dikt og fortellinger | `.json` | Linjeskift bevares. Kobles til én eller flere utgivelser med rekkefølge. |
| Utgivelser | `.json` | Original eller nyutgivelse, med eget år |
| Sider | `.mdoc` | Vanlige sider som «Om» |

## Publisering

Se `DEPLOY.md` for testdeployering med Netlify og Keystatic Cloud, og en redaktørtest.
