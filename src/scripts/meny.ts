/**
 * Meny (stilguiden §0: «mobile menu» er tillate JavaScript).
 *  - Nedtrekk (<details data-dropdown>): berre eitt ope om gongen; Escape og klikk utanfor lukkar.
 *  - Hamburgarmeny (<dialog id="meny-dialog">): opnar som modal; Escape lukkar (innebygd i <dialog>).
 * Utan JavaScript verkar nedtrekka som vanlege <details>, og menyen vert vist utan hamburgar.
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

// Lukk nedtrekk når fokus går ut av det (Tab forbi siste lenkje).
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
// Klikk på bakgrunnen utanfor innhaldet lukkar.
dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
// Lukk menyen når skjermen vert brei nok til vanleg meny.
matchMedia('(min-width: 72rem)').addEventListener('change', (m) => {
  if (m.matches && dialog?.open) dialog.close();
});
