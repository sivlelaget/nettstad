/**
 * The hero on the front page (Hero.astro): rotation, and a button that hides or shows the quote. Shows the next image every data-hero-sekund seconds.
 *  - The next image is downloaded and decoded first, so there is never an empty hero. If it fails, the
 *    current image stays and the one after it is tried next time.
 *  - The old text (quote, description and credit) fades out before the image changes, and the new text fades
 *    in after it, so two texts are never on top of each other. Quicker when an arrow is pressed (data-snart).
 *  - The arrows go back and forward, also while paused. The countdown then starts again.
 *  - The pause button stops the rotation (WCAG 2.2.2). It stops while the browser tab is hidden too.
 *  - With reduced motion it starts paused, and the visitor can start it with the button.
 *  - The language link in the header gets the image that is shown (#bilete=<slug>), so switching language keeps it.
 *    Inline scripts in Hero.astro show that image on the new page; the address is then cleaned here.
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
  const status = hero.querySelector<HTMLElement>('[data-hero-status]');
  const ms = Number(hero.dataset.heroSekund) * 1000;
  /** The image that is shown, or being loaded to be shown. The arrows count from this one. */
  let maal = Math.max(0, slides.findIndex((s) => !s.hidden));
  let synleg = maal;
  /** Counts the changes, so an image that finishes loading late does not replace a newer choice. */
  let runde = 0;
  let pause = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer: number | undefined;

  const spraaklenkjer = Array.from(document.querySelectorAll<HTMLAnchorElement>('.flagg__item'));
  /** The language link opens the same image. The first image is the default there too, and needs nothing. */
  const oppdaterSpraak = () => {
    for (const a of spraaklenkjer) a.hash = synleg > 0 ? `bilete=${slides[synleg].dataset.heroSlide}` : '';
  };

  const planlegg = () => {
    clearTimeout(timer);
    if (!pause && !document.hidden) timer = window.setTimeout(() => byt(1, false), ms);
  };

  /** Fades the text of a slide out or in (CSS transition), and waits until it is done. */
  async function visTekst(slide: HTMLElement, paa: boolean) {
    slide.classList.toggle('hero__slide--utan-tekst', !paa);
    // Only the fade: the parallax on the quote is an animation that never finishes.
    const fade = slide.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
    await Promise.allSettled(fade.map((a) => a.finished));
  }

  /** Moves one image forward (1) or back (-1). manuell: the visitor pressed an arrow, so it also works while paused. */
  async function byt(steg: 1 | -1, manuell: boolean) {
    clearTimeout(timer);
    const denne = ++runde;
    const i = (maal + steg + slides.length) % slides.length;
    maal = i;
    const img = slides[i].querySelector('img');
    let lasta = true;
    try {
      if (img) {
        // A lazy image in a hidden element is not downloaded until it is made eager.
        img.loading = 'eager';
        await img.decode();
      }
    } catch {
      lasta = false; // keep the current image; the next change tries the one after it
    }
    if (denne !== runde) return;
    // The visitor may have paused or left the tab while the image was loading.
    if (!manuell && (pause || document.hidden)) {
      maal = synleg;
      return;
    }
    if (lasta && i !== synleg) {
      hero!.toggleAttribute('data-snart', manuell);
      await visTekst(slides[synleg], false);
      if (denne !== runde) return; // the newer choice takes over, with the text already faded out
    }
    if (lasta) {
      vis(i);
      // Only after a press: automatic changes must not interrupt a screen reader.
      if (manuell && status) status.textContent = slides[i].querySelector('.hero__caption span')?.textContent ?? '';
    }
    // Also brings the text back if an earlier change had faded it out and this one kept the image.
    visTekst(slides[synleg], true);
    planlegg();
  }

  function vis(i: number) {
    if (i === synleg) return;
    const ny = slides[i];
    const gammal = slides[synleg];
    synleg = i;
    oppdaterSpraak();
    // Quick presses: end a fade that is still running, so only two images are ever shown together.
    for (const s of slides) {
      s.classList.remove('hero__slide--inn');
      s.hidden = s !== ny && s !== gammal;
    }
    ny.classList.add('hero__slide--inn', 'hero__slide--utan-tekst');
    ny.getBoundingClientRect(); // applies the hidden text first, so it fades in instead of appearing at once
    // The old image stays underneath until the new one has faded in.
    Promise.allSettled(ny.getAnimations().map((a) => a.finished)).then(() => {
      if (synleg !== i || !ny.classList.contains('hero__slide--inn')) return;
      ny.classList.remove('hero__slide--inn');
      gammal.hidden = true;
    });
  }

  pauseknapp.addEventListener('click', () => {
    pause = !pause;
    teikn(pauseknapp, !pause);
    planlegg();
  });
  knappar?.querySelector('[data-hero-forrige]')?.addEventListener('click', () => byt(-1, true));
  knappar?.querySelector('[data-hero-neste]')?.addEventListener('click', () => byt(1, true));
  document.addEventListener('visibilitychange', planlegg);

  // The image has been chosen: a clean address, so a copied link or a reload starts as usual.
  if (location.hash.startsWith('#bilete=')) {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  oppdaterSpraak();
  teikn(pauseknapp, !pause);
  planlegg();
}

if (knappar) knappar.hidden = false;
