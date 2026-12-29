/**
 * The hero on the front page (Hero.astro): rotation, and a button that hides or shows the quote. Shows the next image every data-hero-sekund seconds.
 *  - The next image is downloaded and decoded first, so there is never an empty hero. If it fails, the
 *    current image stays and the one after it is tried next time.
 *  - The pause button stops the rotation (WCAG 2.2.2). It stops while the browser tab is hidden too.
 *  - With reduced motion it starts paused, and the visitor can start it with the button.
 * Nothing is stored. Without JavaScript only the first image is shown.
 */
const knappar = document.querySelector<HTMLElement>('[data-hero-knappar]');
const hero = knappar?.closest<HTMLElement>('.hero');
const pauseknapp = knappar?.querySelector<HTMLButtonElement>('[data-hero-pause]');
const sitatknapp = knappar?.querySelector<HTMLButtonElement>('[data-hero-sitat]');

/** Sets the label (screen readers and tooltip) and icon to what a press will do now. */
function teikn(knapp: HTMLButtonElement, paa: boolean) {
  const tekst = (paa ? knapp.dataset.tekstPaa : knapp.dataset.tekstAv) ?? '';
  knapp.setAttribute('aria-label', tekst);
  knapp.title = tekst;
  knapp.toggleAttribute('data-av', !paa);
}

if (hero && sitatknapp) {
  let synleg = true;
  teikn(sitatknapp, synleg);
  sitatknapp.addEventListener('click', () => {
    synleg = !synleg;
    hero.toggleAttribute('data-utan-sitat', !synleg);
    teikn(sitatknapp, synleg);
  });
}

if (hero && pauseknapp) {
  const slides = Array.from(hero.querySelectorAll<HTMLElement>('[data-hero-slide]'));
  const ms = Number(hero.dataset.heroSekund) * 1000;
  let synleg = 0;
  let neste = 1;
  let pause = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer: number | undefined;

  const planlegg = () => {
    clearTimeout(timer);
    if (!pause && !document.hidden) timer = window.setTimeout(byt, ms);
  };

  async function byt() {
    const i = neste;
    neste = (i + 1) % slides.length;
    if (i !== synleg) {
      const img = slides[i].querySelector('img');
      try {
        if (img) {
          // A lazy image in a hidden element is not downloaded until it is made eager.
          img.loading = 'eager';
          await img.decode();
        }
        // The visitor may have paused or left the tab while the image was loading.
        if (pause || document.hidden) {
          neste = i;
          return;
        }
        vis(i);
      } catch {
        /* the image could not be loaded: keep the current one */
      }
    }
    planlegg();
  }

  function vis(i: number) {
    const gammal = slides[synleg];
    const ny = slides[i];
    synleg = i;
    ny.hidden = false;
    ny.classList.add('hero__slide--inn');
    // The old image stays underneath until the new one has faded in.
    const ferdig = () => {
      ny.classList.remove('hero__slide--inn');
      gammal.hidden = true;
    };
    Promise.all(ny.getAnimations().map((a) => a.finished)).then(ferdig, ferdig);
  }

  pauseknapp.addEventListener('click', () => {
    pause = !pause;
    teikn(pauseknapp, !pause);
    planlegg();
  });
  document.addEventListener('visibilitychange', planlegg);

  teikn(pauseknapp, !pause);
  planlegg();
}

if (knappar) knappar.hidden = false;
