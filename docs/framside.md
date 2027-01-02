# Framsida: seksjonar

Kvar seksjon har eit fast **namn**. Bruk namnet når du vil endre noko («gjer overskrifta i `stader` mindre»,
«flytt `tidslinje` under `forfattarskap`»).

Namneendring desember 2026: den gamle seksjonen `per-sivle` heiter no `oppdag`, og den gamle `oppdag`
heiter no `forfattarskap`. Namnet står som `id` og `data-seksjon` i HTML-en, så du kan lenkje til
`/#namn`, og som kommentar over seksjonen i `src/pages/index.astro`.

Nummeret er berre rekkjefølgja i dag og endrar seg når seksjonar vert flytta. Vis til namnet.

**Lenkje frå herobilete og kort til ein stad:** lag ei side i «Sider» med adressa `/minnesmerke/<adressa til staden>/`
(til dømes `/minnesmerke/sivlesteinen-stalheim/`). Då vert skildringa på herobileta med denne staden, og kortet i `stader`, lenkja dit av seg sjølv.

| Nr. | Namn | Overskrift | Redigerast i Keystatic | Komponent |
|---|---|---|---|---|
| 1 | `hero` | (bilete som vekslar, med sitat, skildring og kreditering) | Supabase (tabellen `images`, mappe `hero`), sjå `DEPLOY.md` §5. Reserve: Herobilete i Keystatic | `Hero.astro` |
| 2 | `aktuelt` | Nytt frå Sivle-laget | Artikler (dei fire nyaste, den første stor), Framsida og nyhende («festaArtiklar»: inntil to festa først, med valfri sluttdato), Kalender | `framside/Aktuelt.astro` |
| 3 | `oppdag` | Oppdag diktaren og nasjonalskalden | Framsida og nyhende («oppdagKort»: korta til høgre, merke «170 år») | `framside/OppdagSivle.astro` |
| 4 | `sitat` | Vekas sitat | Sitat (Vekas sitat) | `framside/VekasSitat.astro` |
| 5 | `tidslinje` | Livet på ei tidslinje | Tidslinje («Vis på framsida», 10–15 hovudpunkt) | `framside/Tidslinje.astro` |
| 6 | `forfattarskap` | Utforsk forfattarskapet | Framsida og nyhende («forfattarskapKort», fest Månadens dikt), Dikt og forteljingar («Med i utvalet») | `framside/Forfattarskap.astro` |
| 7 | `stader` | Stader å besøkje | Minnesmerke og stader («Vis på framsida», rekkjefølgje) | `framside/Stader.astro` |
| 8 | `skular` | UnderVis med Per Sivle | Framsida og nyhende, Undervisningsopplegg | `framside/Skular.astro` |
| 9 | `quiz` | Sivle-quiz | Framsida og nyhende («quizKort»). Innhaldet i quizane: «Sivle-quiz» | `framside/Quiz.astro` |
| 10 | `om-laget` | Om Sivle-laget | Framsida og nyhende («formaal», «omLagetKort») | `framside/OmLaget.astro` |
| 11 | `bli-medlem` | Bli medlem / Følg med på laget | Framsida og nyhende, Innstillingar (adresse til påmelding, t.d. Brevo) | `framside/BliMedlem.astro` |
| 12 | `folg-oss` | Følg oss i sosiale media | Innstillingar («Sosiale media»), Framsida og nyhende («folgOss») | `framside/FolgOss.astro` |

## Kva som skiftar av seg sjølv

| Innhald | Skiftar | Korleis |
|---|---|---|
| Herobilete (kva som er med) | Den 1. kvar månad | Bilete utan månader er med heile året; bilete med månader berre i dei, og då først. Elles er standardbiletet først |
| Herobilete (på skjermen) | Kvart 30. sekund | I nettlesaren (`src/scripts/hero.ts`), med knapp for å stoppe og piler for å bla. Startar stoppa ved «redusert rørsle» |
| Herobilete (nye frå Supabase) | Ved kvar bygging, minst kvar natt | `scripts/hent-herobilete.mjs`. Med ein gong: GitHub → Actions → Planlagd bygging → Run workflow |
| Vekas sitat | Kvar måndag | Det sitatet som har venta lengst, blant «Med i vekesutvalet» (`src/lib/sitatrotasjon.ts`). Held fram over nyttår. Sitat med månader vekslar med sitat for heile året; sitat med «Fast dag» kjem i veka med den dagen. «Fest» overstyrer |
| Månadens dikt | Den 1. kvar månad | Blant dikt «Med i utvalet til framsida»; fast val i Framsida overstyrer |
| Smakebit | Kvar måndag | Blant tekstar «Med i utvalet», aldri same som Månadens dikt |
| Festa artiklar | Natta etter «Festa til og med» | Artikkelen går attende til vanleg plass etter dato |
| Neste i kalenderen (overskrifta lenkjer til `/aktuelt/kalender/`) | Ved kvar bygging | Ut frå dagens dato |

Ny bygging skjer når redaktørar lagrar, og automatisk kvar natt
(GitHub Action «Planlagd bygging», sjå `DEPLOY.md`).

## Bakgrunn

Seksjonane er `Band` og får annakvar bakgrunn (`--color-bg` / `--color-surface-alt`) av seg sjølv.
Ein seksjon utan innhald (til dømes `stader` utan merkte minnesmerke) vert ikkje vist, og vekslinga går vidare.
