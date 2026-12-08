# Framsida: seksjonar

Kvar seksjon har eit fast **namn**. Bruk namnet når du vil endre noko («gjer overskrifta i `stader` mindre»,
«flytt `tidslinje` under `forfattarskap`»).

Namneendring desember 2026: den gamle seksjonen `per-sivle` heiter no `oppdag`, og den gamle `oppdag`
heiter no `forfattarskap`. Namnet står som `id` og `data-seksjon` i HTML-en, så du kan lenkje til
`/#namn`, og som kommentar over seksjonen i `src/pages/index.astro`.

Nummeret er berre rekkjefølgja i dag og endrar seg når seksjonar vert flytta. Vis til namnet.

| Nr. | Namn | Overskrift | Redigerast i Keystatic | Komponent |
|---|---|---|---|---|
| 1 | `hero` | (biletet, med sidefana: «Nytt frå laget» og «Aktuelt») | Herobilete; nyhende: Framsida og nyhende, Artikler, Arrangement; Aktuelt-lenkjer: `site.config.ts` | `Hero.astro`, `framside/SideFane.astro` |
| 2 | `oppdag` | Oppdag diktaren og nasjonalskalden | Framsida og nyhende («oppdagKort»: korta til høgre, merke «170 år») | `framside/OppdagSivle.astro` |
| 3 | `sitat` | Vekas sitat | Sitat (Vekas sitat) | `framside/VekasSitat.astro` |
| 4 | `tidslinje` | Livet på ei tidslinje | (plasshaldar) | `index.astro` |
| 5 | `forfattarskap` | Utforsk forfattarskapet | Framsida og nyhende («forfattarskapKort», fest Månadens dikt), Dikt og fortellinger («Med i utvalet») | `framside/Forfattarskap.astro` |
| 6 | `stader` | Stader å besøkje | Minnesmerke og stader («Vis på framsida», rekkjefølgje) | `framside/Stader.astro` |
| 7 | `skular` | UnderVis med Per Sivle | Framsida og nyhende, Undervisningsopplegg | `framside/Skular.astro` |
| 8 | `quiz` | Sivle-quiz | Framsida og nyhende («quizKort») | `framside/Quiz.astro` |
| 9 | `aktuelt` | Aktuelt | Artikler, Arrangement | `framside/Aktuelt.astro` |
| 10 | `om-laget` | Om Sivle-laget | Framsida og nyhende («formaal», «omLagetKort») | `framside/OmLaget.astro` |
| 11 | `bli-medlem` | Bli medlem / Følg med på laget | Framsida og nyhende, Innstillingar (adresse til påmelding, t.d. Brevo) | `framside/BliMedlem.astro` |
| 12 | `folg-oss` | Følg oss i sosiale medium | Innstillingar («Sosiale medium»), Framsida og nyhende («folgOss») | `framside/FolgOss.astro` |

## Kva som skiftar av seg sjølv

| Innhald | Skiftar | Korleis |
|---|---|---|
| Herobilete | Den 1. kvar månad | Bilete merkt med månaden, elles standardbiletet |
| Vekas sitat | Kvar måndag | Etter vekenummer blant sitat «Med i vekesutvalet»; «Fest» overstyrer |
| Månadens dikt | Den 1. kvar månad | Blant dikt «Med i utvalet til framsida»; fast val i Framsida overstyrer |
| Smakebit | Kvar måndag | Blant tekstar «Med i utvalet», aldri same som Månadens dikt |
| Neste i kalenderen | Ved kvar bygging | Ut frå dagens dato |

Ny bygging skjer når redaktørar lagrar, og automatisk kvar natt
(GitHub Action «Planlagd bygging», sjå `DEPLOY.md`).

## Bakgrunn

Seksjonane er `Band` og får annakvar bakgrunn (`--color-bg` / `--color-surface-alt`) av seg sjølv.
Ein seksjon utan innhald (til dømes `stader` utan merkte minnesmerke) vert ikkje vist, og vekslinga går vidare.
