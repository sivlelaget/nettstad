/**
 * Sharing (Deling.astro): copy the link, the phone's share menu, and the image for Instagram.
 * The image is drawn on a canvas in the visitor's browser, with colours and fonts from the page (tokens.css).
 * Nothing is stored, and nothing is sent anywhere.
 */
const B = 1080;
const HOGDER = { innlegg: 1350, story: 1920 } as const; // 4:5 and 9:16
type Format = keyof typeof HOGDER;
const MARG = 96;
const DISPLAY = '"Playfair Display Variable", Georgia, serif';
const SANS = '"Source Sans 3 Variable", system-ui, sans-serif';

const avbrote = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

async function kopier(tekst: string, status: HTMLElement | null) {
  let ok = true;
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    ok = false;
  }
  if (!status) return;
  // Emptied first, so screen readers also announce the same message a second time.
  status.textContent = '';
  setTimeout(() => (status.textContent = (ok ? status.dataset.ok : status.dataset.feil) ?? ''), 50);
}

/** Breaks text into lines no wider than `maks`. Hard spaces (indentation in poems) are kept. */
function brytLinjer(c: CanvasRenderingContext2D, tekst: string, maks: number): string[] {
  const ut: string[] = [];
  let linje = '';
  for (const ord of tekst.split(/[ \n\t]+/).filter(Boolean)) {
    const ny = linje ? `${linje} ${ord}` : ord;
    if (linje && c.measureText(ny).width > maks) {
      ut.push(linje);
      linje = ord;
    } else linje = ny;
  }
  if (linje) ut.push(linje);
  return ut;
}

/** The largest font size where the text fits in width and height. Verse lines are only broken when they must be. */
function tilpass(c: CanvasRenderingContext2D, font: (px: number) => string, linjer: string[], maksB: number, maksH: number, fraa: number, til: number, lh: number, vers: boolean) {
  for (let px = fraa; ; px -= 2) {
    c.font = font(px);
    const siste = px <= til;
    const brotne = linjer.flatMap((l) => {
      const delar = brytLinjer(c, l, maksB);
      // The rest of a broken verse line is indented, as in a printed book.
      return vers ? delar.map((d, i) => (i ? `\u00a0\u00a0\u00a0\u00a0${d}` : d)) : delar;
    });
    const passar =
      brotne.length * px * lh <= maksH &&
      brotne.every((l) => c.measureText(l).width <= maksB) &&
      (!vers || brotne.length === linjer.length);
    if (passar || siste) {
      const plass = Math.max(1, Math.floor(maksH / (px * lh)));
      const kutta = brotne.length > plass ? [...brotne.slice(0, plass - 1), '[…]'] : brotne;
      return { px, linjer: kutta, hogd: kutta.length * px * lh };
    }
  }
}

function lastBilete(src: string) {
  return new Promise<HTMLImageElement | undefined>((ferdig) => {
    const img = new Image();
    img.onload = () => ferdig(img);
    img.onerror = () => ferdig(undefined);
    img.src = src;
  });
}

function settOppBilete(rot: HTMLElement, dialog: HTMLDialogElement) {
  const d = dialog.dataset;
  const canvas = dialog.querySelector('canvas')!;
  const c = canvas.getContext('2d')!;
  const val = dialog.querySelector<HTMLSelectElement>('select');
  const delKnapp = dialog.querySelector<HTMLButtonElement>('[data-del-bilete="del"]')!;
  const status = dialog.querySelector<HTMLElement>('[data-del-status]');
  const tittel = rot.dataset.tittel!;
  const side = new URL(rot.dataset.url!);
  const adresse = (side.host + side.pathname).replace(/^www\./, '').replace(/\/$/, '');

  // The poem is read from the page, so the text is not in the HTML twice.
  const strofer = d.dikt
    ? [...document.querySelectorAll(`${d.dikt} .poem__stanza`)]
        .map((s) => [...s.querySelectorAll('.poem__line')].map((l) => (l.textContent ?? '').replace(/^[ \n\t]+|[ \n\t]+$/g, '')))
        .filter((s) => s.length)
    : [];
  if (val && strofer.length > 1) {
    strofer.forEach((s, i) => val.add(new Option(`${i + 1}. ${s[0].trim()}`, String(i))));
    dialog.querySelector<HTMLElement>('[data-del-strofe]')!.hidden = false;
  }

  const format = () => dialog.querySelector<HTMLInputElement>('input[name="delebilete-format"]:checked')!.value as Format;
  let logo: HTMLImageElement | undefined;
  let fil: File | undefined;
  let runde = 0;

  async function teikn() {
    const denne = ++runde;
    fil = undefined;
    const f = format();
    for (const el of dialog.querySelectorAll<HTMLElement>('[data-for]')) el.hidden = el.dataset.for !== f;
    const strofe = strofer[Number(val?.value || 0)];
    const alt = [tittel, d.forfattar, d.ingress, adresse, ...(strofe ?? [])].join(' ');
    await Promise.all([
      ...[`600 40px ${DISPLAY}`, `400 40px ${DISPLAY}`, `400 40px ${SANS}`, `600 40px ${SANS}`].map((s) => document.fonts.load(s, alt)),
      (async () => (logo ??= await lastBilete(d.logo!)))(),
    ]).catch(() => {});
    if (denne !== runde) return;

    const H = HOGDER[f];
    const stil = getComputedStyle(document.documentElement);
    const flate = stil.getPropertyValue('--color-feature').trim();
    const tekst = stil.getPropertyValue('--color-on-feature').trim();
    canvas.width = B;
    canvas.height = H;
    c.fillStyle = flate;
    c.fillRect(0, 0, B, H);
    c.fillStyle = tekst;
    c.textBaseline = 'middle';

    // Instagram covers the top and bottom of a story with its own buttons.
    const topp = f === 'story' ? 280 : MARG;
    const botn = H - (f === 'story' ? 360 : MARG);
    const breidd = B - 2 * MARG;

    // Foot: logo and address, above them a thin line.
    const logoH = 62;
    const fot = botn - logoH;
    if (logo) {
      const logoB = Math.round((logoH * 492.62) / 92.67);
      const l = document.createElement('canvas');
      l.width = logoB;
      l.height = logoH;
      const lc = l.getContext('2d')!;
      lc.drawImage(logo, 0, 0, logoB, logoH);
      lc.globalCompositeOperation = 'source-in';
      lc.fillStyle = tekst;
      lc.fillRect(0, 0, logoB, logoH);
      c.drawImage(l, MARG, fot);
    }
    // The full address when there is room for it beside the logo, otherwise only the site.
    c.font = `400 28px ${SANS}`;
    c.textAlign = 'right';
    c.fillText(c.measureText(adresse).width <= breidd - 380 ? adresse : adresse.split('/')[0], B - MARG, fot + logoH / 2);
    c.textAlign = 'left';
    c.globalAlpha = 0.4;
    c.fillRect(MARG, fot - 48, breidd, 2);
    c.globalAlpha = 1;

    c.font = `600 30px ${SANS}`;
    c.fillText(d.merke!, MARG, topp + 15);

    const innhaldTopp = topp + 30 + 56;
    const plass = fot - 48 - 56 - innhaldTopp;
    type Del = { font: string; px: number; lh: number; linjer: string[]; etter: number };
    const delar: Del[] = [];
    const hogd = () => delar.reduce((s, x) => s + x.linjer.length * x.px * x.lh + x.etter, 0);
    const legg = (font: (px: number) => string, linjer: string[], maksH: number, fraa: number, til: number, lh: number, etter: number, vers = false) => {
      const t = tilpass(c, font, linjer, breidd, maksH, fraa, til, lh, vers);
      delar.push({ font: font(t.px), px: t.px, lh, linjer: t.linjer, etter });
    };
    const forfH = d.forfattar ? 40 * 1.3 + 48 : 0;
    if (strofe) {
      legg((px) => `600 ${px}px ${DISPLAY}`, [tittel], 200, 68, 40, 1.2, 48);
      legg((px) => `400 ${px}px ${DISPLAY}`, strofe, plass - hogd() - forfH, 60, 28, 1.5, 48, true);
    } else {
      legg((px) => `600 ${px}px ${DISPLAY}`, [tittel], plass * (d.ingress ? 0.6 : 0.8), 112, 52, 1.18, 48);
      if (d.ingress) legg((px) => `400 ${px}px ${SANS}`, [d.ingress], plass - hogd() - forfH, 44, 32, 1.4, 48);
    }
    if (d.forfattar) legg((px) => `400 ${px}px ${SANS}`, [d.forfattar], 52, 40, 40, 1.3, 0);
    else delar[delar.length - 1].etter = 0;

    let y = innhaldTopp + Math.max(0, (plass - hogd()) / 2);
    for (const x of delar) {
      c.font = x.font;
      for (const l of x.linjer) {
        c.fillText(l, MARG, y + (x.px * x.lh) / 2);
        y += x.px * x.lh;
      }
      y += x.etter;
    }

    // Made ready here, not in the click: Safari only opens the share menu directly from a click.
    canvas.toBlob((blob) => {
      if (!blob || denne !== runde) return;
      fil = new File([blob], `${side.pathname.split('/').filter(Boolean).pop() ?? 'sivle'}-${f}.png`, { type: 'image/png' });
      delKnapp.hidden = !navigator.canShare?.({ files: [fil] });
    }, 'image/png');
  }

  dialog.addEventListener('change', teikn);
  dialog.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === dialog || t.closest('[data-del-lukk]')) return dialog.close();
    const gjer = t.closest<HTMLElement>('[data-del-bilete]')?.dataset.delBilete;
    if (gjer === 'tekst') kopier(`${rot.dataset.kven}\n\n${adresse}`, status);
    if (gjer === 'lenkje') kopier(d.instagram!, status);
    if (gjer === 'del' && fil) navigator.share({ files: [fil] }).catch((feil) => { if (!avbrote(feil)) lagre(); });
    if (gjer === 'lagre') lagre();
  });
  function lagre() {
    if (!fil) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fil);
    a.download = fil.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  return () => {
    if (status) status.textContent = '';
    dialog.showModal();
    teikn();
  };
}

for (const rot of document.querySelectorAll<HTMLElement>('[data-deling]')) {
  const d = rot.dataset;
  const status = rot.querySelector<HTMLElement>(':scope > [data-del-status]');
  const meny = rot.querySelector<HTMLButtonElement>('[data-del="delemeny"]');
  if (meny && 'share' in navigator && matchMedia('(pointer: coarse)').matches) meny.hidden = false;

  const dialog = rot.querySelector<HTMLDialogElement>('[data-delebilete]');
  let opne: (() => void) | undefined;
  rot.addEventListener('click', (e) => {
    const gjer = (e.target as Element).closest<HTMLElement>('[data-del]')?.dataset.del;
    if (gjer === 'kopi') kopier(d.kopi!, status);
    if (gjer === 'delemeny') navigator.share({ title: d.kven, url: d.delemeny }).catch(() => {});
    if (gjer === 'instagram' && dialog) (opne ??= settOppBilete(rot, dialog))();
  });
}
