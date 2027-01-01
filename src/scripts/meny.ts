/**
 * Menu script (style guide §0: «mobile menu» is allowed JavaScript).
 *  - Dropdowns (<details data-dropdown>): only one open at a time; Escape and outside click close them.
 *  - Hamburger menu (<dialog id="meny-dialog">): opens as a modal; Escape closes (built into <dialog>).
 *  - The search panel in the header (<details data-sokepanel>): focus moves to the field when it opens.
 *  - The header hides when scrolling down and returns when scrolling up.
 * Without JavaScript the dropdowns work as plain <details>, and the menu is shown without a hamburger.
 */
const dropdowns = Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-dropdown]'));

for (const d of dropdowns) {
  d.addEventListener('toggle', () => {
    if (d.open) for (const o of dropdowns) if (o !== d) o.open = false;
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = dropdowns.find((d) => d.open);
  if (open) {
    open.open = false;
    open.querySelector('summary')?.focus();
  }
});

document.addEventListener('click', (e) => {
  const t = e.target as Node;
  for (const d of dropdowns) if (d.open && !d.contains(t)) d.open = false;
});

// The search panel: put the cursor in the field when it opens.
const sokepanel = document.querySelector<HTMLDetailsElement>('details[data-sokepanel]');
sokepanel?.addEventListener('toggle', () => {
  if (sokepanel.open) sokepanel.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
});

// Close a dropdown when focus leaves it (Tab past the last link).
for (const d of dropdowns) {
  d.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (d.open && next && !d.contains(next)) d.open = false;
  });
}

// Hover texts on the icon buttons (Tips.astro): Escape hides the text until the pointer or focus moves on.
const topp = document.querySelector<HTMLElement>('.site-header');
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') topp?.classList.add('tips-av');
});
for (const hending of ['pointerout', 'focusout'] as const) {
  topp?.addEventListener(hending, (e) => {
    const knapp = (e.target as Element).closest('.icon-btn');
    const til = (e as PointerEvent | FocusEvent).relatedTarget as Node | null;
    if (knapp && !knapp.contains(til)) topp.classList.remove('tips-av');
  });
}

const dialog = document.getElementById('meny-dialog') as HTMLDialogElement | null;
const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
openBtn?.addEventListener('click', () => {
  dialog?.showModal();
  openBtn.setAttribute('aria-expanded', 'true');
});
dialog?.addEventListener('close', () => openBtn?.setAttribute('aria-expanded', 'false'));
dialog?.querySelector('[data-menu-close]')?.addEventListener('click', () => dialog.close());
// A click on the backdrop outside the content closes the dialog.
dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
// Close the dialog when the screen becomes wide enough for the ordinary menu.
matchMedia('(min-width: 72rem)').addEventListener('change', (m) => {
  if (m.matches && dialog?.open) dialog.close();
});

// The header hides when scrolling down and comes back when scrolling up.
// It stays visible while something in it is open or has focus.
// Mobile browsers send small backward scroll steps that are not the user scrolling up: the
// address bar collapsing (which resizes the viewport), momentum scrolling and the rubber-band
// bounce at the top and bottom. So the header only returns after a deliberate upward scroll
// (VIS_ETTER px in one go), positions outside the scroll range are ignored, and a resize
// resets the reference point instead of counting as a scroll.
const header = document.querySelector<HTMLElement>('.site-header');
if (header) {
  const GOYM_ETTER = 8;
  const VIS_ETTER = 48;
  let sist = window.scrollY;
  let opp = 0; // upward distance scrolled since the last downward step
  let ventar = false;
  const opeMeny = () =>
    dropdowns.some((d) => d.open && header.contains(d)) ||
    dialog?.open ||
    header.contains(document.activeElement) ||
    !document.getElementById('theme-pop')?.hidden;
  const oppdater = () => {
    ventar = false;
    const y = window.scrollY;
    const maks = document.documentElement.scrollHeight - window.innerHeight;
    if (y <= header.offsetHeight || opeMeny()) {
      header.classList.remove('site-header--skjult');
      sist = y;
      opp = 0;
      return;
    }
    // Rubber-band overscroll past the end of the page: not a real direction change.
    if (y < 0 || y > maks) return;
    const skilnad = y - sist;
    if (skilnad > GOYM_ETTER) {
      header.classList.add('site-header--skjult');
      opp = 0;
      sist = y;
    } else if (skilnad < 0) {
      opp -= skilnad;
      sist = y;
      if (opp >= VIS_ETTER) header.classList.remove('site-header--skjult');
    }
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ventar) {
        ventar = true;
        requestAnimationFrame(oppdater);
      }
    },
    { passive: true },
  );
  // The address bar showing or hiding resizes the viewport and can shift scrollY: start afresh.
  const nullstill = () => {
    sist = window.scrollY;
    opp = 0;
  };
  window.addEventListener('resize', nullstill, { passive: true });
  window.visualViewport?.addEventListener('resize', nullstill, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('site-header--skjult'));
}
