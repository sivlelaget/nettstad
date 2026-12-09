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
const header = document.querySelector<HTMLElement>('.site-header');
if (header) {
  let sist = window.scrollY;
  let ventar = false;
  const opeMeny = () =>
    dropdowns.some((d) => d.open && header.contains(d)) ||
    dialog?.open ||
    header.contains(document.activeElement) ||
    !document.getElementById('theme-pop')?.hidden;
  const oppdater = () => {
    ventar = false;
    const y = window.scrollY;
    const skilnad = y - sist;
    if (y <= header.offsetHeight || skilnad < -4 || opeMeny()) header.classList.remove('site-header--skjult');
    else if (skilnad > 4) header.classList.add('site-header--skjult');
    if (Math.abs(skilnad) > 4) sist = y;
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
  header.addEventListener('focusin', () => header.classList.remove('site-header--skjult'));
}
